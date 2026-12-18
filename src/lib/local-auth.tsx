import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { restoreSession, signIn as dbSignIn, signOut as dbSignOut, signUp as dbSignUp, getDb, type LocalUser } from "@/lib/local-db";

type LocalAuthValue = {
  user: LocalUser | null;
  ready: boolean;
  dbError: string;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => void;
  refresh: () => Promise<void>;
};

const LocalAuthContext = createContext<LocalAuthValue | null>(null);

export function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const next = await restoreSession();
      setUser(next);
      setDbError("");
    } catch (err) {
      setUser(null);
      setDbError(err instanceof Error ? err.message : "Локальная база не открылась");
    }
  }, []);

  useEffect(() => {
    let cancel = false;
    getDb()
      .then(() => restoreSession())
      .then((next) => {
        if (!cancel) {
          setUser(next);
          setDbError("");
        }
      })
      .catch((err) => {
        if (!cancel) setDbError(err instanceof Error ? err.message : "Локальная база не открылась");
      })
      .finally(() => {
        if (!cancel) setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  const value = useMemo<LocalAuthValue>(
    () => ({
      user,
      ready,
      dbError,
      signIn: async (email, password) => {
        const next = await dbSignIn(email, password);
        setUser(next);
        setDbError("");
      },
      signUp: async (email, password, name) => {
        const next = await dbSignUp(email, password, name);
        setUser(next);
        setDbError("");
      },
      signOut: () => {
        dbSignOut();
        setUser(null);
      },
      refresh,
    }),
    [user, ready, dbError, refresh],
  );

  return <LocalAuthContext.Provider value={value}>{children}</LocalAuthContext.Provider>;
}

export function useLocalAuth() {
  const ctx = useContext(LocalAuthContext);
  if (!ctx) throw new Error("Кабинет ещё не подключён");
  return ctx;
}
