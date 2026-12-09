import express from "express";
import { protect, requireRole } from "../middleware/auth.js";
import Attempt from "../models/Attempt.js";
import Question from "../models/Question.js";

const router = express.Router();

const TEST_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const TEST_QUESTION_COUNT = 10;

// All attempt routes are for authenticated students
router.use(protect, requireRole("student"));

function isExpired(attempt) {
  return Date.now() >= new Date(attempt.expiresAt).getTime();
}

function mapAnswersObject(answersMap) {
  const result = {};
  if (!answersMap) return result;
  for (const [k, v] of answersMap.entries()) {
    result[k] = v;
  }
  return result;
}

async function formatInProgressAttempt(attempt) {
  const questionDocs = await Question.find({
    _id: { $in: attempt.questions },
  }).select("_id questionText options category");

  const byId = new Map(questionDocs.map((q) => [q._id.toString(), q]));
  const orderedQuestions = attempt.questions
    .map((id) => byId.get(id.toString()))
    .filter(Boolean);

  return {
    _id: attempt._id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    serverTime: new Date().toISOString(),
    totalQuestions: attempt.totalQuestions,
    answers: mapAnswersObject(attempt.answers),
    questions: orderedQuestions,
  };
}

async function finalizeAttempt(attempt, isAuto = false) {
  const questionDocs = await Question.find({
    _id: { $in: attempt.questions },
  }).select("_id correctOptionIndex");

  const correctById = new Map(
    questionDocs.map((q) => [q._id.toString(), q.correctOptionIndex])
  );

  let score = 0;
  for (const qId of attempt.questions) {
    const key = qId.toString();
    const chosen = attempt.answers?.get(key);
    if (typeof chosen === "number" && chosen === correctById.get(key)) {
      score += 1;
    }
  }

  const now = Date.now();
  const expiresMs = new Date(attempt.expiresAt).getTime();
  const startedMs = new Date(attempt.startedAt).getTime();
  const effectiveEndMs = isAuto || now > expiresMs ? expiresMs : now;
  const submittedAt = new Date(effectiveEndMs);
  const timeTakenSeconds = Math.max(
    0,
    Math.min(
      Math.round(TEST_DURATION_MS / 1000),
      Math.round((effectiveEndMs - startedMs) / 1000)
    )
  );

  // Atomic conditional update prevents duplicate submissions under race conditions
  const updated = await Attempt.findOneAndUpdate(
    { _id: attempt._id, user: attempt.user, status: "in_progress" },
    {
      $set: {
        status: "submitted",
        submittedAt,
        score,
        timeTakenSeconds,
        autoSubmitted: isAuto || now >= expiresMs,
      },
    },
    { new: true }
  );

  return updated;
}

// POST /api/attempts/start — resume active attempt or start a new 10-MCQ test
router.post("/start", async (req, res, next) => {
  try {
    const existing = await Attempt.findOne({
      user: req.user._id,
      status: "in_progress",
    }).sort({ createdAt: -1 });

    if (existing) {
      if (!isExpired(existing)) {
        const formatted = await formatInProgressAttempt(existing);
        return res.json({ attempt: formatted, resumed: true });
      }
      await finalizeAttempt(existing, true);
    }

    const sampled = await Question.aggregate([
      { $sample: { size: TEST_QUESTION_COUNT } },
      { $project: { _id: 1 } },
    ]);

    if (sampled.length === 0) {
      return res.status(400).json({
        message: "No questions available yet. Please ask an admin to add MCQs.",
      });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + TEST_DURATION_MS);

    const attempt = await Attempt.create({
      user: req.user._id,
      questions: sampled.map((q) => q._id),
      startedAt,
      expiresAt,
      totalQuestions: sampled.length,
    });

    const formatted = await formatInProgressAttempt(attempt);
    res.status(201).json({ attempt: formatted, resumed: false });
  } catch (error) {
    next(error);
  }
});

