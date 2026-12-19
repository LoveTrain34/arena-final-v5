import { z } from "zod";
import { data, heroById } from "@/data/catalog";
import { encodeShare, makeShare, parseShare } from "@/lib/build-share";

const SESSION_KEY = "arena.local.userId";
const ROLES = ["tank", "fighter", "assassin", "mage", "marksman", "support"] as const;
const LANES = ["gold", "exp", "mid", "jungle", "roam"] as const;
const MAX_BUILDS = 40;

const itemIds = new Set(data.items.map((i) => i.id));
const spellIds = new Set(data.spells.map((s) => s.id));
const emblemIds = new Set(data.emblems.map((e) => e.id));
const talentIds = new Set(data.talents.map((t) => t.id));

const ProfileInput = z.object({
  displayName: z.string().trim().max(24),
  motto: z.string().trim().max(80),
  rankLabel: z.string().trim().max(32),
  favoriteRole: z.enum(ROLES),
});

const MainInput = z.object({
  heroId: z.string().trim().max(40),
  lane: z.enum(LANES),
  note: z.string().trim().max(120),
});

const BuildInput = z.object({
  id: z.number().int().positive().optional(),
  heroId: z.string().trim().max(40),
  lane: z.enum(["", ...LANES]).default(""),
  title: z.string().trim().min(1).max(32),
  emblemId: z.string(),
  talentId: z.string(),
  spellId: z.string(),
  items: z.array(z.string()).max(6),
  situational: z.string(),
  note: z.string().trim().max(180),
});

export type LocalUser = { id: string; email: string; name: string };

export type Cabinet = {
  profile: { displayName: string; motto: string; rankLabel: string; favoriteRole: string };
  mains: { id: number; heroId: string; lane: string; note: string; sortOrder: number }[];
  builds: {
    id: number;
    heroId: string;
    title: string;
    lane: string;
    author: string;
    emblemId: string;
    talentId: string;
    spellId: string;
    items: string[];
    situational: string;
    note: string;
  }[];
};

export type ArenaBackup = {
  format: "arena-pglite-v1";
  exportedAt: string;
  users: { id: string; email: string; name: string; salt: string; passwordHash: string }[];
  profiles: { userId: string; displayName: string; motto: string; rankLabel: string; favoriteRole: string }[];
  mains: { id: number; userId: string; heroId: string; lane: string; note: string; sortOrder: number }[];
  builds: {
    id: number;
    userId: string;
    heroId: string;
    title: string;
    lane?: string;
    author?: string;
    emblemId: string;
    talentId: string;
    spellId: string;
    items: string;
    situational: string;
    note: string;
  }[];
};

const emptyProfile = {
  displayName: "",
  motto: "",
  rankLabel: "Мифик",
  favoriteRole: "mage",
};

const SCHEMA = `
create table if not exists users (
  id text primary key,
  email text unique not null,
  name text not null default '',
  salt text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists profiles (
  user_id text primary key,
  display_name text not null default '',
  motto text not null default '',
  rank_label text not null default 'Мифик',
  favorite_role text not null default 'mage',
  updated_at timestamptz not null default now()
);
create table if not exists mains (
  id serial primary key,
  user_id text not null,
  hero_id text not null,
  lane text not null default 'mid',
  note text not null default '',
  sort_order integer not null default 0,
  unique (user_id, hero_id)
);
create table if not exists builds (
  id serial primary key,
  user_id text not null,
  hero_id text not null,
  title text not null default 'Моя сборка',
  emblem_id text not null default 'mage',
  talent_id text not null default '',
  spell_id text not null default 'flicker',
  items text not null default '',
  situational text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now()
);
`;

type Db = import("@electric-sql/pglite").PGlite;

let opening: Promise<Db> | null = null;

export function getDb(): Promise<Db> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("База открывается только на устройстве"));
  }
  if (!opening) {
    opening = openDb().catch((err) => {
      opening = null;
      throw err;
    });
  }
  return opening;
}

async function openDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create("idb://arena-local-v1");
  await db.exec(SCHEMA);
  // сборки с лайном и автором (для обмена); старые базы дополняются без потери данных
  await db.exec(
    "alter table builds add column if not exists lane text not null default ''; alter table builds add column if not exists author text not null default '';",
  );
  return db;
}

function sessionId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SESSION_KEY);
}

function setSession(id: string | null) {
  if (id) localStorage.setItem(SESSION_KEY, id);
  else localStorage.removeItem(SESSION_KEY);
}

