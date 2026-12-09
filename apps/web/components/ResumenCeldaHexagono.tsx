import type { HexagonoRiesgo, ResumenOtrosHexagonos } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";
import { formatearNumero } from "@/lib/formatos";

interface ResumenCeldaHexagonoProps {
  celda: HexagonoRiesgo;
  cantidadVecinos: number | null;
  cargandoVecinos: boolean;
  errorVecinos: string | null;
  onCerrar: () => void;
}

export function ResumenCeldaHexagono({
  celda,
  cantidadVecinos,
  cargandoVecinos,
  errorVecinos,
  onCerrar,
}: ResumenCeldaHexagonoProps) {
  return (
    <div
      className="rounded-md border-2 border-marca-azul bg-marca-blanco p-4 shadow-sm"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-marca-gris">
            Celda H3 · Resolución {celda.resolucion} ·{" "}
            <span className="font-mono text-marca-azul">{celda.celda}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <BadgeNivel
              nivel={celda.nivel_predominante}
              puntaje={celda.puntaje_promedio}
              tamano="md"
            />
            {cargandoVecinos ? (
              <span className="text-sm font-semibold text-marca-gris">
                Consultando celdas vecinas...
              </span>
            ) : errorVecinos ? (
              <span className="text-sm font-semibold text-riesgo-critico">{errorVecinos}</span>
            ) : cantidadVecinos !== null ? (
              <span className="rounded-sm bg-marca-azul px-2.5 py-0.5 text-xs font-bold text-marca-amarillo">
                {cantidadVecinos} {cantidadVecinos === 1 ? "celda vecina resaltada" : "celdas vecinas resaltadas"}
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md border border-marca-grisClaro px-3 py-1 text-xs font-bold text-marca-azul hover:border-marca-azul"
        >
          Limpiar selección
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-sm border border-marca-grisClaro/80 bg-marca-grisClaro/15 p-3">
          <dt className="text-xs font-bold uppercase text-marca-gris">Inmuebles</dt>
          <dd className="mt-1 text-2xl font-extrabold text-marca-azul">
            {formatearNumero(celda.inmuebles)}
          </dd>
        </div>
        <div className="rounded-sm border border-marca-grisClaro/80 bg-marca-grisClaro/15 p-3">
          <dt className="text-xs font-bold uppercase text-marca-gris">Puntaje promedio</dt>
          <dd className="mt-1 text-2xl font-extrabold text-marca-azul">
            {celda.puntaje_promedio.toFixed(1)}
          </dd>
        </div>
        <div className="rounded-sm border border-marca-grisClaro/80 bg-marca-grisClaro/15 p-3">
          <dt className="text-xs font-bold uppercase text-marca-gris">Personas expuestas</dt>
          <dd className="mt-1 text-2xl font-extrabold text-marca-azul">
            {formatearNumero(celda.personas_expuestas)}
          </dd>
        </div>
        <div className="rounded-sm border border-marca-grisClaro/80 bg-marca-grisClaro/15 p-3">
          <dt className="text-xs font-bold uppercase text-marca-gris">Eventos históricos</dt>
          <dd className="mt-1 text-2xl font-extrabold text-marca-azul">
            {formatearNumero(celda.eventos_historicos)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function NotaOtrosHexagonos({ otros }: { otros: ResumenOtrosHexagonos }) {
  if (!otros || otros.celdas <= 0) return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-marca-grisClaro bg-marca-grisClaro/20 px-4 py-3 text-sm text-marca-gris"
      role="note"
    >
      <div>
        <p className="font-bold text-marca-azul">
          {formatearNumero(otros.celdas)}{" "}
          {otros.celdas === 1
            ? "celda con pocos inmuebles agrupada"
            : "celdas con pocos inmuebles agrupadas"}{" "}
          (Ley 1581)
        </p>
        <p className="text-xs text-marca-gris">
          Agrupación de celdas con menos de 5 inmuebles: {formatearNumero(otros.inmuebles)}{" "}
          inmuebles, {formatearNumero(otros.personas_expuestas)} personas expuestas,{" "}
          {formatearNumero(otros.eventos_historicos)} eventos históricos.
        </p>
      </div>
      <BadgeNivel
        nivel={otros.nivel_predominante}
        puntaje={otros.puntaje_promedio}
        tamano="sm"
      />
    </div>
  );
}
