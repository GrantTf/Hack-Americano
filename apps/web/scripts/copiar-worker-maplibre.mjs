// Copia el worker de MapLibre a public/ para servirlo con una URL fija.
// Con Turbopack, MapLibre 6 calcula la URL del worker relativa al chunk
// (/_next/static/chunks/maplibre-gl-worker.mjs), que no existe: el mapa queda vacío.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const origen = join(dirname(require.resolve("maplibre-gl/package.json")), "dist", "maplibre-gl-worker.mjs");
const destino = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "maplibre-gl-worker.mjs");
mkdirSync(dirname(destino), { recursive: true });
copyFileSync(origen, destino);
console.log(`maplibre: worker copiado a ${destino}`);
