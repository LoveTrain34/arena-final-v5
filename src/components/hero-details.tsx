import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ItemSlots } from "@/components/item-slots";
import { Portrait } from "@/components/portrait";
import { emblemById, heroById, laneLabel, rolePair, spellById, talentById } from "@/data/catalog";
import type { Hero } from "@/data/types";
import { useLocalAuth } from "@/lib/local-auth";
import { getCabinet, saveBuild, saveMain, type Cabinet } from "@/lib/local-db";

const SLOTS = ["Пассив", "1", "2", "Ульта"];
const TAG_LABEL: Record<string, string> = { new: "новый", buff: "бафф", nerf: "нерф", adjust: "изменён" };

/** Полная информация о герое. Используется и на странице героя, и в окне по клику. */
export function HeroDetails({
  hero,
  onPickHero,
  inDialog,
  showTier = true,
}: {
  hero: Hero;
  /** Если задано, контрпики открываются в этом же окне, а не переходом на страницу. */
  onPickHero?: (id: string) => void;
  /** В окне заголовок уже озвучен через Dialog.Title. */
  inDialog?: boolean;
  /** На странице тир уже в шапке. */
  showTier?: boolean;
}) {
  const [msg, setMsg] = useState("");
  const [lane, setLane] = useState(hero.lane.split("/")[0] ?? "mid");
  const { user } = useLocalAuth();
  const [mine, setMine] = useState<Cabinet["builds"]>([]);
  const [openFor, setOpenFor] = useState("");
  const [tick, setTick] = useState(0);
  const showMine = openFor === hero.id;

  // свои сборки на этого героя: кнопка появляется, только если они есть
  useEffect(() => {
    let cancel = false;
    if (!user) return;
    getCabinet()
      .then((cab) => { if (!cancel) setMine(cab.builds.filter((b) => b.heroId === hero.id)); })
      .catch(() => { if (!cancel) setMine([]); });
    return () => { cancel = true; };
  }, [user, hero.id, tick]);
  const myBuilds = user ? mine.filter((b) => b.heroId === hero.id) : [];
  const emblem = emblemById(hero.emblem);
  const talent = talentById(hero.talent);
  const spell = spellById(hero.spell);
  const counters = hero.counters.map((id) => heroById(id)).filter((h) => h != null);

  function fail(err: unknown) {
    const m = err instanceof Error ? err.message : "";
    setMsg(m.includes("Unauthorized") ? "Сначала войди в кабинет." : m || "Не сохранилось");
  }
  async function addMain() {
    setMsg("");
    try {
      await saveMain({ heroId: hero.id, lane: lane as "gold" | "exp" | "mid" | "jungle" | "roam", note: "" });
      setMsg("Герой в мейнах кабинета.");
    } catch (err) {
      fail(err);
    }
  }
  async function copyBuild() {
    setMsg("");
    try {
      await saveBuild({
        heroId: hero.id,
        title: "С патча",
        emblemId: hero.emblem,
        talentId: hero.talent,
        spellId: hero.spell,
        items: hero.items,
        situational: hero.sit,
        note: "Скопировано из гида",
        lane: lane as "gold" | "exp" | "mid" | "jungle" | "roam",
      });
      setTick((n) => n + 1);
      setMsg("Сборка сохранена в кабинет — её можно переписать.");
    } catch (err) {
      fail(err);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <div className="w-40 sm:w-full">
          <Portrait src={hero.art} alt={hero.name} />
        </div>
        <div>
          <p className="text-xs tracking-[0.14em] text-gold uppercase">
            {showTier ? `${hero.tier} · ` : ""}{rolePair(hero)} · {laneLabel(hero.lane)}
          </p>
          <h2 aria-hidden={inDialog || undefined} className="text-4xl sm:text-5xl">{hero.name}</h2>
          <p className="text-muted">
            {hero.en}
            {hero.tag ? ` · ${TAG_LABEL[hero.tag] ?? hero.tag}` : ""}
          </p>
          <p className="mt-3 max-w-2xl">{hero.blurb}</p>
          {hero.note ? <p className="mt-2 text-gold">{hero.note}</p> : null}
          {myBuilds.length > 0 ? (
            <button
              type="button"
              aria-expanded={showMine}
              onClick={() => setOpenFor(showMine ? "" : hero.id)}
              className="mt-3 min-h-11 rounded-full border border-gold px-4 font-semibold text-gold"
            >
              {showMine ? "Скрыть мою сборку" : myBuilds.length > 1 ? `Мои сборки (${myBuilds.length})` : "Моя сборка"}
            </button>
          ) : null}
        </div>
      </div>

      {showMine
        ? myBuilds.map((b) => (
            <section key={b.id} className="rounded-2xl border border-gold/60 bg-bg p-4" aria-label="Моя сборка">
              <h3 className="text-2xl">
                {b.title}
                {b.lane ? <span className="text-gold"> · {laneLabel(b.lane)}</span> : null}
              </h3>
              {b.author ? <p className="text-xs text-gold">Автор сборки: {b.author}</p> : null}
              <div className="mt-3"><ItemSlots ids={b.items} situational={b.situational} /></div>
              <p className="mt-3 text-sm text-muted">
                {emblemById(b.emblemId)?.name} · {talentById(b.talentId)?.name} · {spellById(b.spellId)?.name}
              </p>
              {b.note ? <p className="mt-1 text-sm">{b.note}</p> : null}
            </section>
          ))
        : null}

      <section className="rounded-2xl border border-line bg-bg p-4">
        <h3 className="text-2xl">Способки</h3>
        <ul className="mt-2 space-y-3">
          {hero.skills.map((s, i) => (
            <li key={s.name}>
              <p className="text-gold">
                {SLOTS[i] ?? i + 1}. {s.name}
              </p>
              <p className="text-sm">{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-bg p-4">
        <h3 className="text-2xl">Рекомендуемая сборка</h3>
        <div className="mt-4">
          <ItemSlots ids={hero.items} situational={hero.sit} />
        </div>
      </section>

      <section>
        <div className="rounded-2xl border border-line bg-bg p-4">
          <h3 className="text-2xl">Эмблема и спелл</h3>
          <div className="mt-3 flex items-center gap-3">
            <img src={`/emblems/${hero.emblem}.png`} alt="" className="h-14 w-14" />
            <div>
              <p className="font-semibold">{emblem?.name}</p>
              <p className="text-sm text-muted">
                Талант: {talent?.name}. {talent?.text}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <img src={`/spells/${hero.spell}.png`} alt="" className="h-14 w-14" />
            <div>
              <p className="font-semibold">
                {spell?.name} · {spell?.en}
              </p>
              <p className="text-sm text-muted">{spell?.text}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-bg p-4">
        <h3 className="text-2xl">Контрпики</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {counters.map((c) =>
            onPickHero ? (
              <button
                key={c.id}
                type="button"
                onClick={() => onPickHero(c.id)}
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1"
              >
                <img src={c.art} alt="" className="h-8 w-8 rounded-full object-cover" />
                {c.name}
              </button>
            ) : (
              <Link
                key={c.id}
                to="/heroes/$heroId"
                params={{ heroId: c.id }}
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1"
              >
                <img src={c.art} alt="" className="h-8 w-8 rounded-full object-cover" />
                {c.name}
              </Link>
            ),
          )}
        </div>
        <p className="mt-3 text-sm text-muted">Силён против: {hero.strong}</p>
      </section>

      <section className="rounded-2xl border border-gold/40 bg-bg p-4">
        <h3 className="text-2xl">В свой кабинет</h3>
        <p className="text-sm text-muted">Нужен вход на этом устройстве. Мейнов не больше пяти, сборок — сорока. Сборку потом можно переписать.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={lane}
            onChange={(e) => setLane(e.target.value)}
            className="min-h-11 rounded-xl border border-line bg-surface px-3"
            aria-label="Линия"
          >
            <option value="gold">Золотая</option>
            <option value="exp">Опыт</option>
            <option value="mid">Мид</option>
            <option value="jungle">Лес</option>
            <option value="roam">Роум</option>
          </select>
          <button type="button" onClick={addMain} className="min-h-11 rounded-full bg-gold px-4 font-semibold text-bg">
            В мейны
          </button>
          <button type="button" onClick={copyBuild} className="min-h-11 rounded-full border border-line px-4">
            Сохранить сборку
          </button>
        </div>
        {msg ? (
          <p className="mt-2 text-sm text-gold" role="status">
            {msg}
          </p>
        ) : null}
      </section>
    </div>
  );
}
