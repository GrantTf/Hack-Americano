"use client";

import { useState } from "react";
import type { CandidatoHogar, SolicitudHogar } from "@territorio/shared";
import { candidatosHogarAction, resolverSolicitudHogarAction } from "@/app/actions";
import { formatearFechaHora } from "@/lib/formatos";

/** Personas que escribieron su dirección para ver "Mi hogar". El admin elige la casa que corresponde. */
export function SolicitudesHogar({ iniciales }: { iniciales: SolicitudHogar[] }) {
  const [lista, setLista] = useState(iniciales);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [candidatos, setCandidatos] = useState<CandidatoHogar[]>([]);
  const [idManual, setIdManual] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function abrir(s: SolicitudHogar) {
    setMensaje(null);
    setIdManual("");
    setAbierta(s.id_solicitud);
    setCandidatos([]);
    try {
      setCandidatos(await candidatosHogarAction(s.id_solicitud));
    } catch {
      setCandidatos([]);
    }
  }

  async function resolver(s: SolicitudHogar, accion: "aprobar" | "rechazar", idHogar?: string) {
    setOcupado(true);
    setMensaje(null);
    try {
      await resolverSolicitudHogarAction(s.id_solicitud, {
        accion,
        id_hogar: idHogar,
        nota: accion === "rechazar" ? "No encontramos esa dirección en el censo" : undefined,
      });
      setLista((l) => l.filter((x) => x.id_solicitud !== s.id_solicitud));
      setAbierta(null);
      setMensaje(
        accion === "aprobar"
          ? `${s.nombre ?? s.email} ya puede ver su casa en "Mi hogar".`
          : "Solicitud rechazada."
      );
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
      <div>
        <h2 className="text-xl font-extrabold text-marca-azul">Direcciones por confirmar</h2>
        <p className="text-sm text-marca-gris">
          Ciudadanos que escribieron la dirección de su casa. Elige el hogar que corresponde para que
          lo vean en &quot;Mi hogar&quot;.
        </p>
      </div>
      {mensaje && <p className="text-sm font-bold text-marca-azul">{mensaje}</p>}
      {lista.length === 0 ? (
        <p className="rounded-md border border-marca-grisClaro p-4 text-sm text-marca-gris">
          No hay direcciones pendientes.
        </p>
      ) : (
        <ul className="divide-y divide-marca-grisClaro rounded-md border border-marca-grisClaro">
          {lista.map((s) => (
            <li key={s.id_solicitud} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-marca-azul">
                    {s.nombre ?? s.email} <span className="font-normal text-marca-gris">· {s.email}</span>
                  </p>
                  <p className="text-sm text-marca-gris">
                    {s.direccion}
                    {s.barrio ? `, ${s.barrio}` : ""}
                    {s.codigo_predial ? ` · Predial ${s.codigo_predial}` : ""} ·{" "}
                    {formatearFechaHora(s.creado_en)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => abrir(s)}
                    className="min-h-[40px] rounded-md bg-marca-azul px-4 text-sm font-bold text-marca-blanco"
                  >
                    Revisar
                  </button>
                  <button
                    onClick={() => resolver(s, "rechazar")}
                    disabled={ocupado}
                    className="min-h-[40px] rounded-md border-2 border-riesgo-critico px-4 text-sm font-bold text-riesgo-critico disabled:opacity-60"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
              {abierta === s.id_solicitud && (
                <div className="space-y-2 rounded-md bg-marca-grisClaro/20 p-3">
                  <p className="text-sm font-bold text-marca-azul">Hogares parecidos en el censo</p>
                  {candidatos.length === 0 ? (
                    <p className="text-sm text-marca-gris">No encontramos coincidencias. Escribe el código del hogar.</p>
                  ) : (
                    <ul className="space-y-1">
                      {candidatos.map((c) => (
                        <li key={c.id_hogar} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="text-marca-azul">
                            <strong>{c.id_hogar}</strong> · {c.direccion_aprox ?? "Sin dirección"} · {c.barrio}
                            {c.id_zona ? ` · ${c.id_zona}` : ""}
                            {c.codigo_predial ? ` · Predial ${c.codigo_predial}` : ""}
                          </span>
                          <button
                            onClick={() => resolver(s, "aprobar", c.id_hogar)}
                            disabled={ocupado}
                            className="min-h-[36px] rounded-md bg-marca-amarillo px-3 text-sm font-bold text-marca-azul disabled:opacity-60"
                          >
                            Es esta
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <input
                      value={idManual}
                      onChange={(e) => setIdManual(e.target.value)}
                      placeholder="Código del hogar, ej. HOG-00123"
                      className="rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
                    />
                    <button
                      onClick={() => idManual.trim() && resolver(s, "aprobar", idManual.trim())}
                      disabled={ocupado || !idManual.trim()}
                      className="min-h-[36px] rounded-md bg-marca-azul px-3 text-sm font-bold text-marca-blanco disabled:opacity-60"
                    >
                      Vincular
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
