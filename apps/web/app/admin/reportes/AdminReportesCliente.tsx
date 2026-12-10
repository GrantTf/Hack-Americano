"use client";

import { useState } from "react";
import type { Nivel, TipoAmenaza } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";

export type EstadoReporte = "pendiente" | "en_revision" | "verificado" | "descartado";

export interface ReporteCiudadanoItem {
  id_reporte: number;
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m: number | null;
  id_zona: string | null;
  nombre_zona: string | null;
  celda_h3: string | null;
  foto_data_url: string | null;
  foto_capturada_en: string | null;
  reportado_por: string;
  estado: EstadoReporte;
  severidad_ia: Nivel | null;
  analisis_ia: string | null;
  creado_en: string;
}

export interface ResumenReportes {
  total: number;
  pendientes: number;
  en_revision: number;
  verificados: number;
  criticos_altos: number;
}

const ETIQUETA_TIPO: Record<TipoAmenaza, string> = {
  inundacion: "Inundación",
  deslizamiento: "Deslizamiento",
  incendio_forestal: "Incendio forestal",
};

const ETIQUETA_ESTADO: Record<EstadoReporte, string> = {
  pendiente: "Pendiente",
  en_revision: "En revisión",
  verificado: "Verificado",
  descartado: "Descartado",
};

