import type { Accion, Nivel, TipoAmenaza } from "@territorio/shared";

export const MAP_STYLE_POSITRON =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";

export const MAP_STYLE_DARK_MATTER =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

export const MAP_INITIAL_VIEW = {
  longitude: -74.8,
  latitude: 10.955,
  zoom: 12.1,
} as const;

export const RANGO_NIVEL: Record<Nivel, string> = {
  bajo: "0–39",
  medio: "40–59",
  alto: "60–79",
  critico: "80–100",
};

export const ETIQUETA_AMENAZA: Record<TipoAmenaza, string> = {
  inundacion: "Inundación",
  deslizamiento: "Deslizamiento",
  incendio_forestal: "Incendio forestal",
};

export const ETIQUETA_ACCION: Record<Accion, string> = {
  mitigar: "Mitigar",
  reubicar: "Reubicar",
  vigilar: "Vigilar",
  comunicar: "Comunicar",
};

export function formatearCop(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "Sin estimar";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);
}

export function formatearNumero(valor: number): string {
  return new Intl.NumberFormat("es-CO").format(valor);
}

export function formatearFechaHora(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function nivelPredominante(porNivel: Record<Nivel, number>): Nivel {
  const orden: Nivel[] = ["critico", "alto", "medio", "bajo"];
  let mejor: Nivel = "bajo";
  let max = -1;
  for (const n of orden) {
    const v = porNivel[n] ?? 0;
    if (v > max) {
      max = v;
      mejor = n;
    }
  }
  return mejor;
}
