import type { ImpactoPlan as Impacto } from "@territorio/shared";
import { ETIQUETA_AMENAZA, formatearCop, formatearNumero } from "@/lib/formatos";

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

/** Sección pública "Impacto del plan": antes / después por zona, solo agregados (Ley 1581). */
export function ImpactoPlan({ impacto }: { impacto: Impacto }) {
  const t = impacto.total;
  const pct = (a: number, b: number) => (a > 0 ? Math.round(((a - b) / a) * 100) : 0);

  return (
    <section aria-labelledby="titulo-impacto" className="space-y-5">
      <div className="max-w-3xl">
        <h2 id="titulo-impacto" className="text-2xl font-extrabold text-marca-azul">
          Impacto esperado del plan de prevención
        </h2>
        <div className="mt-1 h-1 w-16 rounded-sm bg-marca-amarillo" aria-hidden="true" />
        <p className="mt-3 text-base text-marca-gris">
          Si se ejecutan las acciones del plan en las {formatearNumero(impacto.por_zona.length)} zonas,{" "}
          <strong className="text-marca-azul">
            {formatearNumero(t.personas_bajan_nivel)} personas
          </strong>{" "}
          en {formatearNumero(t.inmuebles_bajan_nivel)} inmuebles quedarían en un nivel de riesgo menor o
          reubicadas, con una inversión estimada de{" "}
          <strong className="text-marca-azul">{formatearCop(t.costo_cop)}</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cifra
          etiqueta="Inmuebles en riesgo crítico"
          antes={formatearNumero(t.criticos_antes)}
          despues={formatearNumero(t.criticos_despues)}
          nota={`${formatearNumero(t.reubicados)} reubicados · ${pct(t.criticos_antes, t.criticos_despues)} % menos`}
        />
        <Cifra
          etiqueta="Inmuebles en riesgo alto"
          antes={formatearNumero(t.altos_antes)}
          despues={formatearNumero(t.altos_despues)}
          nota={`${pct(t.altos_antes, t.altos_despues)} % menos con obras, visitas y alertas`}
        />
        <Cifra
          etiqueta="Personas en crítico o alto"
          antes={formatearNumero(t.personas_critico_alto_antes)}
          despues={formatearNumero(t.personas_critico_alto_despues)}
          nota={`${formatearNumero(t.personas_reubicadas)} personas en hogares reubicados`}
        />
        <Cifra
          etiqueta="Puntaje promedio"
          antes={t.puntaje_antes.toFixed(1)}
          despues={t.puntaje_despues.toFixed(1)}
          nota={
            t.costo_por_persona_protegida_cop
              ? `${formatearCop(t.costo_por_persona_protegida_cop)} por persona que baja de nivel`
              : "Promedio de los inmuebles que siguen en sitio"
          }
        />
      </div>

      <div className="overflow-x-auto rounded-md border border-marca-grisClaro">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Impacto estimado del plan por zona de amenaza</caption>
          <thead className="bg-marca-azul text-marca-blanco">
            <tr>
              <th scope="col" className="px-3 py-2.5 font-bold">Zona</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Puntaje</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Críticos</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Altos</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Reubicados</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Personas que bajan de nivel</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Costo estimado</th>
            </tr>
          </thead>
          <tbody>
            {impacto.por_zona.map((z) => (
              <tr key={z.id_zona} className="border-t border-marca-grisClaro odd:bg-marca-grisClaro/15">
                <th scope="row" className="px-3 py-2 font-normal">
                  <span className="font-bold text-marca-azul">{z.id_zona}</span>{" "}
                  <span className="text-marca-gris">· {z.nombre_zona}</span>
                  <span className="block text-xs text-marca-gris">
                    {ETIQUETA_AMENAZA[z.tipo_amenaza] ?? z.tipo_amenaza}
                  </span>
                </th>
                <td className="whitespace-nowrap px-3 py-2 text-right text-marca-azul">
                  {z.puntaje_antes.toFixed(1)} → <strong>{z.puntaje_despues.toFixed(1)}</strong>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-marca-azul">
                  {z.criticos_antes} → <strong>{z.criticos_despues}</strong>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-marca-azul">
                  {z.altos_antes} → <strong>{z.altos_despues}</strong>
                </td>
                <td className="px-3 py-2 text-right text-marca-azul">{formatearNumero(z.reubicados)}</td>
                <td className="px-3 py-2 text-right font-bold text-marca-azul">
                  {formatearNumero(z.personas_bajan_nivel)}
                  <span className="font-normal text-marca-gris"> de {formatearNumero(z.personas)}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-marca-azul">
                  {formatearCop(z.costo_cop)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-marca-gris">
        <strong className="text-marca-azul">Cómo se calcula:</strong> {impacto.metodo}
      </p>
    </section>
  );
}
