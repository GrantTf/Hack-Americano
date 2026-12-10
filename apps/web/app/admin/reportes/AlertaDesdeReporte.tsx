"use client";

import { useState } from "react";
import type { ReporteCiudadano } from "@territorio/shared";
import { notificarZonaAction } from "@/app/actions";

const TIPO: Record<ReporteCiudadano["tipo_evento"], string> = {
  inundacion: "inundación",
  deslizamiento: "deslizamiento",
  incendio_forestal: "incendio forestal",
};

/** Envía un push a la zona del reporte (o a la que elija el funcionario). La IA no lo envía: lo decide la persona. */
export function AlertaDesdeReporte({
  reporte,
  zonas,
}: {
  reporte: ReporteCiudadano;
  zonas: { id_zona: string; nombre_zona: string }[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [idZona, setIdZona] = useState(reporte.id_zona ?? "");
  const [titulo, setTitulo] = useState(`Alerta de ${TIPO[reporte.tipo_evento]} en tu zona`);
  const [mensaje, setMensaje] = useState(
    "Se reportó una emergencia cerca. Aléjate de la zona afectada y sigue las indicaciones de Gestión del Riesgo.",
  );
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!idZona) return;
    setEnviando(true);
    setResultado(null);
    try {
      await notificarZonaAction({ id_zona: idZona, titulo, mensaje });
      setResultado(`Alerta enviada a ${idZona}.`);
      setAbierto(false);
    } catch (err) {
      setResultado(err instanceof Error ? err.message : "No se pudo enviar la alerta.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="rounded-md border border-marca-azul px-3 py-1 text-xs font-bold text-marca-azul hover:bg-marca-azul/5"
        >
          {abierto ? "Cancelar alerta" : "Enviar alerta push"}
        </button>
        {resultado && <span className="text-xs font-bold text-marca-azul">{resultado}</span>}
      </div>

      {abierto && (
        <form onSubmit={enviar} className="mt-2 space-y-2 rounded-md border border-marca-grisClaro p-3">
          <label className="block text-xs font-bold text-marca-azul">
            Zona que recibe la alerta
            <select
              required
              value={idZona}
              onChange={(e) => setIdZona(e.target.value)}
              className="mt-1 w-full rounded-sm border border-marca-grisClaro px-2 py-1 text-sm"
            >
              <option value="">Elige una zona</option>
              {zonas.map((z) => (
                <option key={z.id_zona} value={z.id_zona}>
                  {z.id_zona} · {z.nombre_zona}
                </option>
              ))}
            </select>
          </label>
          <input
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="w-full rounded-sm border border-marca-grisClaro px-2 py-1 text-sm"
          />
          <textarea
            required
            rows={2}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            className="w-full rounded-sm border border-marca-grisClaro px-2 py-1 text-sm"
          />
          <button
            type="submit"
            disabled={enviando || !idZona}
            className="rounded-md bg-marca-azul px-3 py-1.5 text-xs font-bold text-marca-blanco disabled:opacity-60"
          >
            {enviando ? "Enviando..." : "Enviar a los celulares de la zona"}
          </button>
        </form>
      )}
    </div>
  );
}
