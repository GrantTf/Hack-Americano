"use client";

import { useState } from "react";
import "@/lib/maplibre";
import Map, { Layer, NavigationControl, Popup, Source } from "react-map-gl/maplibre";
import type { MapLayerMouseEvent } from "react-map-gl/maplibre";
import {
  tema,
  type FeatureCollection,
  type HexagonoRiesgo,
  type HexagonosFeatureCollection,
  type Nivel,
  type TipoAmenaza,
} from "@territorio/shared";
import { obtenerVecinosHexagonoPublicoAction } from "@/app/actions";
import { BadgeNivel } from "@/components/BadgeNivel";
import { useModoTema } from "@/components/BotonTema";
import { LeyendaRiesgo } from "@/components/LeyendaRiesgo";
import {
  NotaOtrosHexagonos,
  ResumenCeldaHexagono,
} from "@/components/ResumenCeldaHexagono";
import {
  ETIQUETA_AMENAZA,
  MAP_INITIAL_VIEW,
  MAP_STYLE_DARK_MATTER,
  MAP_STYLE_POSITRON,
  formatearNumero,
} from "@/lib/formatos";

interface MapaPublicoProps {
  mapaPublico: FeatureCollection;
  mapaZonas: FeatureCollection;
  mapaHexagonos: HexagonosFeatureCollection;
  altura?: string;
}

interface PopupZonaPublica {
  lon: number;
  lat: number;
  id_zona: string;
  nombre_zona: string;
  tipo_amenaza?: TipoAmenaza;
  inmuebles: number;
  puntaje_promedio: number;
  nivel_predominante: Nivel;
}

interface CeldaSeleccionada {
  lon: number;
  lat: number;
  datos: HexagonoRiesgo;
}

type CapaPublica = "hexagonos" | "zonas";

