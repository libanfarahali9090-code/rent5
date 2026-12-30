import assert from "node:assert/strict";
import { test } from "node:test";
import { blurCode, blurStyle } from "../lib/blur.ts";
import { inTriangle } from "../lib/triangle.ts";

test("a photo's preview survives the trip through its file name", () => {
  const code = blurCode(Array.from({ length: 48 }, (_, i) => i * 5));
  assert.match(code, /^[0-9a-f]{72}$/);
  assert.match(blurStyle(`https://x.co/p/abc-b${code}.jpg`).backgroundImage, /data:image\/svg/);
  assert.equal(blurStyle("https://x.co/p/abc.jpg"), undefined);
});
test("the safe triangle covers the way to the submenu only", () => {
  const from = { x: 0, y: 50 }, top = { x: 100, y: 0 }, bottom = { x: 100, y: 100 };
  assert.equal(inTriangle({ x: 60, y: 55 }, from, top, bottom), true);
  assert.equal(inTriangle({ x: 10, y: 90 }, from, top, bottom), false);
});
