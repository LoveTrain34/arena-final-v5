import type { Hero } from "@/data/types";

/** Раскладки: что получится, если набрать русское слово на английской клавиатуре и наоборот. */
const RU = "йцукенгшщзхъфывапролджэячсмитьбю";
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const EN_TO_RU = new Map([...EN].map((c, i) => [c, RU[i]]));
const RU_TO_EN = new Map([...RU].map((c, i) => [c, EN[i]]));

/** Иные написания имён, которые игроки вбивают в поиск. */
const ALIASES: Record<string, string[]> = {
  alice: ["алиса", "элис"],
  bane: ["бейн"],
  natalia: ["наталия"],
  freya: ["фрейя", "фрея"],
  chou: ["чу", "чоу"],
  karrie: ["кэрри", "кери", "карри"],
  jawhead: ["джавхед", "джо"],
  kaja: ["кая", "каджа"],
  thamuz: ["туэмус", "туемус"],
  badang: ["бадан"],
  phoveus: ["фовеус"],
  dyrroth: ["дирот", "диррот"],
  popol: ["попол", "пополь", "попол и купа", "kupa"],
  yuzhong: ["юй чжун", "юйчжун", "yuzhong", "чжун"],
  xavier: ["ксавье"],
  beatrix: ["битрикс", "беатрикс"],
  hylos: ["хилос", "хайлос"],
  change: ["чан э", "чанэ", "change", "чанъэ"],
  yisunshin: ["ли сунсин", "yisunshin", "yi sun shin", "сунсин", "ли сун син"],
  xborg: ["борг", "иксборг", "xborg"],
  lapulapu: ["лапу", "lapu"],
  luoyi: ["луо и", "луои", "ло и"],
  suyou: ["суйо", "сую"],
  cecilion: ["цецилион"],
  helcurt: ["хелкурт", "хелькурт"],
  moskov: ["московь"],
  rafaela: ["рафаэлла", "рафаэла"],
  guinevere: ["гвинивер"],
  saber: ["сейбер"],
  eudora: ["эудора"],
  zhask: ["жаск"],
  pharsa: ["фарса"],
  gusion: ["гусион"],
  uranus: ["уран"],
  claude: ["клод"],
  vale: ["вейл"],
  lunox: ["лунокс"],
  terizla: ["теризла"],
  baxia: ["баксия"],
  silvanna: ["сильванна"],
  barats: ["баратс"],
  brody: ["броди"],
  aamon: ["аамон"],
  cici: ["цици"],
};

/** Приводит строку к виду, в котором ё=е, э=е, й=и, нет ь/ъ, апострофов, пробелов и точек. */
export function norm(input: string): string {
  return input
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/э/g, "е")
    .replace(/й/g, "и")
    .replace(/[ьъ'’`´]/g, "")
    .replace(/[^a-zа-я0-9]/g, "");
}

function swapLayout(q: string): string {
  const lower = q.toLowerCase();
  return [...lower]
    .map((c) => EN_TO_RU.get(c) ?? RU_TO_EN.get(c) ?? c)
    .join("");
}

const cache = new WeakMap<Hero, string[]>();
function keysOf(h: Hero): string[] {
  let k = cache.get(h);
  if (!k) {
    k = [h.name, h.en, h.id, ...(ALIASES[h.id] ?? [])].map(norm).filter(Boolean);
    cache.set(h, k);
  }
  return k;
}

/** 3 — имя начинается с запроса, 2 — совпадение с началом слова, 1 — где-то внутри, 0 — нет. */
function score(h: Hero, q: string): number {
  if (!q) return 3;
  let best = 0;
  for (const key of keysOf(h)) {
    if (key === q) return 4;
    if (key.startsWith(q)) best = Math.max(best, 3);
    else if (key.includes(q)) best = Math.max(best, 1);
  }
  return best;
}

/** Поиск героя по имени (рус/англ), id и частым вариантам написания. Описание не учитывается. */
export function searchHeroes(list: Hero[], query: string): Hero[] {
  const q = norm(query);
  if (!q) return list;
  const run = (needle: string) =>
    list
      .map((h, i) => ({ h, i, s: score(h, needle) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .map((x) => x.h);
  const direct = run(q);
  if (direct.length) return direct;
  const swapped = norm(swapLayout(query));
  return swapped && swapped !== q ? run(swapped) : [];
}
