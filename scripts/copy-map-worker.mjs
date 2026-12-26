// MapLibre loads its worker as a separate file; copy it where the browser can fetch it
import { cpSync, mkdirSync, readdirSync } from "node:fs";
mkdirSync("public/maplibre", { recursive: true });
for (const f of readdirSync("node_modules/maplibre-gl/dist"))
  if (/^maplibre-gl-(worker|shared)\.mjs$/.test(f)) cpSync(`node_modules/maplibre-gl/dist/${f}`, `public/maplibre/${f}`);
