import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { DbTransfer } from "@/components/db-transfer";
import { useLocalAuth } from "@/lib/local-auth";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
  const navigate = useNavigate();
  const { user, ready, signIn, signUp, signOut } = useLocalAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    try {
      if (mode === "up") await signUp(email, password, name);
      else await signIn(email, password);
      await navigate({ to: "/profile" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div>
        <p className="text-xs tracking-[0.16em] text-gold uppercase">Аккаунт на устройстве</p>
        <h1 className="text-4xl">Вход в кабинет</h1>
        <p className="mt-1 text-sm text-muted">
          Почта, пароль, мейны и сборки лежат во встроенной базе PGlite на этом устройстве. Сервер не используется, данные никуда не отправляются.
        </p>
      </div>
      {user ? (
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-sm text-muted">Сейчас открыт аккаунт</p>
          <p className="text-xl">{user.name}</p>
          <p className="text-sm text-muted">{user.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void navigate({ to: "/profile" })} className="min-h-11 rounded-full bg-gold px-4 font-semibold text-bg">
              В кабинет
            </button>
            <button type="button" onClick={signOut} className="min-h-11 rounded-full border border-line px-4">
              Выйти
            </button>
          </div>
        </div>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => setMode("in")} className={`min-h-11 flex-1 rounded-full ${mode === "in" ? "bg-gold text-bg" : "border border-line"}`}>
            Вход
          </button>
          <button type="button" onClick={() => setMode("up")} className={`min-h-11 flex-1 rounded-full ${mode === "up" ? "bg-gold text-bg" : "border border-line"}`}>
            Регистрация
          </button>
        </div>
        {!ready ? <p className="text-sm text-muted">Открываем базу…</p> : null}
        {mode === "up" ? (
          <label className="block text-sm">
            Имя
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={24} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3" />
          </label>
        ) : null}
        <label className="block text-sm">
          Почта
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3" />
        </label>
        <label className="block text-sm">
          Пароль
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3"
          />
        </label>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button type="submit" disabled={pending || !ready} className="min-h-11 w-full rounded-full bg-gold font-semibold text-bg disabled:opacity-60">
          {pending ? "Секунду…" : mode === "up" ? "Создать аккаунт" : "Войти"}
        </button>
        <p className="text-xs text-muted">На одном устройстве можно держать несколько аккаунтов. Между компьютером и телефоном они сами не синхронизируются.</p>
      </form>
      <DbTransfer />
    </div>
  );
}
