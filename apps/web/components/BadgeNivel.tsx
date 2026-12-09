import { ETIQUETA_NIVEL, type Nivel } from "@territorio/shared";

interface BadgeNivelProps {
  nivel: Nivel;
  puntaje?: number;
  tamano?: "sm" | "md" | "lg";
}

const CLASES_NIVEL: Record<Nivel, string> = {
  bajo: "bg-riesgo-bajo text-marca-blanco",
  medio: "bg-riesgo-medio text-marca-azul",
  alto: "bg-riesgo-alto text-marca-blanco",
  critico: "bg-riesgo-critico text-marca-blanco",
};

const CLASES_TAMANO = {
  sm: "px-2.5 py-0.5 text-sm",
  md: "px-3 py-1 text-sm",
  lg: "px-4 py-1.5 text-base",
};

export function BadgeNivel({ nivel, puntaje, tamano = "md" }: BadgeNivelProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm font-bold tracking-wide ${CLASES_NIVEL[nivel]} ${CLASES_TAMANO[tamano]}`}
    >
      <span>{ETIQUETA_NIVEL[nivel]}</span>
      {typeof puntaje === "number" && (
        <span className="font-extrabold">· {puntaje.toFixed(1)}</span>
      )}
    </span>
  );
}
