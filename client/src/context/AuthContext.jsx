import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import { AuthContext } from "./useAuth";

const TOKEN_KEY = "testify_token";
const USER_KEY = "testify_user";

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(getStoredUser);

  const loginSession = (authToken, authUser) => {
    localStorage.setItem(TOKEN_KEY, authToken);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
    setToken(authToken);
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    apiRequest("/auth/me")
      .then((data) => {
        if (!cancelled && data.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          setUser(data.user);
        }
      })
      .catch((err) => {
        // Only clear session if the server explicitly rejected the token
        if (
          !cancelled &&
          (err.message.includes("token") ||
            err.message.includes("Authentication") ||
            err.message.includes("User no longer exists"))
        ) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        loginSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
