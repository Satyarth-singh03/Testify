import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";

const OPTION_LABELS = ["A", "B", "C", "D"];

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function ResultsPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    apiRequest(`/attempts/${attemptId}`)
      .then((data) => {
        if (ignore) return;
        if (data.attempt.status === "in_progress") {
          navigate(`/test/${attemptId}`, { replace: true });
          return;
        }
        setAttempt(data.attempt);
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

  if (loading) {
    return (
      <div className="main-container">
        <div className="card">Loading results...</div>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="main-container">
        <div className="alert alert-error">
          {error || "Results not found."}
        </div>
        <Link to="/dashboard" className="btn btn-outline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const percentage = Math.round((attempt.score / attempt.totalQuestions) * 100);
  const incorrectCount = attempt.totalQuestions - attempt.score;

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Assessment Results</h1>
          <p className="muted">
            Submitted on {new Date(attempt.submittedAt).toLocaleString()}
            {attempt.autoSubmitted ? " • Auto-submitted when time expired" : ""}
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Score</div>
          <div className="stat-value">
            {attempt.score} / {attempt.totalQuestions}
          </div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Percentage</div>
          <div className="stat-value">{percentage}%</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Correct / Incorrect</div>
          <div className="stat-value">
            {attempt.score} / {incorrectCount}
          </div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Time Taken</div>
          <div className="stat-value">
            {formatDuration(attempt.timeTakenSeconds)}
          </div>
        </div>
      </div>

      <section className="card">
        <h2 style={{ marginBottom: "16px", fontSize: "1.15rem" }}>
          Answer Review
        </h2>

        <div className="question-list">
          {attempt.breakdown.map((item, index) => (
            <article key={item._id} className="question-item">
              <div className="question-item-header">
                <div>
                  <span className="badge" style={{ marginBottom: "6px" }}>
                    Q{index + 1} • {item.category || "General"}
                  </span>
                  <p style={{ fontWeight: 600 }}>{item.questionText}</p>
                </div>
                <span
                  className="badge"
                  style={{
                    background: item.isCorrect
                      ? "var(--success-soft)"
                      : "var(--danger-soft)",
                    color: item.isCorrect ? "var(--success)" : "var(--danger)",
                  }}
                >
                  {item.isCorrect
                    ? "Correct"
                    : item.selectedOptionIndex === null
                      ? "Unanswered"
                      : "Incorrect"}
                </span>
              </div>

              <ul className="options-preview">
                {item.options.map((opt, idx) => {
                  let cls = "option-chip";
                  if (idx === item.correctOptionIndex) {
                    cls += " correct";
                  } else if (idx === item.selectedOptionIndex) {
                    cls += " wrong";
                  }
                  return (
                    <li key={idx} className={cls}>
                      <strong>{OPTION_LABELS[idx]}.</strong> {opt}
                    </li>
                  );
                })}
              </ul>

              {item.explanation && (
                <p className="muted" style={{ fontSize: "0.88rem" }}>
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ResultsPage;
