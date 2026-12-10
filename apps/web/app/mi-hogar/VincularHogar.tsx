"use client";

import { useState } from "react";
import type { SolicitudHogar } from "@territorio/shared";
import { pedirVinculoHogarAction } from "@/app/actions";

/** Cuando la cuenta aún no tiene casa vinculada: la persona escribe su dirección y la alcaldía la confirma. */
export function VincularHogar({ solicitud }: { solicitud: SolicitudHogar | null }) {
  const [actual, setActual] = useState(solicitud);
  const [direccion, setDireccion] = useState("");
  const [barrio, setBarrio] = useState("");
  const [predial, setPredial] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (direccion.trim().length < 5) {
      setError("Escribe la dirección completa de tu casa.");
      return;
    }
    setEnviando(true);
    try {
      setActual(
        await pedirVinculoHogarAction({
          direccion: direccion.trim(),
          barrio: barrio.trim() || undefined,
          codigo_predial: predial.trim() || undefined,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (actual?.estado === "pendiente") {
    return (
      <section className="rounded-lg border border-marca-azul/30 bg-marca-grisClaro/20 p-5">
        <h2 className="text-lg font-extrabold text-marca-azul">Estamos revisando tu dirección</h2>
        <p className="mt-1 text-base text-marca-gris">
          Recibimos <strong className="text-marca-azul">{actual.direccion}</strong>
          {actual.barrio ? `, ${actual.barrio}` : ""}. Cuando la alcaldía la confirme, aquí verás el
          nivel de riesgo de tu casa y qué hacer.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-extrabold text-marca-azul">Agrega tu casa</h2>
        <p className="mt-1 text-base text-marca-gris">
          Escribe tu dirección. La alcaldía la confirma y luego verás aquí el nivel de riesgo de tu
          casa y qué hacer.
        </p>
        {actual?.estado === "rechazada" && (
          <p className="mt-2 text-sm font-bold text-riesgo-critico">
            No pudimos confirmar la dirección anterior
            {actual.nota ? `: ${actual.nota}` : ""}. Revísala y envíala otra vez.
          </p>
        )}
      </div>
      <form onSubmit={enviar} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="space-y-1 sm:col-span-2">
          <span className="text-sm font-bold text-marca-azul">Dirección</span>
          <input
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            placeholder="Ej. Calle 45 # 12-30"
            className="w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-bold text-marca-azul">Barrio</span>
          <input
            value={barrio}
            onChange={(e) => setBarrio(e.target.value)}
            className="w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-bold text-marca-azul">Código predial (opcional)</span>
          <input
            value={predial}
            onChange={(e) => setPredial(e.target.value)}
            placeholder="Está en el recibo del predial"
            className="w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none"
          />
        </label>
        {error && <p className="text-sm font-bold text-riesgo-critico sm:col-span-2">{error}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="min-h-[44px] rounded-md bg-marca-azul px-5 py-2.5 text-base font-bold text-marca-blanco hover:opacity-95 disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
        >
          {enviando ? "Enviando..." : "Enviar dirección"}
        </button>
      </form>
    </section>
  );
}
