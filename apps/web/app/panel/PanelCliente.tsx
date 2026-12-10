"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import {
  ETIQUETA_NIVEL,
  type FeatureCollection,
  type HexagonosFeatureCollection,
  type InmuebleResumen,
  type Nivel,
  type TipoAmenaza,
  type Zona,
} from "@territorio/shared";
import { MapaPanel } from "@/components/MapaPanel";
import { BadgeNivel } from "@/components/BadgeNivel";
import { ETIQUETA_AMENAZA, formatearNumero } from "@/lib/formatos";

interface PanelClienteProps {
  zonas: Zona[];
  inmuebles: InmuebleResumen[];
  totalInmuebles: number;
  pagina: number;
  porPagina: number;
  mapaZonas: FeatureCollection;
  mapaInmuebles: FeatureCollection;
  mapaHexagonos: HexagonosFeatureCollection;
  filtrosIniciales: {
    zona: string;
    barrio: string;
    tipo_amenaza: string;
    niveles: Nivel[];
    construccion_nueva: boolean;
  };
}

const TODOS_NIVELES: Nivel[] = ["critico", "alto", "medio", "bajo"];

export function PanelCliente({
  zonas,
  inmuebles,
  totalInmuebles,
  pagina,
  porPagina,
  mapaZonas,
  mapaInmuebles,
  mapaHexagonos,
  filtrosIniciales,
}: PanelClienteProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function actualizarQuery(cambios: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    if (!("pagina" in cambios)) {
      params.delete("pagina");
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/panel?${qs}` : "/panel");
    });
  }

  function toggleNivel(nivel: Nivel) {
    const actuales = new Set(filtrosIniciales.niveles);
    if (actuales.has(nivel)) actuales.delete(nivel);
    else actuales.add(nivel);
    const lista = Array.from(actuales);
    actualizarQuery({ nivel: lista.length ? lista.join(",") : null });
  }

  const totalPaginas = Math.max(1, Math.ceil(totalInmuebles / porPagina));

  return (
    <div className="space-y-6">
      <section
        aria-label="Filtros del panel"
        className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-4 shadow-sm"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-marca-azul">
            <span>Filtros sincronizados (mapa y lista)</span>
            {isPending && (
              <span className="text-xs font-semibold text-marca-gris">Actualizando...</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => router.push("/panel")}
            className="text-sm font-semibold text-marca-azul hover:underline"
          >
            Limpiar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filtro-zona" className="block text-xs font-bold uppercase text-marca-azul">
              Zona
            </label>
            <select
              id="filtro-zona"
              value={filtrosIniciales.zona}
              onChange={(e) => actualizarQuery({ zona: e.target.value || null })}
              className="mt-1 w-full rounded-md border border-marca-grisClaro bg-marca-blanco px-3 py-2 text-sm text-marca-azul focus:border-marca-azul focus:outline-none"
            >
              <option value="">Todas las zonas ({zonas.length})</option>
              {zonas.map((z) => (
                <option key={z.id_zona} value={z.id_zona}>
                  {z.id_zona} · {z.nombre_zona}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filtro-amenaza"
              className="block text-xs font-bold uppercase text-marca-azul"
            >
              Tipo de amenaza
            </label>
            <select
              id="filtro-amenaza"
              value={filtrosIniciales.tipo_amenaza}
              onChange={(e) => actualizarQuery({ tipo_amenaza: e.target.value || null })}
              className="mt-1 w-full rounded-md border border-marca-grisClaro bg-marca-blanco px-3 py-2 text-sm text-marca-azul focus:border-marca-azul focus:outline-none"
            >
              <option value="">Todas las amenazas</option>
              {(["inundacion", "deslizamiento", "incendio_forestal"] as TipoAmenaza[]).map((t) => (
                <option key={t} value={t}>
                  {ETIQUETA_AMENAZA[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filtro-barrio"
              className="block text-xs font-bold uppercase text-marca-azul"
            >
              Barrio
            </label>
            <input
              id="filtro-barrio"
              type="search"
              defaultValue={filtrosIniciales.barrio}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  actualizarQuery({ barrio: (e.currentTarget.value || "").trim() || null });
                }
              }}
              onBlur={(e) => {
                const v = e.currentTarget.value.trim();
                if (v !== filtrosIniciales.barrio) {
                  actualizarQuery({ barrio: v || null });
                }
              }}
              placeholder="Ej. Alto Bonito (Enter)"
              className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul focus:border-marca-azul focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-marca-grisClaro px-3 py-2 text-sm font-semibold text-marca-azul hover:border-marca-azul">
              <input
                type="checkbox"
                checked={filtrosIniciales.construccion_nueva}
                onChange={(e) =>
                  actualizarQuery({ construccion_nueva: e.target.checked ? "true" : null })
                }
                className="h-4 w-4 accent-marca-azul"
              />
              <span>Solo construcciones nuevas (2026)</span>
            </label>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-marca-grisClaro/60 pt-3">
          <span className="text-xs font-bold uppercase text-marca-azul">Niveles:</span>
          {TODOS_NIVELES.map((nivel) => {
            const activo = filtrosIniciales.niveles.includes(nivel);
            return (
              <button
                key={nivel}
                type="button"
                onClick={() => toggleNivel(nivel)}
                className={`rounded-sm border px-3 py-1 text-xs font-bold transition-colors ${
                  activo
                    ? "border-marca-azul bg-marca-azul text-marca-blanco"
                    : "border-marca-grisClaro bg-marca-blanco text-marca-azul hover:border-marca-azul"
                }`}
              >
                {ETIQUETA_NIVEL[nivel]}
              </button>
            );
          })}

          {filtrosIniciales.zona && (
            <Link
              href={`/panel/zonas/${encodeURIComponent(filtrosIniciales.zona)}`}
              className="ml-auto rounded-md bg-marca-amarillo px-3.5 py-1.5 text-sm font-bold text-marca-azul hover:opacity-95"
            >
              Ver plan de la zona {filtrosIniciales.zona} →
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <MapaPanel
            mapaZonas={mapaZonas}
            mapaInmuebles={mapaInmuebles}
            mapaHexagonos={mapaHexagonos}
          />
        </div>

        <section
          aria-label="Lista priorizada de inmuebles"
          className="flex flex-col rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-marca-grisClaro px-4 py-3">
            <div>
              <h2 className="text-lg font-extrabold text-marca-azul">Lista priorizada</h2>
              <p className="text-xs text-marca-gris">
                {formatearNumero(totalInmuebles)} inmuebles ordenados por puntaje descendente
              </p>
            </div>
            <span className="rounded-sm bg-marca-grisClaro/40 px-2.5 py-1 text-xs font-bold text-marca-azul">
              Pág. {pagina} / {totalPaginas}
            </span>
          </div>

          <div className="max-h-[500px] flex-1 divide-y divide-marca-grisClaro/70 overflow-y-auto">
            {inmuebles.length === 0 ? (
              <div className="p-8 text-center text-sm text-marca-gris">
                Ningún inmueble coincide con los filtros seleccionados.
              </div>
            ) : (
              inmuebles.map((item) => (
                <Link
                  key={item.id_inmueble}
                  href={`/panel/inmuebles/${encodeURIComponent(item.id_inmueble)}`}
                  className="block px-4 py-3 transition-colors hover:bg-marca-grisClaro/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-marca-azul">
                          {item.id_inmueble}
                        </span>
                        {item.alerta_construccion_nueva && (
                          <span className="rounded-sm bg-marca-amarillo px-1.5 py-0.5 text-[11px] font-extrabold text-marca-azul">
                            Nueva 2026
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-marca-gris">
                        {item.barrio} · {item.id_zona}
                      </p>
                    </div>
                    <BadgeNivel nivel={item.nivel} puntaje={item.puntaje} tamano="sm" />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-marca-gris">
                    <span>{ETIQUETA_AMENAZA[item.tipo_amenaza]}</span>
                    <span>{item.num_personas} personas</span>
                  </div>
                </Link>
              ))
            )}
          </div>

          {totalPaginas > 1 && (
            <div className="flex items-center justify-between border-t border-marca-grisClaro px-4 py-2.5 text-sm">
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => actualizarQuery({ pagina: String(pagina - 1) })}
                className="rounded-md border border-marca-grisClaro px-3 py-1 font-semibold text-marca-azul disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={pagina >= totalPaginas}
                onClick={() => actualizarQuery({ pagina: String(pagina + 1) })}
                className="rounded-md border border-marca-grisClaro px-3 py-1 font-semibold text-marca-azul disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-marca-azul">Planes de prevención por zona</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {zonas.slice(0, 8).map((z) => (
            <Link
              key={z.id_zona}
              href={`/panel/zonas/${encodeURIComponent(z.id_zona)}`}
              className="rounded-md border border-marca-grisClaro bg-marca-blanco p-4 shadow-sm transition-colors hover:border-marca-azul"
            >
              <div className="flex items-center justify-between text-xs font-bold text-marca-gris">
                <span>{z.id_zona}</span>
                <span>{ETIQUETA_AMENAZA[z.tipo_amenaza]}</span>
              </div>
              <h3 className="mt-1 text-base font-extrabold text-marca-azul">{z.nombre_zona}</h3>
              <p className="mt-1 text-sm text-marca-gris">
                {z.inmuebles} inmuebles · Promedio{" "}
                <strong className="text-marca-azul">{z.puntaje_promedio}</strong>
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
