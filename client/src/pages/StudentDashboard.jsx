import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/useAuth";

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    Promise.all([apiRequest("/attempts/active"), apiRequest("/attempts")])
      .then(([activeRes, historyRes]) => {
        if (ignore) return;
        setActiveAttempt(activeRes.activeAttempt || null);
        setAttempts(historyRes.attempts || []);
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
  }, []);

  const handleStartOrResume = async () => {
    setError("");
    setStarting(true);
    try {
      const data = await apiRequest("/attempts/start", { method: "POST" });
      navigate(`/test/${data.attempt._id}`);
    } catch (err) {
      setError(err.message);
      setStarting(false);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Student Dashboard</h1>
          <p className="muted">
            Welcome, {user?.name}. Ready for your assessment?
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: "24px" }}>
        {activeAttempt ? (
          <>
            <span className="badge" style={{ marginBottom: "8px" }}>
              In Progress
            </span>
            <h2>You have an active assessment</h2>
            <p className="muted" style={{ margin: "8px 0 16px" }}>
              Answered {activeAttempt.answeredCount} of{" "}
              {activeAttempt.totalQuestions} questions. Your timer is still
              running on the server.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(`/test/${activeAttempt._id}`)}
            >
              Resume Test
            </button>
          </>
        ) : (
          <>
            <h2>Timed MCQ Assessment</h2>
            <p className="muted" style={{ margin: "8px 0 16px" }}>
              10 questions • 10 minutes • Server-enforced timer • Results shown
              after submission
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartOrResume}
              disabled={starting || loading}
            >
              {starting ? "Starting Test..." : "Start Test"}
            </button>
          </>
        )}
      </div>

      <section className="card">
        <h2 style={{ marginBottom: "14px", fontSize: "1.15rem" }}>
          Attempt History
        </h2>

        {loading ? (
          <p className="muted">Loading attempt history...</p>
        ) : attempts.length === 0 ? (
          <p className="muted">
            No completed attempts yet. Start your first test above!
          </p>
        ) : (
          <div className="history-table-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Time Taken</th>
                  <th>Submission</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a._id}>
                    <td>{new Date(a.submittedAt).toLocaleString()}</td>
                    <td>
                      <strong>
                        {a.score} / {a.totalQuestions}
                      </strong>{" "}
                      ({Math.round((a.score / a.totalQuestions) * 100)}%)
                    </td>
                    <td>{formatDuration(a.timeTakenSeconds)}</td>
                    <td>
                      <span className="badge">
                        {a.autoSubmitted ? "Auto (Time Up)" : "Manual"}
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/results/${a._id}`}
                        className="btn btn-outline btn-sm"
                      >
                        View Results
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentDashboard;
