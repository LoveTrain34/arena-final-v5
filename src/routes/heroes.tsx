import { Outlet, createFileRoute, useChildMatches } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { HeroModal } from "@/components/hero-modal";
import { Portrait } from "@/components/portrait";
import { ROLE_LABEL, TIER_ORDER, heroes, laneLabel } from "@/data/catalog";
import type { Role, Tier } from "@/data/types";
import { searchHeroes } from "@/lib/search";

export const Route = createFileRoute("/heroes")({ component: HeroesPage });

const ROLES: Role[] = ["tank", "fighter", "assassin", "mage", "marksman", "support"];

/** /heroes — список, /heroes/<id> — страница героя (дочерний маршрут рисуется вместо списка). */
function HeroesPage() {
  const child = useChildMatches();
  return child.length > 0 ? <Outlet /> : <HeroesList />;
}

function HeroesList() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [tier, setTier] = useState<Tier | "">("");
  const [tag, setTag] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => {
    const filtered = heroes.filter((h) => {
      if (role && h.role !== role && h.sub !== role) return false;
      if (tier && h.tier !== tier) return false;
      if (tag && h.tag !== tag) return false;
      return true;
    });
    return searchHeroes(filtered, q);
  }, [q, role, tier, tag]);
  const dirty = q !== "" || role !== "" || tier !== "" || tag !== "";
  function reset() {
    setQ("");
    setRole("");
    setTier("");
    setTag("");
  }

  return (
    <div>
      <h1 className="text-4xl">Герои · {heroes.length}</h1>
      <p className="mt-1 text-muted">Портреты всего ростера, включая Дори. Фильтр по роли, тиру и патчу.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Имя героя: Дори, lancelot, Ксавье…"
            aria-label="Поиск героя"
            autoComplete="off"
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 pr-10"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-1 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted"
            >
              ×
            </button>
          ) : null}
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value as Role | "")} className="min-h-11 rounded-xl border border-line bg-surface px-3">
          <option value="">Все роли</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
        <select value={tier} onChange={(e) => setTier(e.target.value as Tier | "")} className="min-h-11 rounded-xl border border-line bg-surface px-3">
          <option value="">Все тиры</option>
          {TIER_ORDER.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={tag} onChange={(e) => setTag(e.target.value)} className="min-h-11 rounded-xl border border-line bg-surface px-3">
          <option value="">Весь патч</option>
          <option value="new">Новые</option>
          <option value="buff">Бафф</option>
          <option value="nerf">Нерф</option>
          <option value="adjust">Изменение</option>
        </select>
      </div>
      <p className="mt-3 text-sm text-muted" role="status">
        Найдено: {list.length}
        {dirty ? (
          <button type="button" onClick={reset} className="ml-3 text-gold">
            Сбросить фильтры
          </button>
        ) : null}
      </p>
      {list.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-center text-muted">
          Никого не нашлось. Проверь написание или сбрось фильтры.
        </p>
      ) : null}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {list.map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => setOpen(h.id)}
            className="rounded-2xl border border-line bg-surface p-2 text-left transition hover:border-gold focus-visible:outline-2 focus-visible:outline-gold"
          >
            <Portrait src={h.art} alt="" />
            <p className="mt-2 text-xs text-gold">{h.tier}{h.tag ? ` · ${h.tag}` : ""}</p>
            <p className="font-semibold leading-tight">{h.name}</p>
            <p className="text-xs text-muted">{ROLE_LABEL[h.role]} · {laneLabel(h.lane)}</p>
          </button>
        ))}
      </div>
      <HeroModal heroId={open} onChange={setOpen} />
    </div>
  );
}
