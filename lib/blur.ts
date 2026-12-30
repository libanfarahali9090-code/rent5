// A 4 x 3 pixel copy of a photo is written into its file name, so a soft preview can show before it loads
export const BLUR_W = 4, BLUR_H = 3;

export const blurCode = (rgba: ArrayLike<number>) =>
  Array.from({ length: BLUR_W * BLUR_H }, (_, i) => [0, 1, 2].map((c) => rgba[i * 4 + c].toString(16).padStart(2, "0")).join("")).join("");

/** Background for an <img>. Older photos have no preview and get the plain placeholder colour. */
export function blurStyle(url: string | undefined) {
  const hex = url?.match(/-b([0-9a-f]{72})\.jpg$/)?.[1];
  if (!hex) return undefined;
  const cells = hex.match(/.{6}/g)!.map((c, i) => `<rect x="${i % BLUR_W}" y="${Math.floor(i / BLUR_W)}" width="1.05" height="1.05" fill="#${c}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3" preserveAspectRatio="none"><filter id="b" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation=".5" edgeMode="duplicate"/></filter><g filter="url(#b)">${cells}</g></svg>`;
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundSize: "cover" };
}
