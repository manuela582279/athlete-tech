import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { isValidEmail } from "../utils/email";
import { authService } from "../services/api";

const STORAGE_KEY = "athlete-tech-auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const userData = JSON.parse(saved);
        setUser(userData);
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const saveUser = (userData) => {
    setUser(userData);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    return userData;
  };

  const register = async (email, password, profile) => {
    const normalizedEmail = typeof email === "string" ? email.trim() : "";
    if (!isValidEmail(normalizedEmail)) {
      return Promise.reject(new Error("Email inválido"));
    }

    const response = await authService.register({
      email: normalizedEmail,
      password,
      profile,
    });
    return saveUser(response.user);
  };

  const login = async (email, password) => {
    const normalizedEmail = typeof email === "string" ? email.trim() : "";
    if (!isValidEmail(normalizedEmail)) {
      return Promise.reject(new Error("Email inválido"));
    }

    const response = await authService.login({
      email: normalizedEmail,
      password,
    });
    return saveUser(response.user);
  };

  const logout = () => {
    setUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      loading,
      login,
      register,
      logout,
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return context;
}
