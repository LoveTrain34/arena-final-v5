import type { Hero, Item, Role, Spell, Talent, Tier } from "./types";
import { catalog } from "./catalog.gen";

export const data = catalog;
export const heroes = catalog.heroes;

const heroMap = new Map(heroes.map((h) => [h.id, h]));
const itemMap = new Map(catalog.items.map((i) => [i.id, i]));
const spellMap = new Map(catalog.spells.map((s) => [s.id, s]));
const emblemMap = new Map(catalog.emblems.map((e) => [e.id, e]));
const talentMap = new Map(catalog.talents.map((t) => [t.id, t]));

export function heroById(id: string): Hero | undefined {
  return heroMap.get(id);
}
export function itemById(id: string): Item | undefined {
  return itemMap.get(id);
}
export function spellById(id: string): Spell | undefined {
  return spellMap.get(id);
}
export function emblemById(id: string) {
  return emblemMap.get(id);
}
export function talentById(id: string): Talent | undefined {
  return talentMap.get(id);
}
export function talentsFor(emblem: string): Talent[] {
  return catalog.talents.filter((t) => t.emblem === emblem);
}

export const ROLE_LABEL: Record<Role, string> = {
  tank: "Танк",
  fighter: "Боец",
  assassin: "Убийца",
  mage: "Маг",
  marksman: "Стрелок",
  support: "Поддержка",
};

export const LANES: Record<string, string> = {
  gold: "Золотая",
  exp: "Опыт",
  mid: "Мид",
  jungle: "Лес",
  roam: "Роум",
};

export function laneLabel(lane: string): string {
  return lane
    .split("/")
    .map((part) => LANES[part] ?? part)
    .join(" · ");
}

export const TIER_ORDER: Tier[] = ["S+", "S", "A", "B", "C"];

export const RANKS = [
  "Воин",
  "Элита",
  "Мастер",
  "Грандмастер",
  "Эпик",
  "Легенда",
  "Мифик",
  "Мифическая честь",
  "Мифическая слава",
  "Мифический бессмертный",
];

export function rolePair(hero: Hero): string {
  const sub = hero.sub ? ` / ${ROLE_LABEL[hero.sub]}` : "";
  return `${ROLE_LABEL[hero.role]}${sub}`;
}
