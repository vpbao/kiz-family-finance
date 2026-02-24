"use client";

import { createContext, useContext, useState, useEffect } from "react";

type UserRole = "HUSBAND" | "WIFE" | null;

interface AuthContextType {
  role: UserRole;
  login: (role: UserRole) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  role: null,
  login: () => {},
  logout: () => {},
  isLoading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simple local storage auth for local app
    const storedRole = localStorage.getItem("familyHubRole");
    if (storedRole === "HUSBAND" || storedRole === "WIFE") {
      // Avoid calling setState synchronously during render by using setTimeout
      setTimeout(() => setRole(storedRole as UserRole), 0);
    }
    setTimeout(() => setIsLoading(false), 0);
  }, []);

  const login = (newRole: UserRole) => {
    if (newRole) {
      localStorage.setItem("familyHubRole", newRole);
      setRole(newRole);
    }
  };

  const logout = () => {
    localStorage.removeItem("familyHubRole");
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ role, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