function requireUserId(): string {
  const id = sessionId();
  if (!id) throw new Error("Сначала войди в кабинет.");
  return id;
}

function assertEmail(email: string) {
  const v = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.length > 120) {
    throw new Error("Нужна почта вида name@mail");
  }
  return v;
}

function assertPassword(password: string) {
  if (password.length < 8) throw new Error("Пароль — минимум 8 символов");
  if (password.length > 128) throw new Error("Пароль слишком длинный");
}

function bytesToB64(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function b64ToBytes(s: string) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pbkdf2(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToB64(new Uint8Array(bits));
}

function sameSecret(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function assertLoadout(heroId: string, emblemId: string, talentId: string, spellId: string, items: string[], situational: string) {
  if (!heroById(heroId)) throw new Error("Неизвестный герой");
  if (!emblemIds.has(emblemId)) throw new Error("Неизвестная эмблема");
  if (talentId && !talentIds.has(talentId)) throw new Error("Неизвестный талант");
  if (!spellIds.has(spellId)) throw new Error("Неизвестный спелл");
  for (const id of items) if (!itemIds.has(id)) throw new Error("Неизвестный предмет");
  if (situational && !itemIds.has(situational)) throw new Error("Неизвестный предмет");
}

type UserRow = { id: string; email: string; name: string; salt?: string; password_hash?: string };

function toUser(row: UserRow): LocalUser {
  return { id: row.id, email: row.email, name: row.name };
}

export async function restoreSession(): Promise<LocalUser | null> {
  const id = sessionId();
  if (!id) return null;
  const db = await getDb();
  const res = await db.query<UserRow>("select id, email, name from users where id = $1", [id]);
  const row = res.rows[0];
  if (!row) {
    setSession(null);
    return null;
  }
  return toUser(row);
}

export async function signUp(email: string, password: string, name: string): Promise<LocalUser> {
  const mail = assertEmail(email);
  assertPassword(password);
  const display = name.trim();
  if (!display || display.length > 24) throw new Error("Имя — от 1 до 24 символов");
  const db = await getDb();
  const exists = await db.query<{ id: string }>("select id from users where email = $1", [mail]);
  if (exists.rows[0]) throw new Error("Такая почта уже есть на этом устройстве");
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hash = await pbkdf2(password, salt);
  const id = crypto.randomUUID();
  await db.query(
    "insert into users (id, email, name, salt, password_hash) values ($1, $2, $3, $4, $5)",
    [id, mail, display, bytesToB64(salt), hash],
  );
  await db.query("insert into profiles (user_id, display_name) values ($1, $2)", [id, display]);
  setSession(id);
  return { id, email: mail, name: display };
}

export async function signIn(email: string, password: string): Promise<LocalUser> {
  const mail = assertEmail(email);
  assertPassword(password);
  const db = await getDb();
  const res = await db.query<UserRow>("select id, email, name, salt, password_hash from users where email = $1", [mail]);
  const row = res.rows[0];
  if (!row?.salt || !row.password_hash) throw new Error("Неверная почта или пароль");
  const hash = await pbkdf2(password, b64ToBytes(row.salt));
  if (!sameSecret(hash, row.password_hash)) throw new Error("Неверная почта или пароль");
  setSession(row.id);
  return toUser(row);
}

export function signOut() {
  setSession(null);
}

export async function getCabinet(): Promise<Cabinet> {
  const userId = requireUserId();
  const db = await getDb();
  const profiles = await db.query<{
    display_name: string;
    motto: string;
    rank_label: string;
    favorite_role: string;
  }>("select display_name, motto, rank_label, favorite_role from profiles where user_id = $1", [userId]);
  const mains = await db.query<{
    id: number;
    hero_id: string;
    lane: string;
    note: string;
    sort_order: number;
  }>("select id, hero_id, lane, note, sort_order from mains where user_id = $1 order by sort_order, id", [userId]);
  const builds = await db.query<{
    id: number;
    hero_id: string;
    title: string;
    lane: string;
    author: string;
    emblem_id: string;
    talent_id: string;
    spell_id: string;
    items: string;
    situational: string;
    note: string;
  }>("select id, hero_id, title, lane, author, emblem_id, talent_id, spell_id, items, situational, note from builds where user_id = $1 order by updated_at desc", [userId]);
  const row = profiles.rows[0];
  return {
    profile: row
      ? {
          displayName: row.display_name,
          motto: row.motto,
          rankLabel: row.rank_label,
          favoriteRole: row.favorite_role,
        }
      : emptyProfile,
    mains: mains.rows.map((m) => ({
      id: Number(m.id),
      heroId: m.hero_id,
      lane: m.lane,
      note: m.note,
      sortOrder: Number(m.sort_order),
    })),
    builds: builds.rows.map((b) => ({
      id: Number(b.id),
      heroId: b.hero_id,
      title: b.title,
      lane: b.lane,
      author: b.author,
      emblemId: b.emblem_id,
      talentId: b.talent_id,
      spellId: b.spell_id,
      items: b.items ? b.items.split(",").filter(Boolean) : [],
      situational: b.situational,
      note: b.note,
    })),
  };
}

export async function saveProfile(raw: unknown) {
  const userId = requireUserId();
  const input = ProfileInput.parse(raw);
  const db = await getDb();
  await db.query(
    `insert into profiles (user_id, display_name, motto, rank_label, favorite_role)
     values ($1, $2, $3, $4, $5)
     on conflict (user_id) do update set
       display_name = excluded.display_name,
       motto = excluded.motto,
       rank_label = excluded.rank_label,
       favorite_role = excluded.favorite_role,
       updated_at = now()`,
    [userId, input.displayName, input.motto, input.rankLabel, input.favoriteRole],
  );
}

export async function saveMain(raw: unknown) {
  const userId = requireUserId();
  const input = MainInput.parse(raw);
  if (!heroById(input.heroId)) throw new Error("Неизвестный герой");
  const db = await getDb();
  const existing = await db.query<{ id: number }>("select id from mains where user_id = $1 and hero_id = $2", [userId, input.heroId]);
  if (!existing.rows[0]) {
    const count = await db.query<{ n: number }>("select count(*)::int as n from mains where user_id = $1", [userId]);
    if (Number(count.rows[0]?.n ?? 0) >= 5) throw new Error("В мейнах максимум 5 героев");
    const order = await db.query<{ n: number }>("select coalesce(max(sort_order), 0)::int as n from mains where user_id = $1", [userId]);
    await db.query(
      "insert into mains (user_id, hero_id, lane, note, sort_order) values ($1, $2, $3, $4, $5)",
      [userId, input.heroId, input.lane, input.note, Number(order.rows[0]?.n ?? 0) + 1],
    );
  } else {
    await db.query("update mains set lane = $1, note = $2 where id = $3 and user_id = $4", [
      input.lane,
      input.note,
      existing.rows[0].id,
      userId,
    ]);
  }
}

export async function deleteMain(id: number) {
  const userId = requireUserId();
  const db = await getDb();
  await db.query("delete from mains where id = $1 and user_id = $2", [id, userId]);
}

export async function saveBuild(raw: unknown) {
  const userId = requireUserId();
  const input = BuildInput.parse(raw);
  assertLoadout(input.heroId, input.emblemId, input.talentId, input.spellId, input.items, input.situational);
  const db = await getDb();
  const items = input.items.filter(Boolean).join(",");
  const author = "";
  if (input.id) {
    const owned = await db.query<{ id: number }>("select id from builds where id = $1 and user_id = $2", [input.id, userId]);
    if (!owned.rows[0]) throw new Error("Сборка не найдена");
    await db.query(
      `update builds set hero_id = $1, title = $2, emblem_id = $3, talent_id = $4, spell_id = $5,
        items = $6, situational = $7, note = $8, lane = $11, updated_at = now()
       where id = $9 and user_id = $10`,
      [input.heroId, input.title, input.emblemId, input.talentId, input.spellId, items, input.situational, input.note, input.id, userId, input.lane],
    );
  } else {
    const count = await db.query<{ n: number }>("select count(*)::int as n from builds where user_id = $1", [userId]);
    if (Number(count.rows[0]?.n ?? 0) >= MAX_BUILDS) throw new Error(`Не больше ${MAX_BUILDS} сборок в кабинете`);
    await db.query(
      `insert into builds (user_id, hero_id, title, emblem_id, talent_id, spell_id, items, situational, note, lane, author)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [userId, input.heroId, input.title, input.emblemId, input.talentId, input.spellId, items, input.situational, input.note, input.lane, author],
    );
  }
}

/** Ник для подписи: «Имя на арене», а если его нет — имя аккаунта. */
async function myNick(userId: string): Promise<string> {
  const db = await getDb();
  const p = await db.query<{ display_name: string }>("select display_name from profiles where user_id = $1", [userId]);
  const u = await db.query<{ name: string }>("select name from users where id = $1", [userId]);
  return (p.rows[0]?.display_name || u.rows[0]?.name || "").trim();
}

/** Готовая к отправке сборка: файл (JSON) и короткий код. Подпись — ник автора. */
export async function exportBuild(id: number): Promise<{ filename: string; json: string; code: string; author: string }> {
  const userId = requireUserId();
  const db = await getDb();
  const res = await db.query<{
    hero_id: string; title: string; lane: string; author: string; emblem_id: string; talent_id: string;
    spell_id: string; items: string; situational: string; note: string;
  }>(
    "select hero_id, title, lane, author, emblem_id, talent_id, spell_id, items, situational, note from builds where id = $1 and user_id = $2",
    [id, userId],
  );
  const b = res.rows[0];
  if (!b) throw new Error("Сборка не найдена");
  // у чужой (импортированной) сборки автор остаётся прежним — подпись не теряется
  const author = b.author || (await myNick(userId));
  if (!author) throw new Error("Сначала укажи «Имя на арене» в профиле — оно будет подписью автора.");
  const share = makeShare(author.slice(0, 24), {
    heroId: b.hero_id,
    lane: (LANES as readonly string[]).includes(b.lane) ? (b.lane as (typeof LANES)[number]) : "",
    title: b.title,
    emblemId: b.emblem_id,
    talentId: b.talent_id,
    spellId: b.spell_id,
    items: b.items ? b.items.split(",").filter(Boolean) : [],
    situational: b.situational,
    note: b.note,
  });
  const safe = `${heroById(b.hero_id)?.en ?? b.hero_id}-${b.title}`.replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 60);
  return { filename: `${safe}.mlbb.json`, json: JSON.stringify(share, null, 2), code: encodeShare(share), author: share.author };
}

/** Импорт сборки из файла или кода: попадает в кабинет с подписью автора. */
export async function importBuild(text: string): Promise<{ title: string; author: string }> {
  const userId = requireUserId();
  const share = parseShare(text);
  const b = share.build;
  assertLoadout(b.heroId, b.emblemId, b.talentId, b.spellId, b.items.filter(Boolean), b.situational);
  const db = await getDb();
  const count = await db.query<{ n: number }>("select count(*)::int as n from builds where user_id = $1", [userId]);
  if (Number(count.rows[0]?.n ?? 0) >= MAX_BUILDS) throw new Error(`Не больше ${MAX_BUILDS} сборок в кабинете`);
  await db.query(
    `insert into builds (user_id, hero_id, title, emblem_id, talent_id, spell_id, items, situational, note, lane, author)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [userId, b.heroId, b.title, b.emblemId, b.talentId, b.spellId, b.items.filter(Boolean).join(","), b.situational, b.note, b.lane, share.author],
  );
  return { title: b.title, author: share.author };
}

export async function deleteBuild(id: number) {
  const userId = requireUserId();
  const db = await getDb();
  await db.query("delete from builds where id = $1 and user_id = $2", [id, userId]);
}

export async function exportDatabase(): Promise<ArenaBackup> {
  const db = await getDb();
  const users = await db.query<{ id: string; email: string; name: string; salt: string; password_hash: string }>(
    "select id, email, name, salt, password_hash from users order by created_at",
  );
  const profiles = await db.query<{
    user_id: string;
    display_name: string;
    motto: string;
    rank_label: string;
    favorite_role: string;
  }>("select user_id, display_name, motto, rank_label, favorite_role from profiles");
  const mains = await db.query<{
    id: number;
    user_id: string;
    hero_id: string;
    lane: string;
    note: string;
    sort_order: number;
  }>("select id, user_id, hero_id, lane, note, sort_order from mains order by id");
  const builds = await db.query<{
    id: number;
    user_id: string;
    hero_id: string;
    title: string;
    lane: string;
    author: string;
    emblem_id: string;
    talent_id: string;
    spell_id: string;
    items: string;
    situational: string;
    note: string;
  }>("select id, user_id, hero_id, title, lane, author, emblem_id, talent_id, spell_id, items, situational, note from builds order by id");
  return {
    format: "arena-pglite-v1",
    exportedAt: new Date().toISOString(),
    users: users.rows.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      salt: u.salt,
      passwordHash: u.password_hash,
    })),
    profiles: profiles.rows.map((p) => ({
      userId: p.user_id,
      displayName: p.display_name,
      motto: p.motto,
      rankLabel: p.rank_label,
      favoriteRole: p.favorite_role,
    })),
    mains: mains.rows.map((m) => ({
      id: Number(m.id),
      userId: m.user_id,
      heroId: m.hero_id,
      lane: m.lane,
      note: m.note,
      sortOrder: Number(m.sort_order),
    })),
    builds: builds.rows.map((b) => ({
      id: Number(b.id),
      userId: b.user_id,
      heroId: b.hero_id,
      title: b.title,
      lane: b.lane,
      author: b.author,
      emblemId: b.emblem_id,
      talentId: b.talent_id,
      spellId: b.spell_id,
      items: b.items,
      situational: b.situational,
      note: b.note,
    })),
  };
}

