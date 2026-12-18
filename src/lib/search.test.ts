import assert from "node:assert/strict";
import { test } from "node:test";
import { searchHeroes } from "./search.ts";

const h = (id: string, name: string, en: string, blurb = "") => ({ id, name, en, blurb }) as never;
const roster = [
  h("balmond", "Бальмонд", "Balmond", "Файтер"),
  h("alice", "Элис", "Alice", "Маг-танк"),
  h("dori", "Дори", "Dori", "Маг середины"),
  h("change", "Чанъэ", "Chang'e"),
  h("xavier", "Ксавьер", "Xavier"),
  h("lapulapu", "Лапу-Лапу", "Lapu-Lapu"),
];
const ids = (q: string) => searchHeroes(roster, q).map((x: { id: string }) => x.id);

test("описание не участвует в поиске", () => assert.deepEqual(ids("маг"), []));
test("регистр и ё/е", () => assert.deepEqual(ids("ДОРИ"), ["dori"]));
test("ь/ъ и апостроф", () => {
  assert.deepEqual(ids("балмонд"), ["balmond"]);
  assert.deepEqual(ids("chang e"), ["change"]);
});
test("дефис и пробел", () => assert.deepEqual(ids("лапу лапу"), ["lapulapu"]));
test("другое написание имени", () => assert.deepEqual(ids("алиса"), ["alice"]));
test("неверная раскладка", () => {
  assert.deepEqual(ids("ljhb"), ["dori"]);
  assert.deepEqual(ids("rcfdmth"), ["xavier"]);
});
test("пустой запрос — весь список", () => assert.equal(ids("  ").length, roster.length));
