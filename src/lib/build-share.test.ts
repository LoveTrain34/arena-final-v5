import assert from "node:assert/strict";
import test from "node:test";
import { encodeShare, makeShare, parseShare } from "./build-share.ts";

const body = {
  heroId: "dori", lane: "mid" as const, title: "Мид «Дори»", emblemId: "mage", talentId: "lethal-ignition",
  spellId: "flameshot", items: ["arcane-boots", "genius"], situational: "glowing", note: "Бей по ротации",
};

test("код туда и обратно, русский текст сохраняется", () => {
  const code = encodeShare(makeShare("Игрок", body));
  assert.ok(code.startsWith("MLBB1."));
  const back = parseShare(code);
  assert.equal(back.author, "Игрок");
  assert.deepEqual(back.build, body);
});

test("файл JSON тоже читается", () => {
  const back = parseShare(JSON.stringify(makeShare("Nick", body)));
  assert.equal(back.build.heroId, "dori");
});

test("без автора, мусор и пустота отклоняются", () => {
  assert.throws(() => parseShare(JSON.stringify(makeShare("", body))), /автор/);
  assert.throws(() => parseShare("MLBB1.abc"), /не похоже/);
  assert.throws(() => parseShare("{}"), /не сборка/);
  assert.throws(() => parseShare("  "), /Вставь/);
});

test("странный лайн превращается в пустой, лишнее не ломает", () => {
  const share = makeShare("A", { ...body, lane: "mid" });
  const raw = JSON.parse(JSON.stringify(share));
  raw.build.lane = "hax";
  assert.equal(parseShare(JSON.stringify(raw)).build.lane, "");
});
