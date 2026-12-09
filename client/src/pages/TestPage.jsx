import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";

const OPTION_LABELS = ["A", "B", "C", "D"];

function formatCountdown(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function TestPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [error, setError] = useState("");

  const clockOffsetRef = useRef(0);
  const autoSubmittedRef = useRef(false);

  const submitTest = useCallback(
    async (isAuto = false) => {
      if (submitting || autoSubmittedRef.current) return;
      if (isAuto) autoSubmittedRef.current = true;
      setSubmitting(true);
      setError("");

      try {
        await apiRequest(`/attempts/${attemptId}/submit`, {
          method: "POST",
          body: JSON.stringify({ auto: isAuto }),
        });
        navigate(`/results/${attemptId}`, { replace: true });
      } catch (err) {
        if (err.message.includes("already been submitted")) {
          navigate(`/results/${attemptId}`, { replace: true });
          return;
        }
        setError(err.message);
        setSubmitting(false);
        if (isAuto) autoSubmittedRef.current = false;
      }
    },
    [attemptId, navigate, submitting]
  );

  useEffect(() => {
    let ignore = false;

    apiRequest(`/attempts/${attemptId}`)
      .then((data) => {
        if (ignore) return;
        const loaded = data.attempt;

        if (loaded.status === "submitted") {
          navigate(`/results/${attemptId}`, { replace: true });
          return;
        }

        const serverNow = new Date(loaded.serverTime).getTime();
        clockOffsetRef.current = serverNow - Date.now();

        const expiresMs = new Date(loaded.expiresAt).getTime();
        const initialRemaining = Math.max(
          0,
          Math.floor((expiresMs - (Date.now() + clockOffsetRef.current)) / 1000)
        );

        setAttempt(loaded);
        setAnswers(loaded.answers || {});
        setRemainingSeconds(initialRemaining);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [attemptId, navigate]);

  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;

    const expiresMs = new Date(attempt.expiresAt).getTime();

    const interval = setInterval(() => {
      const serverNow = Date.now() + clockOffsetRef.current;
      const secsLeft = Math.max(0, Math.floor((expiresMs - serverNow) / 1000));
      setRemainingSeconds(secsLeft);

      if (secsLeft <= 0) {
        clearInterval(interval);
        submitTest(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [attempt, submitTest]);

  const handleSelectOption = async (questionId, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
    setError("");

    try {
      await apiRequest(`/attempts/${attemptId}/answer`, {
        method: "PATCH",
        body: JSON.stringify({ questionId, selectedOptionIndex: optionIndex }),
      });
    } catch (err) {
      if (err.message.includes("expired")) {
        navigate(`/results/${attemptId}`, { replace: true });
        return;
      }
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="main-container">
        <div className="card">Loading assessment...</div>
      </div>
    );
  }

  if (!attempt || !attempt.questions?.length) {
    return (
      <div className="main-container">
        <div className="alert alert-error">
          {error || "Unable to load this assessment."}
        </div>
      </div>
    );
  }

  const questions = attempt.questions;
  const currentQuestion = questions[currentIndex];
  const selectedOption = answers[currentQuestion._id];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Online Assessment</h1>
          <p className="muted">
            Question {currentIndex + 1} of {questions.length} • {answeredCount}{" "}
            answered
          </p>
        </div>

        <div
          className={`timer-pill ${
            remainingSeconds !== null && remainingSeconds <= 60 ? "warning" : ""
          }`}
          aria-live="polite"
        >
          <span>Time Left:</span>
          <span>
            {remainingSeconds !== null
              ? formatCountdown(remainingSeconds)
              : "--:--"}
          </span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="test-layout">
        <section className="card">
          <span className="badge" style={{ marginBottom: "10px" }}>
            {currentQuestion.category || "General"}
          </span>
          <h2 style={{ fontSize: "1.2rem", lineHeight: 1.45 }}>
            {currentIndex + 1}. {currentQuestion.questionText}
          </h2>

          <div className="test-options">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`test-option-btn ${isSelected ? "selected" : ""}`}
                  onClick={() => handleSelectOption(currentQuestion._id, idx)}
                >
                  <span className="option-letter">{OPTION_LABELS[idx]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="test-footer">
            <button
              type="button"
              className="btn btn-outline"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
            >
              Previous
            </button>

            <div className="action-row">
              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setConfirmSubmit(true)}
                  disabled={submitting}
                >
                  Finish & Submit
                </button>
              )}
            </div>
          </div>
        </section>

        <aside className="card">
          <h3 style={{ fontSize: "1rem" }}>Question Navigator</h3>
          <p className="muted" style={{ fontSize: "0.85rem", marginTop: "4px" }}>
            Green = answered, Outline = unanswered
          </p>

          <div className="navigator-grid">
            {questions.map((q, idx) => {
              const isAnswered = typeof answers[q._id] === "number";
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q._id}
                  type="button"
                  className={`nav-num-btn ${isAnswered ? "answered" : ""} ${
                    isCurrent ? "current" : ""
                  }`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to question ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {!confirmSubmit ? (
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => setConfirmSubmit(true)}
              disabled={submitting}
            >
              Submit Assessment
            </button>
          ) : (
            <div
              style={{
                padding: "12px",
                borderRadius: "8px",
                background: "var(--surface-muted)",
              }}
            >
              <p style={{ fontSize: "0.88rem", marginBottom: "10px" }}>
                Submit now? ({answeredCount}/{questions.length} answered). You
                cannot change answers after submitting.
              </p>
              <div className="action-row">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => submitTest(false)}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Confirm Submit"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setConfirmSubmit(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default TestPage;
