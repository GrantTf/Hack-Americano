"use client";

import { useState } from "react";
import type { AlertaPropuesta } from "@territorio/shared";
import { descartarAlertaPropuestaAction, enviarAlertaPropuestaAction } from "@/app/actions";

function hora(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Alertas que el sistema propone (lluvia sobre el umbral). Solo salen a los celulares si la persona las envía. */
export function AlertasPorAprobar({ iniciales }: { iniciales: AlertaPropuesta[] }) {
  const [propuestas, setPropuestas] = useState(iniciales);
  const [textos, setTextos] = useState<Record<number, { titulo: string; mensaje: string }>>(
    Object.fromEntries(iniciales.map((p) => [p.id_propuesta, { titulo: p.titulo, mensaje: p.mensaje }])),
  );
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function decidir(p: AlertaPropuesta, enviar: boolean) {
    setOcupado(p.id_propuesta);
    setAviso(null);
    try {
      if (enviar) {
        await enviarAlertaPropuestaAction(p.id_propuesta, textos[p.id_propuesta]);
        setAviso(`Alerta enviada a ${p.id_zona}.`);
      } else {
        await descartarAlertaPropuestaAction(p.id_propuesta);
        setAviso(`Alerta de ${p.id_zona} descartada. No se envió nada.`);
      }
      setPropuestas((prev) => prev.filter((x) => x.id_propuesta !== p.id_propuesta));
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "No se pudo completar la acción.");
    } finally {
      setOcupado(null);
    }
  }

  return (
    <section className="mb-6 rounded-xl border-2 border-marca-amarillo bg-marca-blanco p-5">
      <h2 className="text-lg font-extrabold text-marca-azul">Alertas por aprobar</h2>
      <p className="mt-1 text-sm text-marca-gris">
        Cuando la lluvia pasa el umbral de una zona, el sistema prepara la alerta. No llega a ningún celular hasta que tú
        la envíes. Puedes corregir el texto antes.
      </p>
      {aviso && <p className="mt-3 text-sm font-bold text-marca-azul">{aviso}</p>}
      {propuestas.length === 0 ? (
        <p className="mt-3 text-sm text-marca-gris">No hay alertas esperando tu decisión.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {propuestas.map((p) => (
            <article key={p.id_propuesta} className="rounded-lg border border-marca-grisClaro p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <strong className="text-marca-azul">
                  {p.id_zona} · {p.nombre_zona}
                </strong>
                <span className="text-marca-gris">
                  {p.lluvia_mm != null && p.umbral_mm_h != null
                    ? `${p.lluvia_mm} mm/h (umbral ${p.umbral_mm_h}) · `
                    : ""}
                  {hora(p.creado_en)}
                </span>
              </div>
              <input
                value={textos[p.id_propuesta]?.titulo ?? p.titulo}
                onChange={(e) => setTextos((t) => ({ ...t, [p.id_propuesta]: { ...t[p.id_propuesta], titulo: e.target.value } }))}
                className="mt-2 w-full rounded-sm border border-marca-grisClaro px-2 py-1 text-sm font-bold text-marca-azul"
              />
              <textarea
                rows={2}
                value={textos[p.id_propuesta]?.mensaje ?? p.mensaje}
                onChange={(e) => setTextos((t) => ({ ...t, [p.id_propuesta]: { ...t[p.id_propuesta], mensaje: e.target.value } }))}
                className="mt-2 w-full rounded-sm border border-marca-grisClaro px-2 py-1 text-sm"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={ocupado === p.id_propuesta}
                  onClick={() => void decidir(p, true)}
                  className="rounded-md bg-marca-azul px-3 py-1.5 text-xs font-bold text-marca-blanco disabled:opacity-60"
                >
                  {ocupado === p.id_propuesta ? "Procesando..." : "Enviar a los celulares de la zona"}
                </button>
                <button
                  type="button"
                  disabled={ocupado === p.id_propuesta}
                  onClick={() => void decidir(p, false)}
                  className="rounded-md border border-marca-grisClaro px-3 py-1.5 text-xs font-bold text-marca-azul disabled:opacity-60"
                >
                  No enviar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
