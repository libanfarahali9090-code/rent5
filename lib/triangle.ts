export type Point = { x: number; y: number };
const side = (p: Point, a: Point, b: Point) => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
/** Is the pointer still inside the triangle from where it was to the submenu's near corners? */
export function inTriangle(p: Point, a: Point, b: Point, c: Point) {
  const d = [side(p, a, b), side(p, b, c), side(p, c, a)];
  return !(d.some((v) => v < 0) && d.some((v) => v > 0));
}
