"use client";

import { getVersion, setWorkerUrl } from "maplibre-gl";

// El worker se copia a public/ en `dev` y `build` (scripts/copiar-worker-maplibre.mjs).
// Importar este módulo antes de montar cualquier <Map>.
if (typeof window !== "undefined") {
  setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);
}