function formatearFecha(iso: string) {
  try {
    return new Date(iso).toLocaleString("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AdminReportesCliente({
  reportesIniciales,
  resumenInicial,
}: {
  reportesIniciales: ReporteCiudadanoItem[];
  resumenInicial: ResumenReportes;
}) {
  const [reportes, setReportes] = useState<ReporteCiudadanoItem[]>(reportesIniciales);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [analizandoTodos, setAnalizandoTodos] = useState(false);
  const [analizandoId, setAnalizandoId] = useState<number | null>(null);
  const [actualizandoId, setActualizandoId] = useState<number | null>(null);
  const [informeQvac, setInformeQvac] = useState<{
    resumen: string;
    modelo: string;
    total_analizados: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resumen: ResumenReportes = {
    total: reportes.length || resumenInicial.total,
    pendientes: reportes.filter((r) => r.estado === "pendiente").length,
    en_revision: reportes.filter((r) => r.estado === "en_revision").length,
    verificados: reportes.filter((r) => r.estado === "verificado").length,
    criticos_altos: reportes.filter(
      (r) => r.severidad_ia === "critico" || r.severidad_ia === "alto",
    ).length,
  };

  const reportesFiltrados = reportes.filter((r) => {
    if (filtroEstado !== "todos" && r.estado !== filtroEstado) return false;
    if (filtroTipo !== "todos" && r.tipo_evento !== filtroTipo) return false;
    return true;
  });

  async function cambiarEstado(id: number, nuevoEstado: EstadoReporte) {
    setError(null);
    setActualizandoId(id);
    try {
      const res = await fetch(`/api/reportes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar el estado.");
      setReportes((prev) => prev.map((r) => (r.id_reporte === id ? (data as ReporteCiudadanoItem) : r)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActualizandoId(null);
    }
  }

  async function reanalizarUno(id: number) {
    setError(null);
    setAnalizandoId(id);
    try {
      const res = await fetch(`/api/reportes/${id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo analizar con QVAC.");
      setReportes((prev) => prev.map((r) => (r.id_reporte === id ? (data as ReporteCiudadanoItem) : r)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAnalizandoId(null);
    }
  }

  async function ejecutarAnalisisGlobal() {
    setError(null);
    setAnalizandoTodos(true);
    try {
      const res = await fetch("/api/reportes/analizar-resumen", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error consultando QVAC.");
      setInformeQvac(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAnalizandoTodos(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-marca-grisClaro bg-marca-blanco p-4">
          <div className="text-3xl font-extrabold text-marca-azul">{resumen.total}</div>
          <div className="text-sm text-marca-gris">Reportes recibidos</div>
        </div>
        <div className="rounded-xl border border-marca-grisClaro bg-marca-blanco p-4">
          <div className="text-3xl font-extrabold text-marca-azul">{resumen.pendientes}</div>
          <div className="text-sm text-marca-gris">Pendientes de revisión</div>
        </div>
        <div className="rounded-xl border border-marca-grisClaro bg-marca-blanco p-4">
          <div className="text-3xl font-extrabold text-marca-azul">{resumen.verificados}</div>
          <div className="text-sm text-marca-gris">Verificados</div>
        </div>
        <div className="rounded-xl border border-marca-grisClaro bg-marca-blanco p-4">
          <div className="text-3xl font-extrabold text-riesgo-critico">{resumen.criticos_altos}</div>
          <div className="text-sm text-marca-gris">Críticos / altos según QVAC</div>
        </div>
      </section>

      <section className="rounded-xl border border-marca-azul bg-marca-azul p-5 text-marca-blanco">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold">Análisis ejecutivo con IA local QVAC</h2>
            <p className="mt-1 text-sm text-marca-blanco/90">
              Cruza coordenadas GPS, zonas de amenaza y celdas H3 de todos los reportes ciudadanos
              usando inferencia 100 % en QVAC (sin APIs externas en la nube). QVAC sugiere la
              gravedad y qué revisar; verificar o descartar cada reporte lo decides tú.
            </p>
          </div>
          <button
            type="button"
            onClick={ejecutarAnalisisGlobal}
            disabled={analizandoTodos || reportes.length === 0}
            className="inline-flex min-h-[44px] items-center rounded-md bg-marca-amarillo px-4 py-2 text-sm font-bold text-marca-azul hover:opacity-95 disabled:opacity-60"
          >
            {analizandoTodos ? "Analizando con QVAC..." : "Analizar todos con QVAC"}
          </button>
        </div>

        {informeQvac ? (
          <div className="mt-4 rounded-lg bg-marca-blanco p-4 text-marca-azul">
            <div className="text-xs font-bold uppercase tracking-wider text-marca-gris">
              Modelo: {informeQvac.modelo} · {informeQvac.total_analizados} reportes evaluados
            </div>
            <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-marca-gris">
              {informeQvac.resumen}
            </div>
          </div>
        ) : null}
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-xl border border-marca-grisClaro bg-marca-blanco p-4">
        <label className="text-xs font-bold uppercase text-marca-azul">
          Estado:
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="ml-2 rounded-md border border-marca-grisClaro px-2.5 py-1.5 text-sm font-semibold text-marca-azul"
          >
            <option value="todos">Todos</option>
            <option value="pendiente">Pendiente</option>
            <option value="en_revision">En revisión</option>
            <option value="verificado">Verificado</option>
            <option value="descartado">Descartado</option>
          </select>
        </label>

        <label className="text-xs font-bold uppercase text-marca-azul">
          Tipo:
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="ml-2 rounded-md border border-marca-grisClaro px-2.5 py-1.5 text-sm font-semibold text-marca-azul"
          >
            <option value="todos">Todos</option>
            <option value="inundacion">Inundación</option>
            <option value="deslizamiento">Deslizamiento</option>
            <option value="incendio_forestal">Incendio forestal</option>
          </select>
        </label>
      </section>

      {error ? (
        <div className="rounded-lg border border-riesgo-critico bg-riesgo-critico/10 p-3 text-sm font-semibold text-riesgo-critico">
          {error}
        </div>
      ) : null}

      {reportesFiltrados.length === 0 ? (
        <div className="rounded-xl border border-marca-grisClaro bg-marca-blanco p-8 text-center text-sm text-marca-gris">
          No hay reportes ciudadanos que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="space-y-4">
          {reportesFiltrados.map((r) => (
            <article
              key={r.id_reporte}
              className="grid gap-4 rounded-xl border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm md:grid-cols-[200px_1fr]"
            >
              <div>
                {r.foto_data_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={r.foto_data_url}
                    alt={`Foto reporte #${r.id_reporte}`}
                    className="h-44 w-full rounded-lg border border-marca-grisClaro object-cover"
                  />
                ) : (
                  <div className="flex h-44 w-full items-center justify-center rounded-lg border border-dashed border-marca-grisClaro bg-marca-grisClaro/20 text-xs text-marca-gris">
                    Sin foto adjunta
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-marca-azul px-2 py-0.5 text-xs font-bold text-marca-blanco">
                      #{r.id_reporte} · {ETIQUETA_TIPO[r.tipo_evento]}
                    </span>
                    {r.severidad_ia ? <BadgeNivel nivel={r.severidad_ia} /> : null}
                    <span className="rounded border border-marca-grisClaro px-2 py-0.5 text-xs font-bold text-marca-azul">
                      {ETIQUETA_ESTADO[r.estado]}
                    </span>
                  </div>
                  <span className="text-xs text-marca-gris">{formatearFecha(r.creado_en)}</span>
                </div>

                <p className="text-sm font-semibold text-marca-azul">{r.descripcion}</p>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-marca-gris">
                  <span>
                    <strong>GPS foto:</strong> {r.lat.toFixed(5)}, {r.lon.toFixed(5)}
                    {r.precision_gps_m !== null ? ` (±${Math.round(r.precision_gps_m)} m)` : ""}
                  </span>
                  <span>
                    <strong>Zona:</strong>{" "}
                    {r.id_zona ? `${r.id_zona} (${r.nombre_zona ?? ""})` : "Sin zona asignada"}
                  </span>
                  {r.celda_h3 ? (
                    <span>
                      <strong>H3:</strong> {r.celda_h3}
                    </span>
                  ) : null}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=17/${r.lat}/${r.lon}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-marca-azul underline"
                  >
                    Ver punto en mapa ↗
                  </a>
                </div>

                {r.analisis_ia ? (
                  <div className="rounded-lg border border-marca-grisClaro bg-marca-grisClaro/20 p-3 text-xs leading-relaxed text-marca-gris">
                    <strong className="text-marca-azul">Sugerencia de QVAC (tú decides):</strong> {r.analisis_ia}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(["pendiente", "en_revision", "verificado", "descartado"] as EstadoReporte[]).map(
                    (est) => (
                      <button
                        key={est}
                        type="button"
                        disabled={actualizandoId === r.id_reporte || r.estado === est}
                        onClick={() => cambiarEstado(r.id_reporte, est)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${
                          r.estado === est
                            ? "border-marca-azul bg-marca-azul text-marca-blanco"
                            : "border-marca-grisClaro bg-marca-blanco text-marca-azul hover:border-marca-azul"
                        }`}
                      >
                        {ETIQUETA_ESTADO[est]}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={analizandoId === r.id_reporte}
                    onClick={() => reanalizarUno(r.id_reporte)}
                    className="ml-auto rounded-md bg-marca-amarillo px-3 py-1 text-xs font-bold text-marca-azul hover:opacity-95 disabled:opacity-60"
                  >
                    {analizandoId === r.id_reporte ? "Analizando..." : "Re-analizar con QVAC"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