// GET /api/attempts/active — check if student has an active in-progress attempt
router.get("/active", async (req, res, next) => {
  try {
    const existing = await Attempt.findOne({
      user: req.user._id,
      status: "in_progress",
    }).sort({ createdAt: -1 });

    if (!existing) {
      return res.json({ activeAttempt: null });
    }

    if (isExpired(existing)) {
      await finalizeAttempt(existing, true);
      return res.json({
        activeAttempt: null,
        autoSubmittedAttemptId: existing._id,
      });
    }

    res.json({
      activeAttempt: {
        _id: existing._id,
        startedAt: existing.startedAt,
        expiresAt: existing.expiresAt,
        serverTime: new Date().toISOString(),
        totalQuestions: existing.totalQuestions,
        answeredCount: existing.answers ? existing.answers.size : 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/attempts — student's submitted attempt history
router.get("/", async (req, res, next) => {
  try {
    // Auto-finalize any expired in-progress attempt before listing history
    const expiredInProgress = await Attempt.find({
      user: req.user._id,
      status: "in_progress",
      expiresAt: { $lte: new Date() },
    });

    for (const item of expiredInProgress) {
      await finalizeAttempt(item, true);
    }

    const attempts = await Attempt.find({
      user: req.user._id,
      status: "submitted",
    })
      .select(
        "_id score totalQuestions startedAt submittedAt timeTakenSeconds autoSubmitted"
      )
      .sort({ submittedAt: -1 });

    res.json({ attempts });
  } catch (error) {
    next(error);
  }
});

// GET /api/attempts/:id — get in-progress test OR submitted results breakdown
router.get("/:id", async (req, res, next) => {
  try {
    let attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    if (attempt.status === "in_progress" && isExpired(attempt)) {
      const finalized = await finalizeAttempt(attempt, true);
      if (finalized) {
        attempt = finalized;
      } else {
        attempt = await Attempt.findById(attempt._id);
      }
    }

    if (attempt.status === "in_progress") {
      const formatted = await formatInProgressAttempt(attempt);
      return res.json({ attempt: formatted });
    }

    // Submitted: reveal score, correct answers, and explanations
    const questionDocs = await Question.find({
      _id: { $in: attempt.questions },
    }).select("_id questionText options category correctOptionIndex explanation");

    const byId = new Map(questionDocs.map((q) => [q._id.toString(), q]));
    const breakdown = attempt.questions
      .map((id) => {
        const q = byId.get(id.toString());
        if (!q) return null;
        const selected = attempt.answers?.get(id.toString());
        const selectedOptionIndex =
          typeof selected === "number" ? selected : null;
        return {
          _id: q._id,
          questionText: q.questionText,
          options: q.options,
          category: q.category,
          selectedOptionIndex,
          correctOptionIndex: q.correctOptionIndex,
          isCorrect: selectedOptionIndex === q.correctOptionIndex,
          explanation: q.explanation || "",
        };
      })
      .filter(Boolean);

    res.json({
      attempt: {
        _id: attempt._id,
        status: attempt.status,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        timeTakenSeconds: attempt.timeTakenSeconds,
        autoSubmitted: attempt.autoSubmitted,
        breakdown,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid attempt ID" });
    }
    next(error);
  }
});

// PATCH /api/attempts/:id/answer — save or update an answer during test
router.patch("/:id/answer", async (req, res, next) => {
  try {
    const { questionId, selectedOptionIndex } = req.body;
    const optionNum = Number(selectedOptionIndex);

    if (!questionId || !Number.isInteger(optionNum) || optionNum < 0 || optionNum > 3) {
      return res.status(400).json({ message: "Valid questionId and option (0-3) required" });
    }

    const attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    if (attempt.status === "submitted") {
      return res.status(409).json({ message: "Attempt already submitted" });
    }

    if (isExpired(attempt)) {
      await finalizeAttempt(attempt, true);
      return res.status(400).json({
        message: "Time expired. Your test has been automatically submitted.",
        expired: true,
      });
    }

    const belongsToAttempt = attempt.questions.some(
      (id) => id.toString() === String(questionId)
    );
    if (!belongsToAttempt) {
      return res.status(400).json({ message: "Question does not belong to this attempt" });
    }

    attempt.answers.set(String(questionId), optionNum);
    await attempt.save();

    res.json({
      saved: true,
      questionId: String(questionId),
      selectedOptionIndex: optionNum,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid attempt ID" });
    }
    next(error);
  }
});

// POST /api/attempts/:id/submit — finalize & score attempt (blocks duplicates)
router.post("/:id/submit", async (req, res, next) => {
  try {
    const attempt = await Attempt.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!attempt) {
      return res.status(404).json({ message: "Attempt not found" });
    }

    if (attempt.status === "submitted") {
      return res
        .status(409)
        .json({ message: "This attempt has already been submitted." });
    }

    const finalized = await finalizeAttempt(attempt, Boolean(req.body?.auto));
    if (!finalized) {
      return res
        .status(409)
        .json({ message: "This attempt has already been submitted." });
    }

    res.json({
      attempt: {
        _id: finalized._id,
        status: finalized.status,
        score: finalized.score,
        totalQuestions: finalized.totalQuestions,
        timeTakenSeconds: finalized.timeTakenSeconds,
        submittedAt: finalized.submittedAt,
        autoSubmitted: finalized.autoSubmitted,
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid attempt ID" });
    }
    next(error);
  }
});

export default router;
