import { createFileRoute } from "@tanstack/react-router";
import { data } from "@/data/catalog";

export const Route = createFileRoute("/prep")({ component: PrepPage });

function PrepPage() {
  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs tracking-[0.16em] text-gold uppercase">Подготовка</p>
        <h1 className="text-4xl">Спеллы и эмблемы</h1>
        <p className="mt-1 max-w-2xl text-muted">
          Боевые заклинания и эмблемы патча {data.version}. Кара переработана в этом сезоне: урон, награда с лесных крипов и благословение.
        </p>
      </header>
      <section className="grid gap-3 md:grid-cols-2">
        {data.spells.map((s) => (
          <article key={s.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-4">
            <img src={`/spells/${s.id}.png`} alt="" className="h-16 w-16 shrink-0" />
            <div>
              <p className="text-xs text-gold">{s.cd}</p>
              <h2 className="text-2xl">{s.name} <span className="text-muted">{s.en}</span></h2>
              <p className="text-sm">{s.text}</p>
            </div>
          </article>
        ))}
      </section>
      <section>
        <h2 className="text-3xl">Эмблемы</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {data.emblems.map((e) => (
            <article key={e.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center gap-3">
                <img src={`/emblems/${e.id}.png`} alt="" className="h-16 w-16" />
                <div>
                  <h3 className="text-2xl">{e.name}</h3>
                  <p className="text-sm text-muted">{e.text}</p>
                </div>
              </div>
              <ul className="mt-3 space-y-2">
                {data.talents.filter((t) => t.emblem === e.id).map((t) => (
                  <li key={t.id}>
                    <span className="text-gold">{t.name}. </span>
                    <span className="text-sm">{t.text}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