function asArray(value: unknown, label: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) throw new Error(`В копии нет списка «${label}»`);
  if (value.length > 500) throw new Error("Копия слишком большая");
  return value.filter((row) => row && typeof row === "object") as Record<string, unknown>[];
}

function str(row: Record<string, unknown>, key: string, max: number) {
  const v = row[key];
  if (typeof v !== "string") return "";
  return v.slice(0, max);
}

export async function importDatabase(raw: unknown): Promise<number> {
  if (!raw || typeof raw !== "object") throw new Error("Это не файл копии");
  const dump = raw as Record<string, unknown>;
  if (dump.format !== "arena-pglite-v1") throw new Error("Неизвестный формат копии");
  const users = asArray(dump.users, "users");
  const profiles = asArray(dump.profiles, "profiles");
  const mains = asArray(dump.mains, "mains");
  const builds = asArray(dump.builds, "builds");
  if (users.length > 30) throw new Error("Не больше 30 аккаунтов в копии");
  const db = await getDb();
  await db.exec("begin");
  try {
    await db.exec("delete from builds; delete from mains; delete from profiles; delete from users;");
    for (const row of users) {
      const id = str(row, "id", 80);
      const email = str(row, "email", 120).toLowerCase();
      const salt = str(row, "salt", 80);
      const passwordHash = str(row, "passwordHash", 80);
      if (!id || !email || !salt || !passwordHash) continue;
      await db.query("insert into users (id, email, name, salt, password_hash) values ($1, $2, $3, $4, $5)", [
        id,
        email,
        str(row, "name", 24),
        salt,
        passwordHash,
      ]);
    }
    for (const row of profiles) {
      const userId = str(row, "userId", 80);
      if (!userId) continue;
      await db.query(
        "insert into profiles (user_id, display_name, motto, rank_label, favorite_role) values ($1, $2, $3, $4, $5) on conflict (user_id) do nothing",
        [userId, str(row, "displayName", 24), str(row, "motto", 80), str(row, "rankLabel", 32) || "Мифик", str(row, "favoriteRole", 20) || "mage"],
      );
    }
    for (const row of mains) {
      const userId = str(row, "userId", 80);
      const heroId = str(row, "heroId", 40);
      if (!userId || !heroId) continue;
      await db.query(
        "insert into mains (user_id, hero_id, lane, note, sort_order) values ($1, $2, $3, $4, $5) on conflict (user_id, hero_id) do nothing",
        [userId, heroId, str(row, "lane", 20) || "mid", str(row, "note", 120), Number(row.sortOrder) || 0],
      );
    }
    for (const row of builds) {
      const userId = str(row, "userId", 80);
      const heroId = str(row, "heroId", 40);
      if (!userId || !heroId) continue;
      await db.query(
        "insert into builds (user_id, hero_id, title, emblem_id, talent_id, spell_id, items, situational, note, lane, author) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [
          userId,
          heroId,
          str(row, "title", 32) || "Моя сборка",
          str(row, "emblemId", 40),
          str(row, "talentId", 40),
          str(row, "spellId", 40),
          str(row, "items", 240),
          str(row, "situational", 40),
          str(row, "note", 180),
          (LANES as readonly string[]).includes(str(row, "lane", 20)) ? str(row, "lane", 20) : "",
          str(row, "author", 24),
        ],
      );
    }
    await db.exec("commit");
  } catch (err) {
    try {
      await db.exec("rollback");
    } catch {
      // keep the original error
    }
    throw err instanceof Error ? err : new Error("Не удалось восстановить копию");
  }
  setSession(null);
  return users.length;
}
