import { ETIQUETA_NIVEL, type Nivel } from "@territorio/shared";
import { RANGO_NIVEL } from "@/lib/formatos";

const NIVELES: { nivel: Nivel; dotClass: string }[] = [
  { nivel: "critico", dotClass: "bg-riesgo-critico" },
  { nivel: "alto", dotClass: "bg-riesgo-alto" },
  { nivel: "medio", dotClass: "bg-riesgo-medio" },
  { nivel: "bajo", dotClass: "bg-riesgo-bajo" },
];

export function LeyendaRiesgo({ mostrarCauces = true }: { mostrarCauces?: boolean }) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-marca-grisClaro bg-marca-blanco px-3.5 py-2 text-sm text-marca-gris shadow-sm"
      aria-label="Leyenda de niveles de riesgo"
    >
      <span className="font-bold text-marca-azul">Nivel de riesgo:</span>
      {NIVELES.map(({ nivel, dotClass }) => (
        <span key={nivel} className="inline-flex items-center gap-1.5">
          <span className={`h-3.5 w-3.5 rounded-full ${dotClass}`} aria-hidden="true" />
          <span className="font-semibold text-marca-azul">{ETIQUETA_NIVEL[nivel]}</span>
          <span className="text-xs text-marca-gris">({RANGO_NIVEL[nivel]})</span>
        </span>
      ))}
      {mostrarCauces && (
        <span className="inline-flex items-center gap-1.5 border-l border-marca-grisClaro pl-3">
          <span className="h-0.5 w-4 bg-marca-azul" aria-hidden="true" />
          <span className="font-semibold text-marca-azul">Cauce</span>
        </span>
      )}
    </div>
  );
}
