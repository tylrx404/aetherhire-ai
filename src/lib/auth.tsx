import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "./types";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, _password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  signup: (name: string, email: string, _password: string, company: string) => Promise<User>;
  logout: () => void;
  requestOtp: (email: string) => Promise<string>;
  verifyOtp: (email: string, code: string, expected: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "aetherhire.session";
const TOKEN_KEY = "aetherhire.jwt";

function fakeJwt(user: User) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ sub: user.id, email: user.email, role: user.role, iat: Date.now() }));
  const signature = btoa(`aetherhire-signature-${user.id}`);
  return `${header}.${payload}.${signature}`;
}

function nameToInitialsSeed(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setUser(JSON.parse(raw));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const persist = (u: User) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    localStorage.setItem(TOKEN_KEY, fakeJwt(u));
    setUser(u);
  };

  const login = async (email: string, _password: string) => {
    await new Promise((r) => setTimeout(r, 900));
    const u: User = {
      id: crypto.randomUUID(),
      name: email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Recruiter",
      email,
      role: email.includes("admin") ? "admin" : "recruiter",
      company: "Nimbus Technologies",
      title: "Senior Talent Acquisition Lead",
      avatarSeed: nameToInitialsSeed(email),
      createdAt: new Date().toISOString(),
    };
    persist(u);
    return u;
  };

  const loginWithGoogle = async () => {
    await new Promise((r) => setTimeout(r, 1100));
    const u: User = {
      id: crypto.randomUUID(),
      name: "Ananya Sharma",
      email: "ananya.sharma@gmail.com",
      role: "recruiter",
      company: "Google Cloud India",
      title: "Head of Talent Intelligence",
      avatarSeed: "ananya-sharma-google",
      createdAt: new Date().toISOString(),
    };
    persist(u);
    return u;
  };

  const signup = async (name: string, email: string, _password: string, company: string) => {
    await new Promise((r) => setTimeout(r, 1100));
    const u: User = {
      id: crypto.randomUUID(),
      name,
      email,
      role: "recruiter",
      company: company || "Untitled Inc.",
      title: "Recruiter",
      avatarSeed: nameToInitialsSeed(name),
      createdAt: new Date().toISOString(),
    };
    persist(u);
    return u;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const requestOtp = async (_email: string) => {
    await new Promise((r) => setTimeout(r, 700));
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    return code;
  };

  const verifyOtp = async (_email: string, code: string, expected: string) => {
    await new Promise((r) => setTimeout(r, 600));
    return code === expected;
  };

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, loading, login, loginWithGoogle, signup, logout, requestOtp, verifyOtp }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
