import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { HeroModal } from "@/components/hero-modal";
import { Portrait } from "@/components/portrait";
import { ROLE_LABEL, data, heroes, laneLabel } from "@/data/catalog";
import type { Role } from "@/data/types";

export const Route = createFileRoute("/")({ component: Home });

const ROLES: Role[] = ["tank", "fighter", "assassin", "mage", "marksman", "support"];

function Home() {
  const [open, setOpen] = useState<string | null>(null);
  const dori = heroes.find((h) => h.id === "dori");
  const spotlight = heroes.filter((h) => h.tier === "S+" || h.tag === "new");
  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="grid gap-0 md:grid-cols-[220px_1fr]">
          {dori ? (
            <button type="button" onClick={() => setOpen("dori")} className="block text-left" aria-label="Разбор Дори">
              <Portrait src={dori.art} alt="Дори" className="rounded-none md:h-full" />
            </button>
          ) : null}
          <div className="space-y-3 p-5">
            <p className="text-xs tracking-[0.16em] text-gold uppercase">Сезон {data.season}</p>
            <h1 className="text-4xl text-fg md:text-5xl">Патч {data.version}</h1>
            <p className="max-w-xl text-muted">
              Сезон 43 открыт {data.released}. В ростере 134 героя, включая Дори. Ниже — мета, контрпики и сборки.
              Кабинет хранит аккаунты, мейны и сборки в базе на этом устройстве.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setOpen("dori")} className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-bg">
                Разбор Дори
              </button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-3xl">Что изменилось</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {data.notes.map((n) => (
            <article key={n.t} className="rounded-2xl border border-line bg-surface p-4">
              <p className={`text-xs tracking-wide uppercase ${n.k === "nerf" ? "text-danger" : n.k === "buff" ? "text-good" : "text-gold"}`}>{n.t}</p>
              <p className="mt-1 text-sm text-fg">{n.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-3xl">S+ и новинка</h2>
          <Link to="/heroes" className="text-sm text-gold">Весь ростер</Link>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {spotlight.map((h) => (
            <button key={h.id} type="button" onClick={() => setOpen(h.id)} className="rounded-2xl border border-line bg-surface p-2 text-left transition hover:border-gold">
              <Portrait src={h.art} alt="" />
              <p className="mt-2 text-xs text-gold">{h.tier}{h.tag === "new" ? " · new" : ""}</p>
              <p className="font-semibold">{h.name}</p>
              <p className="text-xs text-muted">{ROLE_LABEL[h.role]} · {laneLabel(h.lane)}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-3xl">Тир по ролям</h2>
        {ROLES.map((role) => {
          const list = heroes.filter((h) => h.role === role && (h.tier === "S+" || h.tier === "S"));
          return (
            <div key={role} className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="text-2xl">{ROLE_LABEL[role]}</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {list.map((h) => (
                  <button key={h.id} type="button" onClick={() => setOpen(h.id)} className="rounded-full border border-line bg-surface-2 px-3 py-1 text-sm">
                    <span className="text-gold">{h.tier}</span> {h.name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <p className="text-sm text-muted">Тир — редакторский ориентир сезона 43, не официальная статистика. У каждого героя на странице есть сборка, эмблема и спелл.</p>
      </section>

      <HeroModal heroId={open} onChange={setOpen} />
      <p className="text-xs text-muted">Неофициальный гид по клиенту {data.version}. Цифры урона в игре могли сдвинуться — сверяй описания, а не точные значения.</p>
    </div>
  );
}
