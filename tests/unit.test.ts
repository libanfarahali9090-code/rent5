import assert from "node:assert/strict";
import { test } from "node:test";
import { DICT } from "../lib/i18n.ts";
import { CATEGORIES, CITIES, money, TYPES } from "../lib/types.ts";

test("birr formatting", () => {
  assert.equal(money(10000), "ETB 10,000");
  assert.equal(money(10000, "am"), "10,000 ብር");
});
test("every property type has a category page", () => assert.deepEqual(CATEGORIES.map((c) => c.type), [...TYPES]));
test("city addresses are unique", () => assert.equal(new Set(CITIES.map((c) => c.slug)).size, CITIES.length));
test("Amharic has every English text", () => {
  for (const key of Object.keys(DICT.en) as (keyof typeof DICT.en)[]) assert.ok(DICT.am[key], key);
});
