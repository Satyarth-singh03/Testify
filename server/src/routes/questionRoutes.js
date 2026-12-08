import express from "express";
import { protect, requireRole } from "../middleware/auth.js";
import Question from "../models/Question.js";

const router = express.Router();

// Every route here is admin-only
router.use(protect, requireRole("admin"));

function parseQuestionPayload(body) {
  const questionText =
    typeof body.questionText === "string" ? body.questionText.trim() : "";
  const options = Array.isArray(body.options)
    ? body.options.map((opt) => (typeof opt === "string" ? opt.trim() : ""))
    : [];
  const correctOptionIndex = Number(body.correctOptionIndex);
  const explanation =
    typeof body.explanation === "string" ? body.explanation.trim() : "";
  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim()
      : "General";

  return {
    questionText,
    options,
    correctOptionIndex,
    explanation,
    category,
  };
}

// GET /api/questions — list all MCQs for admin management
router.get("/", async (_req, res, next) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.json({ questions });
  } catch (error) {
    next(error);
  }
});

// POST /api/questions — create a new MCQ
router.post("/", async (req, res, next) => {
  try {
    const payload = parseQuestionPayload(req.body);

    const question = await Question.create({
      ...payload,
      createdBy: req.user._id,
    });

    res.status(201).json({ question });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstMsg =
        Object.values(error.errors)[0]?.message || "Invalid question data";
      return res.status(400).json({ message: firstMsg });
    }
    next(error);
  }
});

// PUT /api/questions/:id — update an existing MCQ
router.put("/:id", async (req, res, next) => {
  try {
    const payload = parseQuestionPayload(req.body);

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      payload,
      { new: true, runValidators: true }
    );

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.json({ question });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
});

// DELETE /api/questions/:id — delete an MCQ
router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.json({ message: "Question deleted", id: req.params.id });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid question ID" });
    }
    next(error);
  }
});

export default router;