export function MapaPublico({
  mapaPublico,
  mapaZonas,
  mapaHexagonos,
  altura = "h-[460px]",
}: MapaPublicoProps) {
  const { modo } = useModoTema();
  const [capaActiva, setCapaActiva] = useState<CapaPublica>("hexagonos");
  const [zonaSeleccionada, setZonaSeleccionada] = useState<PopupZonaPublica | null>(null);
  const [celdaSeleccionada, setCeldaSeleccionada] = useState<CeldaSeleccionada | null>(null);
  const [vecinosGeoJson, setVecinosGeoJson] = useState<HexagonosFeatureCollection | null>(null);
  const [cargandoVecinos, setCargandoVecinos] = useState(false);
  const [errorVecinos, setErrorVecinos] = useState<string | null>(null);

  const caucesGeoJson: FeatureCollection = {
    type: "FeatureCollection",
    features: mapaZonas.features.filter((f) => f.properties?.elemento === "cauce"),
  };

  function limpiarSeleccionCelda() {
    setCeldaSeleccionada(null);
    setVecinosGeoJson(null);
    setErrorVecinos(null);
  }

  function cambiarCapa(nueva: CapaPublica) {
    setCapaActiva(nueva);
    setZonaSeleccionada(null);
    limpiarSeleccionCelda();
  }

  async function seleccionarHexagono(lon: number, lat: number, props: Record<string, unknown>) {
    const datos: HexagonoRiesgo = {
      celda: String(props.celda ?? ""),
      resolucion: Number(props.resolucion ?? 8),
      inmuebles: Number(props.inmuebles ?? 0),
      puntaje_promedio: Number(props.puntaje_promedio ?? 0),
      nivel_predominante: (props.nivel_predominante as Nivel) ?? "medio",
      personas_expuestas: Number(props.personas_expuestas ?? 0),
      eventos_historicos: Number(props.eventos_historicos ?? 0),
      es_centro: true,
    };
    setZonaSeleccionada(null);
    setCeldaSeleccionada({ lon, lat, datos });
    setVecinosGeoJson(null);
    setErrorVecinos(null);
    setCargandoVecinos(true);

    try {
      const vecinos = await obtenerVecinosHexagonoPublicoAction(datos.celda, 1);
      setVecinosGeoJson(vecinos);
    } catch {
      setErrorVecinos("No fue posible consultar las celdas vecinas.");
    } finally {
      setCargandoVecinos(false);
    }
  }

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    if (!feature?.properties) {
      setZonaSeleccionada(null);
      limpiarSeleccionCelda();
      return;
    }

    const p = feature.properties as Record<string, unknown>;
    if (feature.layer?.id === "hexagonos-publico-fill" && p.celda) {
      void seleccionarHexagono(e.lngLat.lng, e.lngLat.lat, p);
      return;
    }

    if (feature.layer?.id === "zonas-publico-fill") {
      limpiarSeleccionCelda();
      setZonaSeleccionada({
        lon: e.lngLat.lng,
        lat: e.lngLat.lat,
        id_zona: String(p.id_zona ?? ""),
        nombre_zona: String(p.nombre_zona ?? p.id_zona ?? "Zona"),
        tipo_amenaza: p.tipo_amenaza as TipoAmenaza | undefined,
        inmuebles: Number(p.inmuebles ?? 0),
        puntaje_promedio: Number(p.puntaje_promedio ?? 0),
        nivel_predominante: (p.nivel_predominante as Nivel) ?? "medio",
      });
    }
  }

  const colorPorNivel = [
    "match",
    ["get", "nivel_predominante"],
    "critico",
    tema.riesgo.critico,
    "alto",
    tema.riesgo.alto,
    "medio",
    tema.riesgo.medio,
    "bajo",
    tema.riesgo.bajo,
    tema.marca.gris,
  ];

  const interactiveLayerIds =
    capaActiva === "hexagonos" ? ["hexagonos-publico-fill"] : ["zonas-publico-fill"];

  const cantidadVecinos = vecinosGeoJson
    ? vecinosGeoJson.features.filter((f) => !f.properties.es_centro).length
    : null;

  return (
    <div className="space-y-3">
      {/* Selector de capa pública */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-md border border-marca-grisClaro bg-marca-blanco p-1 shadow-sm"
          role="group"
          aria-label="Selector de capa del mapa público"
        >
          <button
            type="button"
            onClick={() => cambiarCapa("hexagonos")}
            className={`rounded-sm px-3.5 py-1.5 text-sm font-bold transition-colors ${
              capaActiva === "hexagonos"
                ? "bg-marca-azul text-marca-blanco"
                : "text-marca-azul hover:bg-marca-grisClaro/30"
            }`}
          >
            Hexágonos H3 (res 8)
          </button>
          <button
            type="button"
            onClick={() => cambiarCapa("zonas")}
            className={`rounded-sm px-3.5 py-1.5 text-sm font-bold transition-colors ${
              capaActiva === "zonas"
                ? "bg-marca-azul text-marca-blanco"
                : "text-marca-azul hover:bg-marca-grisClaro/30"
            }`}
          >
            Zonas de amenaza
          </button>
        </div>

        <span className="text-xs font-semibold text-marca-gris">
          {capaActiva === "hexagonos"
            ? `${mapaHexagonos.features.length} celdas H3 · Clic en una celda para ver resumen y vecinas`
            : `${mapaPublico.features.length} zonas · Clic en una zona para ver resumen`}
        </span>
      </div>

      <div
        className={`relative w-full overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-grisClaro/20 ${altura}`}
      >
        <Map
          initialViewState={MAP_INITIAL_VIEW}
          mapStyle={modo === "dark" ? MAP_STYLE_DARK_MATTER : MAP_STYLE_POSITRON}
          interactiveLayerIds={interactiveLayerIds}
          onClick={handleClick}
          cursor="pointer"
          style={{ width: "100%", height: "100%" }}
        >
          <NavigationControl position="top-right" />

          {/* Zonas públicas (relleno completo cuando está en modo zonas, contorno sutil en modo hexágonos) */}
          <Source id="zonas-publico" type="geojson" data={mapaPublico as never}>
            {capaActiva === "zonas" && (
              <Layer
                id="zonas-publico-fill"
                type="fill"
                paint={{
                  "fill-color": colorPorNivel as never,
                  "fill-opacity": 0.35,
                }}
              />
            )}
            <Layer
              id="zonas-publico-line"
              type="line"
              paint={{
                "line-color": colorPorNivel as never,
                "line-width": capaActiva === "zonas" ? 2.2 : 1.2,
                "line-opacity": capaActiva === "zonas" ? 1 : 0.45,
              }}
            />
          </Source>

          {/* Cauces en azul marca */}
          <Source id="cauces-publico" type="geojson" data={caucesGeoJson as never}>
            <Layer
              id="cauces-publico-line"
              type="line"
              paint={{
                "line-color": tema.marca.azul,
                "line-width": 2.5,
              }}
            />
          </Source>

          {/* Capa de hexágonos H3 res 8 */}
          {capaActiva === "hexagonos" && (
            <Source id="hexagonos-publico" type="geojson" data={mapaHexagonos as never}>
              <Layer
                id="hexagonos-publico-fill"
                type="fill"
                paint={{
                  "fill-color": colorPorNivel as never,
                  "fill-opacity": 0.35,
                }}
              />
              <Layer
                id="hexagonos-publico-line"
                type="line"
                paint={{
                  "line-color": colorPorNivel as never,
                  "line-width": 1.8,
                  "line-opacity": 1,
                }}
              />
            </Source>
          )}

          {/* Resaltado de vecinas (h3_grid_disk k=1) y celda central (es_centro: true) */}
          {capaActiva === "hexagonos" && vecinosGeoJson && (
            <Source id="hexagonos-publico-vecinos" type="geojson" data={vecinosGeoJson as never}>
              <Layer
                id="hexagonos-publico-vecinos-fill"
                type="fill"
                paint={{
                  "fill-color": [
                    "case",
                    ["boolean", ["get", "es_centro"], false],
                    tema.marca.amarillo,
                    tema.marca.azul,
                  ] as never,
                  "fill-opacity": [
                    "case",
                    ["boolean", ["get", "es_centro"], false],
                    0.32,
                    0.18,
                  ] as never,
                }}
              />
              <Layer
                id="hexagonos-publico-vecinos-line"
                type="line"
                paint={{
                  "line-color": [
                    "case",
                    ["boolean", ["get", "es_centro"], false],
                    tema.marca.amarillo,
                    tema.marca.azul,
                  ] as never,
                  "line-width": [
                    "case",
                    ["boolean", ["get", "es_centro"], false],
                    4,
                    2.8,
                  ] as never,
                }}
              />
            </Source>
          )}

          {zonaSeleccionada && capaActiva === "zonas" && (
            <Popup
              longitude={zonaSeleccionada.lon}
              latitude={zonaSeleccionada.lat}
              anchor="bottom"
              maxWidth="320px"
              onClose={() => setZonaSeleccionada(null)}
              closeOnClick={false}
            >
              <div className="w-[250px] space-y-2 pr-4">
                <div>
                  <div className="text-xs font-bold uppercase text-marca-gris">
                    {zonaSeleccionada.id_zona}
                    {zonaSeleccionada.tipo_amenaza
                      ? ` · ${ETIQUETA_AMENAZA[zonaSeleccionada.tipo_amenaza] ?? zonaSeleccionada.tipo_amenaza}`
                      : ""}
                  </div>
                  <h3 className="text-sm font-extrabold text-marca-azul">
                    {zonaSeleccionada.nombre_zona}
                  </h3>
                </div>
                <BadgeNivel
                  nivel={zonaSeleccionada.nivel_predominante}
                  puntaje={zonaSeleccionada.puntaje_promedio}
                  tamano="sm"
                />
                <p className="text-xs text-marca-gris">
                  <strong className="text-marca-azul">
                    {formatearNumero(zonaSeleccionada.inmuebles)}
                  </strong>{" "}
                  inmuebles evaluados (cifra agregada).
                </p>
              </div>
            </Popup>
          )}

          {celdaSeleccionada && capaActiva === "hexagonos" && (
            <Popup
              longitude={celdaSeleccionada.lon}
              latitude={celdaSeleccionada.lat}
              anchor="bottom"
              maxWidth="320px"
              onClose={limpiarSeleccionCelda}
              closeOnClick={false}
            >
              <div className="w-[260px] space-y-2">
                <div className="flex items-center justify-between gap-2 pr-5">
                  <span className="font-mono text-xs font-bold text-marca-azul">
                    {celdaSeleccionada.datos.celda}
                  </span>
                  <BadgeNivel
                    nivel={celdaSeleccionada.datos.nivel_predominante}
                    puntaje={celdaSeleccionada.datos.puntaje_promedio}
                    tamano="sm"
                  />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs [&_dt]:leading-tight">
                  <div>
                    <dt className="text-marca-gris">Inmuebles</dt>
                    <dd className="font-extrabold text-marca-azul">
                      {formatearNumero(celdaSeleccionada.datos.inmuebles)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-marca-gris">Personas expuestas</dt>
                    <dd className="font-extrabold text-marca-azul">
                      {formatearNumero(celdaSeleccionada.datos.personas_expuestas)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-marca-gris">Eventos históricos</dt>
                    <dd className="font-extrabold text-marca-azul">
                      {formatearNumero(celdaSeleccionada.datos.eventos_historicos)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-marca-gris">Puntaje prom.</dt>
                    <dd className="font-extrabold text-marca-azul">
                      {celdaSeleccionada.datos.puntaje_promedio.toFixed(1)}
                    </dd>
                  </div>
                </dl>
              </div>
            </Popup>
          )}
        </Map>
      </div>

      {/* Resumen detallado de la celda seleccionada y vecinas */}
      {celdaSeleccionada && capaActiva === "hexagonos" && (
        <ResumenCeldaHexagono
          celda={celdaSeleccionada.datos}
          cantidadVecinos={cantidadVecinos}
          cargandoVecinos={cargandoVecinos}
          errorVecinos={errorVecinos}
          onCerrar={limpiarSeleccionCelda}
        />
      )}

      {/* Nota aparte de celdas agrupadas (Ley 1581) */}
      {capaActiva === "hexagonos" && mapaHexagonos.otros && (
        <NotaOtrosHexagonos otros={mapaHexagonos.otros} />
      )}

      <LeyendaRiesgo mostrarCauces />
    </div>
  );
}
