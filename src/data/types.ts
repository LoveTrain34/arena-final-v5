export type Role = "tank" | "fighter" | "assassin" | "mage" | "marksman" | "support";
export type Tier = "S+" | "S" | "A" | "B" | "C";
export type PatchTag = "" | "new" | "buff" | "nerf" | "adjust";

export type Item = { id: string; name: string; en: string; kind: string };
export type Spell = { id: string; name: string; en: string; cd: string; text: string };
export type Talent = { id: string; emblem: string; name: string; text: string };
export type Emblem = { id: string; name: string; text: string };
export type Skill = { name: string; text: string };
export type Note = { k: string; t: string; d: string };

export type Hero = {
  id: string;
  name: string;
  en: string;
  role: Role;
  sub: Role | "";
  lane: string;
  tier: Tier;
  tag: PatchTag;
  art: string;
  emblem: string;
  talent: string;
  spell: string;
  items: string[];
  sit: string;
  counters: string[];
  strong: string;
  blurb: string;
  note: string;
  skills: Skill[];
};

export type Catalog = {
  version: string;
  season: string;
  released: string;
  notes: Note[];
  items: Item[];
  spells: Spell[];
  emblems: Emblem[];
  talents: Talent[];
  heroes: Hero[];
};
