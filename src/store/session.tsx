"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/services/api";
import type { PublicUser } from "@/types";

type SessionValue = {
  user: PublicUser | null;
  ready: boolean;
  setUser: (user: PublicUser | null) => void;
  refresh: () => Promise<PublicUser | null>;
  logout: () => Promise<void>;
};

export const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await api<PublicUser>("/api/me");
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await api("/api/logout", { method: "POST" });
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, ready, setUser, refresh, logout }}>
      {children}
    </SessionContext.Provider>
  );
}
