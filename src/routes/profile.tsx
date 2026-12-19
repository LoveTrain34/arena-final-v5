import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { DbTransfer } from "@/components/db-transfer";
import { ItemSlots } from "@/components/item-slots";
import {
  LANES,
  RANKS,
  ROLE_LABEL,
  data,
  emblemById,
  heroById,
  heroes,
  laneLabel,
  spellById,
  talentById,
  talentsFor,
} from "@/data/catalog";
import type { Role } from "@/data/types";
import { searchHeroes } from "@/lib/search";
import { useLocalAuth } from "@/lib/local-auth";
import {
  deleteBuild,
  deleteMain,
  exportBuild,
  getCabinet,
  importBuild,
  saveBuild,
  saveMain,
  saveProfile,
  type Cabinet,
} from "@/lib/local-db";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

const ROLES = Object.keys(ROLE_LABEL) as Role[];
const LANE_KEYS = Object.keys(LANES);

function explain(err: unknown) {
  if (err instanceof Error) {
    if (err.message.includes("Unauthorized")) return "Сессия истекла — войди снова.";
    return err.message;
  }
  return "Не сохранилось";
}

function ProfilePage() {
  const { user, ready } = useLocalAuth();
  if (!ready) return <p className="text-muted">Открываем базу на устройстве…</p>;
  if (!user) return <Navigate to="/login" />;
  return <CabinetScreen key={user.id} />;
}

