import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <img
            src="/favicon.svg"
            alt=""
            width="32"
            height="32"
            style={{ borderRadius: "8px" }}
          />
          <span>Testify</span>
        </NavLink>

        {isAuthenticated ? (
          <nav className="nav-links" aria-label="Primary navigation">
            {user.role === "admin" ? (
              <NavLink to="/admin" className="nav-link">
                Admin Panel
              </NavLink>
            ) : (
              <NavLink to="/dashboard" className="nav-link">
                Dashboard
              </NavLink>
            )}

            <div className="user-pill">
              <span>{user.name}</span>
              <span className="role-tag">{user.role}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline"
            >
              Logout
            </button>
          </nav>
        ) : (
          <nav className="nav-links" aria-label="Auth navigation">
            <NavLink to="/login" className="nav-link">
              Login
            </NavLink>
            <NavLink to="/signup" className="btn btn-primary">
              Sign Up
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}

export default Navbar;
