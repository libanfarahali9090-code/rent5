import { csvCell } from "../lib/csv.ts";
import { cleanDetails } from "../lib/fields.ts";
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

test("only known details with valid values are kept", () => {
  const form: Record<string, string> = { d_floor: "3", d_living_rooms: "-1", d_house_type: "Villa", d_deposit: "20000", d_available_from: "soon" };
  assert.deepEqual(cleanDetails("Apartment", (k) => form[k] ?? ""), { floor: 3, deposit: 20000 });
});

test("CSV cells are quoted and cannot run as formulas", () => {
  assert.equal(csvCell('a "b", c'), '"a ""b"", c"');
  assert.equal(csvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
});