function CabinetScreen() {
  const user = useLocalAuth().user;
  const [cab, setCab] = useState<Cabinet | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [motto, setMotto] = useState("");
  const [rank, setRank] = useState("Мифик");
  const [role, setRole] = useState<Role>("mage");
  const [heroQ, setHeroQ] = useState("");
  const [mainHero, setMainHero] = useState("dori");
  const [mainLane, setMainLane] = useState<"gold" | "exp" | "mid" | "jungle" | "roam">("mid");
  const [mainNote, setMainNote] = useState("");
  const [buildId, setBuildId] = useState<number | undefined>(undefined);
  const [buildHero, setBuildHero] = useState("dori");
  const [title, setTitle] = useState("Моя сборка");
  const [emblem, setEmblem] = useState("mage");
  const [talent, setTalent] = useState("lethal-ignition");
  const [spell, setSpell] = useState("flameshot");
  const [items, setItems] = useState<string[]>(["arcane-boots", "enchanted", "genius", "lt", "holy", "glaive"]);
  const [sit, setSit] = useState("glowing");
  const [note, setNote] = useState("");
  const [buildLane, setBuildLane] = useState("mid");
  const [info, setInfo] = useState("");
  const [code, setCode] = useState("");
  const [shown, setShown] = useState<{ id: number; code: string } | null>(null);

  async function reload() {
    const next = await getCabinet();
    setCab(next);
    setName(next.profile.displayName);
    setMotto(next.profile.motto);
    setRank(next.profile.rankLabel || "Мифик");
    if (ROLES.includes(next.profile.favoriteRole as Role)) setRole(next.profile.favoriteRole as Role);
  }

  useEffect(() => {
    let cancel = false;
    getCabinet()
      .then((next) => {
        if (cancel) return;
        setCab(next);
        setName(next.profile.displayName);
        setMotto(next.profile.motto);
        setRank(next.profile.rankLabel || "Мифик");
        if (ROLES.includes(next.profile.favoriteRole as Role)) setRole(next.profile.favoriteRole as Role);
      })
      .catch((err) => { if (!cancel) setError(explain(err)); });
    return () => { cancel = true; };
  }, []);

  const pool = searchHeroes(heroes, heroQ);
  // выбранный герой должен быть в отфильтрованном списке, иначе в форму уйдёт скрытый
  const mainPick = pool.some((h) => h.id === mainHero) ? mainHero : (pool[0]?.id ?? "");

  async function onProfile(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await saveProfile({ displayName: name, motto, rankLabel: rank, favoriteRole: role });
      await reload();
    } catch (err) { setError(explain(err)); }
  }
  async function onMain(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (!mainPick) { setError("Выбери героя из списка."); return; }
      await saveMain({ heroId: mainPick, lane: mainLane, note: mainNote });
      setMainNote("");
      await reload();
    } catch (err) { setError(explain(err)); }
  }
  async function onBuild(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await saveBuild({
        id: buildId, heroId: buildHero, lane: buildLane as "" | "gold" | "exp" | "mid" | "jungle" | "roam", title, emblemId: emblem, talentId: talent, spellId: spell, items: items.filter(Boolean), situational: sit, note,
      });
      setBuildId(undefined);
      await reload();
    } catch (err) { setError(explain(err)); }
  }

  function editBuild(b: Cabinet["builds"][number]) {
    setBuildId(b.id);
    setBuildHero(b.heroId);
    setBuildLane(b.lane);
    setTitle(b.title);
    setEmblem(b.emblemId);
    setTalent(b.talentId);
    setSpell(b.spellId);
    setItems(b.items.length ? [...b.items, "", "", "", "", "", ""].slice(0, 6) : items);
    setSit(b.situational);
    setNote(b.note);
  }

  const talents = talentsFor(emblem);

  function download(name: string, text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function onExport(id: number) {
    setError("");
    setInfo("");
    try {
      const out = await exportBuild(id);
      download(out.filename, out.json);
      setShown({ id, code: out.code });
      setInfo(`Сборка сохранена в файл с подписью автора «${out.author}». Ниже — короткий код, его можно отправить текстом.`);
    } catch (err) { setError(explain(err)); }
  }
  async function onImport(text: string) {
    setError("");
    setInfo("");
    try {
      const done = await importBuild(text);
      setCode("");
      setInfo(`Сборка «${done.title}» добавлена. Автор: ${done.author}.`);
      await reload();
    } catch (err) { setError(explain(err)); }
  }
  async function onImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await onImport(await file.text());
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs tracking-[0.16em] text-gold uppercase">{rank}</p>
        <h1 className="text-4xl">{name || user?.name || "Кабинет"}</h1>
        <p className="text-muted">{motto || "Добавь девиз, мейнов и свои сборки. Всё это лежит в PGlite на устройстве."}</p>
      </header>
      {error ? <p className="rounded-xl border border-danger px-3 py-2 text-sm text-danger">{error}</p> : null}

      <form onSubmit={onProfile} className="grid gap-3 rounded-2xl border border-line bg-surface p-4 md:grid-cols-2">
        <h2 className="text-2xl md:col-span-2">Профиль</h2>
        <label className="text-sm">Имя на арене
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3" />
        </label>
        <label className="text-sm">Ранг
          <select value={rank} onChange={(e) => setRank(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3">
            {RANKS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="text-sm md:col-span-2">Девиз
          <input value={motto} onChange={(e) => setMotto(e.target.value)} maxLength={80} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3" />
        </label>
        <label className="text-sm">Любимая роль
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="min-h-11 rounded-full bg-gold px-5 font-semibold text-bg">Сохранить профиль</button>
        </div>
      </form>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Мейны</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(cab?.mains ?? []).map((m) => {
            const hero = heroById(m.heroId);
            if (!hero) return null;
            return (
              <article key={m.id} className="flex gap-3 rounded-xl border border-line bg-surface-2 p-2">
                <img src={hero.art} alt="" className="h-16 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{hero.name}</p>
                  <p className="text-xs text-muted">{laneLabel(m.lane)}{m.note ? ` · ${m.note}` : ""}</p>
                  <button type="button" className="mt-1 text-sm text-danger" onClick={async () => { await deleteMain(m.id); await reload(); }}>Убрать</button>
                </div>
              </article>
            );
          })}
        </div>
        <form onSubmit={onMain} className="mt-4 grid gap-2 md:grid-cols-2">
          <input value={heroQ} onChange={(e) => setHeroQ(e.target.value)} placeholder="Найти героя" className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 md:col-span-2" />
          <select value={mainPick} onChange={(e) => setMainHero(e.target.value)} disabled={pool.length === 0} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
            {pool.length === 0 ? <option value="">Никого не нашлось</option> : pool.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
            <select value={mainLane} onChange={(e) => setMainLane(e.target.value as typeof mainLane)} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
            {LANE_KEYS.map((k) => <option key={k} value={k}>{LANES[k]}</option>)}
          </select>
          <input value={mainNote} onChange={(e) => setMainNote(e.target.value)} maxLength={120} placeholder="Заметка: баню на миде" className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 md:col-span-2" />
          <button type="submit" className="min-h-11 rounded-full border border-gold px-4 text-gold md:col-span-2">Добавить мейна</button>
        </form>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-2xl">Мои сборки</h2>
        <div className="mt-3 space-y-3">
          {(cab?.builds ?? []).map((b) => {
            const hero = heroById(b.heroId);
            return (
              <article key={b.id} className="rounded-xl border border-line bg-surface-2 p-3">
                <div className="flex gap-3">
                  {hero ? <img src={hero.art} alt="" className="h-16 w-16 rounded-lg object-cover" /> : null}
                  <div className="min-w-0">
                    <p className="font-semibold">{b.title} · {hero?.name}{b.lane ? <span className="text-gold"> · {laneLabel(b.lane)}</span> : null}</p>
                    {b.author ? <p className="text-xs text-gold">Автор сборки: {b.author}</p> : null}
                    <div className="mt-2"><ItemSlots ids={b.items} situational={b.situational} compact /></div>
                    <p className="text-xs text-muted">{emblemById(b.emblemId)?.name} · {talentById(b.talentId)?.name} · {spellById(b.spellId)?.name}</p>
                    {b.note ? <p className="text-sm">{b.note}</p> : null}
                    {shown?.id === b.id ? (
                      <div className="mt-2 flex gap-2">
                        <input readOnly value={shown.code} onFocus={(e) => e.currentTarget.select()} className="min-h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 text-xs" />
                        <button type="button" className="rounded-full border border-gold px-3 text-xs text-gold" onClick={() => void navigator.clipboard?.writeText(shown.code).then(() => setInfo("Код скопирован."))}>Копировать</button>
                      </div>
                    ) : null}
                    <div className="mt-1 flex gap-3 text-sm">
                      <button type="button" className="text-gold" onClick={() => editBuild(b)}>Править</button>
                      <button type="button" className="text-gold" onClick={() => void onExport(b.id)}>Экспорт</button>
                      <button type="button" className="text-danger" onClick={async () => { await deleteBuild(b.id); await reload(); }}>Удалить</button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {info ? <p className="mt-3 text-sm text-good">{info}</p> : null}
        <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3">
          <h3 className="text-xl">Импорт сборки</h3>
          <p className="text-sm text-muted">Вставь код или выбери файл .mlbb.json от другого игрока — сборка появится здесь с подписью автора.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Код вида MLBB1.…" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" />
            <button type="button" disabled={!code.trim()} onClick={() => void onImport(code)} className="min-h-11 rounded-full border border-gold px-4 text-gold disabled:opacity-50">Добавить по коду</button>
            <label className="min-h-11 cursor-pointer rounded-full border border-line px-4 py-2.5 text-sm">
              Выбрать файл
              <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void onImportFile(e)} />
            </label>
          </div>
        </div>
        <form onSubmit={onBuild} className="mt-4 grid gap-2">
          <h3 className="text-xl">{buildId ? "Правим сборку" : "Новая сборка"}</h3>
          <div className="grid gap-2 md:grid-cols-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={32} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3" />
            <select value={buildHero} onChange={(e) => setBuildHero(e.target.value)} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
              {heroes.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <select value={buildLane} onChange={(e) => setBuildLane(e.target.value)} aria-label="Лайн" className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 md:col-span-2">
              <option value="">Лайн не указан</option>
              {LANE_KEYS.map((k) => <option key={k} value={k}>{LANES[k]}</option>)}
            </select>
            <select value={emblem} onChange={(e) => { setEmblem(e.target.value); const next = talentsFor(e.target.value)[0]; if (next) setTalent(next.id); }} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
              {["tank", "fighter", "assassin", "mage", "marksman", "support"].map((id) => <option key={id} value={id}>{emblemById(id)?.name}</option>)}
            </select>
            <select value={talent} onChange={(e) => setTalent(e.target.value)} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
              {talents.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select value={spell} onChange={(e) => setSpell(e.target.value)} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3 md:col-span-2">
              {["flicker", "flameshot", "petrify", "execute", "purify", "aegis", "inspire", "sprint", "vengeance", "revitalize", "retribution"].map((id) => (
                <option key={id} value={id}>{spellById(id)?.name} · {spellById(id)?.en}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {items.map((id, i) => (
              <select key={i} value={id} onChange={(e) => setItems(items.map((x, idx) => idx === i ? e.target.value : x))} className="min-h-11 rounded-xl border border-line bg-surface-2 px-3">
                <option value="">—</option>
                {["Сапоги", "Урон", "Магия", "Защита", "Поддержка", "Роум"].map((kind) => (
                  <optgroup key={kind} label={kind}>
                    {data.items.filter((it) => it.kind === kind).map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
                  </optgroup>
                ))}
              </select>
            ))}
          </div>
          <ItemSlots ids={items} situational={sit} compact />
          <label className="text-sm">Ситуативный предмет
            <select value={sit} onChange={(e) => setSit(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3">
              {data.items.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
            </select>
          </label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={180} rows={3} placeholder="Когда брать: против хила, если нас двое на опыте…" className="rounded-xl border border-line bg-surface-2 px-3 py-2" />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="min-h-11 rounded-full bg-gold px-5 font-semibold text-bg">{buildId ? "Обновить сборку" : "Сохранить сборку"}</button>
            {buildId ? <button type="button" className="min-h-11 rounded-full border border-line px-4" onClick={() => setBuildId(undefined)}>Новая вместо правки</button> : null}
          </div>
        </form>
      </section>
      <DbTransfer />
    </div>
  );
}
