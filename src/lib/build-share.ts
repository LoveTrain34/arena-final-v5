import { z } from "zod";

/**
 * Обмен сборками: файл .json или короткий код «MLBB1.…».
 * Здесь только форма данных. Проверка, что предметы/эмблемы существуют, — в local-db (assertLoadout).
 */
export const BUILD_FORMAT = "build-v1";
export const CODE_PREFIX = "MLBB1.";
const LANE_VALUES = ["", "gold", "exp", "mid", "jungle", "roam"] as const;

const Shared = z.object({
  app: z.literal("mlbb-counter"),
  format: z.literal(BUILD_FORMAT),
  author: z.string().trim().min(1, "В сборке не указан автор").max(24),
  exportedAt: z.string().max(40).optional(),
  build: z.object({
    heroId: z.string().trim().min(1).max(40),
    lane: z.enum(LANE_VALUES).catch(""),
    title: z.string().trim().min(1).max(32),
    emblemId: z.string().max(40),
    talentId: z.string().max(40),
    spellId: z.string().max(40),
    items: z.array(z.string().max(40)).max(6),
    situational: z.string().max(40),
    note: z.string().trim().max(180).catch(""),
  }),
});

export type SharedBuild = z.infer<typeof Shared>;
export type SharedBuildBody = SharedBuild["build"];

export function makeShare(author: string, build: SharedBuildBody): SharedBuild {
  return { app: "mlbb-counter", format: BUILD_FORMAT, author, exportedAt: new Date().toISOString(), build };
}

function toB64Url(text: string) {
  const bytes = new TextEncoder().encode(text);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(code: string) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeShare(share: SharedBuild): string {
  return CODE_PREFIX + toB64Url(JSON.stringify(share));
}

/** Принимает текст файла (JSON) или код «MLBB1.…». Бросает понятную русскую ошибку. */
export function parseShare(input: string): SharedBuild {
  const text = input.trim();
  if (!text) throw new Error("Вставь код сборки или выбери файл");
  if (text.length > 6000) throw new Error("Слишком длинный текст для сборки");
  let json: unknown;
  try {
    json = JSON.parse(text.startsWith(CODE_PREFIX) ? fromB64Url(text.slice(CODE_PREFIX.length)) : text);
  } catch {
    throw new Error("Это не похоже на сборку: код повреждён или файл не тот");
  }
  const res = Shared.safeParse(json);
  if (!res.success) {
    const first = res.error.issues[0];
    if (first?.message && first.message.startsWith("В сборке")) throw new Error(first.message);
    throw new Error("Это не сборка МЛББ Counter или файл повреждён");
  }
  return res.data;
}
