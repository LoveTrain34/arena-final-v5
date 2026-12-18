import { Link, useCanGoBack, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocalAuth } from "@/lib/local-auth";

const LINKS = [
  { to: "/", label: "Мета" },
  { to: "/heroes", label: "Герои" },
  { to: "/prep", label: "Спеллы" },
  { to: "/profile", label: "Кабинет" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <HistoryNav />
          <Link to="/" className="min-w-0">
            <span className="block text-xs tracking-[0.18em] text-gold uppercase">Патч 2.2.38</span>
            <span className="font-display text-2xl leading-none text-fg">МЛББ Counter</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`rounded-full px-4 py-2 text-sm ${path === l.to || (l.to !== "/" && path.startsWith(l.to)) ? "bg-surface-2 text-gold" : "text-muted"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <AuthSlot />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <DbBanner />
        {children}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-bg/95 md:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className={`px-2 py-3 text-center text-sm ${path === l.to || (l.to !== "/" && path.startsWith(l.to)) ? "text-gold" : "text-muted"}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function HistoryNav() {
  const router = useRouter();
  const canBack = useCanGoBack();
  const index = useRouterState({
    select: (s) => (s.location.state as { __TSR_index?: number }).__TSR_index ?? 0,
  });
  const maxRef = useRef(index);
  const [canForward, setCanForward] = useState(false);

  useEffect(() => {
    return router.history.subscribe((event) => {
      const next = (router.history.location.state as { __TSR_index?: number }).__TSR_index ?? 0;
      if (event.action.type === "PUSH") maxRef.current = next;
      else maxRef.current = Math.max(maxRef.current, next);
      setCanForward(next < maxRef.current);
    });
  }, [router]);

  const btn = "grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-fg disabled:opacity-30";
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={btn} aria-label="Назад" disabled={!canBack} onClick={() => router.history.back()}>
        <ChevronLeft size={18} />
      </button>
      <button type="button" className={btn} aria-label="Вперёд" disabled={!canForward} onClick={() => router.history.forward()}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

function AuthSlot() {
  const { user, ready, signOut } = useLocalAuth();
  if (!ready) return <div className="h-9 w-16 shrink-0 rounded-full bg-surface-2" />;
  if (!user) {
    return (
      <Link to="/login" className="shrink-0 rounded-full border border-gold px-4 py-2 text-sm text-gold">
        Войти
      </Link>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Link to="/profile" className="max-w-28 truncate text-sm text-fg">
        {user.name || user.email}
      </Link>
      <button type="button" onClick={signOut} className="rounded-full border border-line px-3 py-2 text-sm text-muted">
        Выйти
      </button>
    </div>
  );
}

function DbBanner() {
  const { dbError } = useLocalAuth();
  if (!dbError) return null;
  return <p className="mb-4 rounded-xl border border-danger px-3 py-2 text-sm text-danger">Локальная база: {dbError}</p>;
}
