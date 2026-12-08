import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/useAuth";

const EMPTY_FORM = {
  questionText: "",
  options: ["", "", "", ""],
  correctOptionIndex: 0,
  category: "General",
  explanation: "",
};

const OPTION_LABELS = ["A", "B", "C", "D"];

function AdminDashboard() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let ignore = false;

    apiRequest("/questions")
      .then((data) => {
        if (!ignore) {
          setQuestions(data.questions || []);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleOptionChange = (index, value) => {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[index] = value;
      return { ...prev, options: nextOptions };
    });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      if (editingId) {
        const data = await apiRequest(`/questions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        setQuestions((prev) =>
          prev.map((q) => (q._id === editingId ? data.question : q))
        );
        setSuccess("Question updated.");
      } else {
        const data = await apiRequest("/questions", {
          method: "POST",
          body: JSON.stringify(form),
        });
        setQuestions((prev) => [data.question, ...prev]);
        setSuccess("Question added.");
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (q) => {
    setError("");
    setSuccess("");
    setEditingId(q._id);
    setForm({
      questionText: q.questionText,
      options: [...q.options],
      correctOptionIndex: q.correctOptionIndex,
      category: q.category || "General",
      explanation: q.explanation || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    setError("");
    setSuccess("");
    try {
      await apiRequest(`/questions/${id}`, { method: "DELETE" });
      setQuestions((prev) => prev.filter((q) => q._id !== id));
      if (editingId === id) resetForm();
      setSuccess("Question deleted.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Admin Panel — Question Bank</h1>
          <p className="muted">
            Signed in as {user?.name} • {questions.length} total MCQs
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <div className="admin-grid">
        <section className="card">
          <h2 style={{ marginBottom: "16px", fontSize: "1.15rem" }}>
            {editingId ? "Edit Question" : "Add New Question"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="q-text" className="form-label">
                Question
              </label>
              <textarea
                id="q-text"
                className="form-input"
                rows={3}
                placeholder="Enter the MCQ question..."
                value={form.questionText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, questionText: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <span className="form-label">
                Options (select the correct answer)
              </span>
              {form.options.map((opt, idx) => (
                <div key={idx} className="option-row">
                  <input
                    type="radio"
                    name="correctOption"
                    className="option-radio"
                    checked={form.correctOptionIndex === idx}
                    onChange={() =>
                      setForm((prev) => ({ ...prev, correctOptionIndex: idx }))
                    }
                    aria-label={`Mark option ${OPTION_LABELS[idx]} as correct`}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder={`Option ${OPTION_LABELS[idx]}`}
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    required
                  />
                </div>
              ))}
            </div>

            <div className="form-group">
              <label htmlFor="q-category" className="form-label">
                Category
              </label>
              <input
                id="q-category"
                type="text"
                className="form-input"
                placeholder="e.g., React, Node.js, Security"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="q-explanation" className="form-label">
                Explanation (shown after submission)
              </label>
              <textarea
                id="q-explanation"
                className="form-input"
                rows={2}
                placeholder="Optional explanation for the correct answer..."
                value={form.explanation}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, explanation: e.target.value }))
                }
              />
            </div>

            <div className="action-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Question"
                    : "Add Question"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <h2 style={{ marginBottom: "16px", fontSize: "1.15rem" }}>
            Questions ({questions.length})
          </h2>

          {loading ? (
            <p className="muted">Loading questions...</p>
          ) : questions.length === 0 ? (
            <p className="muted">
              No questions yet. Add one using the form or run{" "}
              <code>npm run seed:questions</code> in <code>server/</code>.
            </p>
          ) : (
            <div className="question-list">
              {questions.map((q, index) => (
                <article key={q._id} className="question-item">
                  <div className="question-item-header">
                    <div>
                      <span className="badge" style={{ marginBottom: "6px" }}>
                        #{questions.length - index} • {q.category || "General"}
                      </span>
                      <p style={{ fontWeight: 600 }}>{q.questionText}</p>
                    </div>
                    <div className="action-row">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleEdit(q)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(q._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <ul className="options-preview">
                    {q.options.map((opt, idx) => (
                      <li
                        key={idx}
                        className={`option-chip ${
                          idx === q.correctOptionIndex ? "correct" : ""
                        }`}
                      >
                        <strong>{OPTION_LABELS[idx]}.</strong> {opt}
                      </li>
                    ))}
                  </ul>

                  {q.explanation && (
                    <p className="muted" style={{ fontSize: "0.85rem" }}>
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;
