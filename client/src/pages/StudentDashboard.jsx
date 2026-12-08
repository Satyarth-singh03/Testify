import { useAuth } from "../context/useAuth";

function StudentDashboard() {
  const { user } = useAuth();

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Student Dashboard</h1>
          <p className="muted">Welcome, {user?.name}. Ready for your assessment?</p>
        </div>
      </div>

      <div className="card">
        <h2>Timed MCQ Assessment</h2>
        <p className="muted" style={{ marginTop: "8px", marginBottom: "16px" }}>
          10 questions • 10 minutes • Server-enforced timer
        </p>
        <p className="muted">
          The test engine and attempt history will be connected once we build the
          backend API in the next steps.
        </p>
      </div>
    </div>
  );
}

export default StudentDashboard;
