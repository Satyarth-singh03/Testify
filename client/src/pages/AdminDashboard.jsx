import { useAuth } from "../context/useAuth";

function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="main-container">
      <div className="page-header">
        <div>
          <h1>Admin Panel</h1>
          <p className="muted">Signed in as {user?.name} (Admin)</p>
        </div>
      </div>

      <div className="card">
        <h2>Question Bank Management</h2>
        <p className="muted" style={{ marginTop: "8px" }}>
          Add, edit, and delete MCQs here once the backend question API is wired
          up.
        </p>
      </div>
    </div>
  );
}

export default AdminDashboard;
