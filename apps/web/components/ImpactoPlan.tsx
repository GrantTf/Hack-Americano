"use client";

import { useState } from "react";
import type { ImpactoPlan as Impacto } from "@territorio/shared";
import { ETIQUETA_AMENAZA, formatearCop, formatearNumero } from "@/lib/formatos";

const URL_CSV = `${(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api").replace(/\/$/, "")}/publico/impacto.csv`;

function Cifra({
  etiqueta,
  antes,
  despues,
  nota,
}: {
  etiqueta: string;
  antes: string;
  despues: string;
  nota: string;
}) {
  return (
    <div className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
      <span className="text-sm font-bold uppercase tracking-wide text-marca-azul">{etiqueta}</span>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-marca-azul">
        <span className="text-xl font-bold text-marca-gris line-through decoration-2">{antes}</span>
        <span aria-hidden="true" className="text-xl font-bold">→</span>
        <span className="sr-only">pasa a</span>
        <span className="text-4xl font-extrabold">{despues}</span>
      </p>
      <p className="mt-1 text-sm text-marca-gris">{nota}</p>
    </div>
  );
}

/**
 * Sección pública "Impacto del plan": antes / después, solo agregados (Ley 1581).
 * Un selector cambia las 4 cifras entre el total y cada zona; el detalle completo va en el CSV.
 */
export function ImpactoPlan({ impacto }: { impacto: Impacto }) {
  const [zonaSel, setZonaSel] = useState("todas");
  const zona = impacto.por_zona.find((z) => z.id_zona === zonaSel);
  const d = zona ?? impacto.total;
  const costoPorPersona = zona
    ? zona.personas_bajan_nivel > 0
      ? zona.costo_cop / zona.personas_bajan_nivel
      : null
    : impacto.total.costo_por_persona_protegida_cop;
  const pct = (a: number, b: number) => (a > 0 ? Math.round(((a - b) / a) * 100) : 0);

  return (
    <section aria-labelledby="titulo-impacto" className="space-y-5">
      <div className="max-w-3xl">
        <h2 id="titulo-impacto" className="text-2xl font-extrabold text-marca-azul">
          Impacto esperado del plan de prevención
        </h2>
        <div className="mt-1 h-1 w-16 rounded-sm bg-marca-amarillo" aria-hidden="true" />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[260px] flex-1 sm:max-w-md">
          <span className="text-sm font-bold text-marca-azul">Ver impacto en</span>
          <select
            value={zonaSel}
            onChange={(e) => setZonaSel(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-md border border-marca-grisClaro bg-marca-blanco px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul"
          >
            <option value="todas">Todas las zonas ({formatearNumero(impacto.por_zona.length)})</option>
            {impacto.por_zona.map((z) => (
              <option key={z.id_zona} value={z.id_zona}>
                {z.id_zona} · {z.nombre_zona} ({ETIQUETA_AMENAZA[z.tipo_amenaza] ?? z.tipo_amenaza})
              </option>
            ))}
          </select>
        </label>
        <a
          href={URL_CSV}
          download="impacto-plan-geovigia.csv"
          className="inline-flex min-h-[44px] items-center rounded-md border-2 border-marca-azul px-4 py-2 text-base font-bold text-marca-azul hover:bg-marca-azul hover:text-marca-blanco"
        >
          Descargar CSV
        </a>
      </div>

      <p className="max-w-3xl text-base text-marca-gris" aria-live="polite">
        {zona ? (
          <>
            En <strong className="text-marca-azul">{zona.nombre_zona}</strong>, con{" "}
            {formatearNumero(zona.inmuebles)} inmuebles y {formatearNumero(zona.personas)} personas, el plan
            dejaría a{" "}
          </>
        ) : (
          <>Si se ejecutan las acciones del plan en las {formatearNumero(impacto.por_zona.length)} zonas, </>
        )}
        <strong className="text-marca-azul">{formatearNumero(d.personas_bajan_nivel)} personas</strong> en{" "}
        {formatearNumero(d.inmuebles_bajan_nivel)} inmuebles en un nivel de riesgo menor o reubicadas, con una
        inversión estimada de <strong className="text-marca-azul">{formatearCop(d.costo_cop)}</strong>.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cifra
          etiqueta="Inmuebles en riesgo crítico"
          antes={formatearNumero(d.criticos_antes)}
          despues={formatearNumero(d.criticos_despues)}
          nota={`${formatearNumero(d.reubicados)} reubicados · ${pct(d.criticos_antes, d.criticos_despues)} % menos`}
        />
        <Cifra
          etiqueta="Inmuebles en riesgo alto"
          antes={formatearNumero(d.altos_antes)}
          despues={formatearNumero(d.altos_despues)}
          nota={`${pct(d.altos_antes, d.altos_despues)} % menos con obras, visitas y alertas`}
        />
        <Cifra
          etiqueta="Personas en crítico o alto"
          antes={formatearNumero(d.personas_critico_alto_antes)}
          despues={formatearNumero(d.personas_critico_alto_despues)}
          nota={`${formatearNumero(d.personas_reubicadas)} personas en hogares reubicados`}
        />
        <Cifra
          etiqueta="Puntaje promedio"
          antes={d.puntaje_antes.toFixed(1)}
          despues={d.puntaje_despues.toFixed(1)}
          nota={
            costoPorPersona
              ? `${formatearCop(costoPorPersona)} por persona que baja de nivel`
              : "Promedio de los inmuebles que siguen en sitio"
          }
        />
      </div>

      <p className="text-sm text-marca-gris">
        <strong className="text-marca-azul">Cómo se calcula:</strong> {impacto.metodo}
      </p>
    </section>
  );
}
