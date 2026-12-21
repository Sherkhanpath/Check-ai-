"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest, setAccessToken } from "@/lib/api";
import type { User } from "@/types";

type AuthState = {
  user?: User;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const PUBLIC = new Set(["/login", "/register"]);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>();
  const [loading, setLoading] = useState(true);
  const path = usePathname();
  const router = useRouter();

  const loadMe = useCallback(async () => {
    try {
      const refreshed = await apiRequest<{ access_token: string }>(
        "/api/v1/auth/refresh",
        { method: "POST", body: JSON.stringify({}) },
      );
      setAccessToken(refreshed.access_token);
      const me = await apiRequest<User>("/api/v1/auth/me");
      setUser(me);
    } catch {
      setAccessToken(null);
      setUser(undefined);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  useEffect(() => {
    if (loading) return;
    if (!user && !PUBLIC.has(path)) router.replace("/login");
    if (user && PUBLIC.has(path)) router.replace("/dashboard");
  }, [loading, user, path, router]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const payload = await apiRequest<{
          user: User;
          tokens: { access_token: string };
        }>("/api/v1/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setAccessToken(payload.tokens.access_token);
        setUser(payload.user);
        router.replace("/dashboard");
      },
      async register(fullName, email, password) {
        const payload = await apiRequest<{
          user: User;
          tokens: { access_token: string };
        }>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify({
            full_name: fullName,
            email,
            password,
          }),
        });
        setAccessToken(payload.tokens.access_token);
        setUser(payload.user);
        router.replace("/dashboard");
      },
      async logout() {
        await apiRequest("/api/v1/auth/logout", {
          method: "POST",
          body: JSON.stringify({}),
        }).catch(() => undefined);
        setAccessToken(null);
        setUser(undefined);
        router.replace("/login");
      },
    }),
    [user, loading, router],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
