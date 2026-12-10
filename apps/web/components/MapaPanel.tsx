"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { obtenerVecinosHexagonoPanelAction } from "@/app/actions";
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

interface MapaPanelProps {
  mapaZonas: FeatureCollection;
  mapaInmuebles: FeatureCollection;
  mapaHexagonos: HexagonosFeatureCollection;
}

interface PuntoSeleccionado {
  lon: number;
  lat: number;
  id_inmueble: string;
  puntaje: number;
  nivel: Nivel;
  tipo_amenaza: TipoAmenaza;
  id_zona: string;
  alerta_construccion_nueva: boolean;
}

interface CeldaSeleccionada {
  lon: number;
  lat: number;
  datos: HexagonoRiesgo;
}

type CapaPanel = "inmuebles" | "hexagonos";

export function MapaPanel({ mapaZonas, mapaInmuebles, mapaHexagonos }: MapaPanelProps) {
  const router = useRouter();
  const { modo } = useModoTema();
  const [capaActiva, setCapaActiva] = useState<CapaPanel>("inmuebles");
  const [puntoHover, setPuntoHover] = useState<PuntoSeleccionado | null>(null);
  const [celdaSeleccionada, setCeldaSeleccionada] = useState<CeldaSeleccionada | null>(null);
  const [vecinosGeoJson, setVecinosGeoJson] = useState<HexagonosFeatureCollection | null>(null);
  const [cargandoVecinos, setCargandoVecinos] = useState(false);
  const [errorVecinos, setErrorVecinos] = useState<string | null>(null);

  const zonasPoligonos: FeatureCollection = {
    type: "FeatureCollection",
    features: mapaZonas.features.filter((f) => f.properties?.elemento !== "cauce"),
  };

  const caucesLineas: FeatureCollection = {
    type: "FeatureCollection",
    features: mapaZonas.features.filter((f) => f.properties?.elemento === "cauce"),
  };

  const colorNivel = [
    "match",
    ["get", "nivel"],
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

  const colorNivelHex = [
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

  const colorAmenazaZona = [
    "match",
    ["get", "nivel_amenaza"],
    "alta",
    tema.riesgo.alto,
    "media",
    tema.riesgo.medio,
    "baja",
    tema.riesgo.bajo,
    tema.marca.gris,
  ];

  function limpiarSeleccionCelda() {
    setCeldaSeleccionada(null);
    setVecinosGeoJson(null);
    setErrorVecinos(null);
  }

  function cambiarCapa(nueva: CapaPanel) {
    setCapaActiva(nueva);
    setPuntoHover(null);
    limpiarSeleccionCelda();
  }

  async function seleccionarHexagono(lon: number, lat: number, props: Record<string, unknown>) {
    const datos: HexagonoRiesgo = {
      celda: String(props.celda ?? ""),
      resolucion: Number(props.resolucion ?? 9),
      inmuebles: Number(props.inmuebles ?? 0),
      puntaje_promedio: Number(props.puntaje_promedio ?? 0),
      nivel_predominante: (props.nivel_predominante as Nivel) ?? "medio",
      personas_expuestas: Number(props.personas_expuestas ?? 0),
      eventos_historicos: Number(props.eventos_historicos ?? 0),
      es_centro: true,
    };

    setCeldaSeleccionada({ lon, lat, datos });
    setVecinosGeoJson(null);
    setErrorVecinos(null);
    setCargandoVecinos(true);

    try {
      const vecinos = await obtenerVecinosHexagonoPanelAction(datos.celda, 1);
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
      if (capaActiva === "hexagonos") limpiarSeleccionCelda();
      return;
    }

    if (capaActiva === "inmuebles") {
      const id = feature.properties.id_inmueble;
      if (id) {
        router.push(`/panel/inmuebles/${encodeURIComponent(String(id))}`);
      }
      return;
    }

    if (feature.layer?.id === "panel-hexagonos-fill" && feature.properties.celda) {
      void seleccionarHexagono(
        e.lngLat.lng,
        e.lngLat.lat,
        feature.properties as Record<string, unknown>
      );
    }
  }

  function handleMouseMove(e: MapLayerMouseEvent) {
    if (capaActiva !== "inmuebles") {
      if (puntoHover) setPuntoHover(null);
      return;
    }
    const feature = e.features?.[0];
    if (!feature?.properties?.id_inmueble) {
      setPuntoHover(null);
      return;
    }
    const p = feature.properties;
    setPuntoHover({
      lon: e.lngLat.lng,
      lat: e.lngLat.lat,
      id_inmueble: String(p.id_inmueble),
      puntaje: Number(p.puntaje ?? 0),
      nivel: (p.nivel as Nivel) ?? "medio",
      tipo_amenaza: (p.tipo_amenaza as TipoAmenaza) ?? "inundacion",
      id_zona: String(p.id_zona ?? ""),
      alerta_construccion_nueva: Boolean(p.alerta_construccion_nueva),
    });
  }

  const interactiveLayerIds =
    capaActiva === "inmuebles" ? ["inmuebles-circles"] : ["panel-hexagonos-fill"];

  const cantidadVecinos = vecinosGeoJson
    ? vecinosGeoJson.features.filter((f) => !f.properties.es_centro).length
    : null;

  return (
    <div className="space-y-3">
      {/* Selector de capa Inmuebles / Hexágonos */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-md border border-marca-grisClaro bg-marca-blanco p-1 shadow-sm"
          role="group"
          aria-label="Selector de capa del panel"
        >
          <button
            type="button"
            onClick={() => cambiarCapa("inmuebles")}
            className={`rounded-sm px-3.5 py-1.5 text-sm font-bold transition-colors ${
              capaActiva === "inmuebles"
                ? "bg-marca-azul text-marca-blanco"
                : "text-marca-azul hover:bg-marca-grisClaro/30"
            }`}
          >
            Inmuebles
          </button>
          <button
            type="button"
            onClick={() => cambiarCapa("hexagonos")}
            className={`rounded-sm px-3.5 py-1.5 text-sm font-bold transition-colors ${
              capaActiva === "hexagonos"
                ? "bg-marca-azul text-marca-blanco"
                : "text-marca-azul hover:bg-marca-grisClaro/30"
            }`}
          >
            Hexágonos (res 9)
          </button>
        </div>

        <span className="text-xs font-semibold text-marca-gris">
          {capaActiva === "inmuebles"
            ? `${mapaInmuebles.features.length} inmuebles · Clic para abrir detalle`
            : `${mapaHexagonos.features.length} celdas H3 · Clic para ver resumen y vecinas`}
        </span>
      </div>

      <div className="relative h-[560px] w-full overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-grisClaro/20">
        <Map
          initialViewState={MAP_INITIAL_VIEW}
          mapStyle={modo === "dark" ? MAP_STYLE_DARK_MATTER : MAP_STYLE_POSITRON}
          interactiveLayerIds={interactiveLayerIds}
          onClick={handleClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setPuntoHover(null)}
          cursor={capaActiva === "hexagonos" || puntoHover ? "pointer" : "grab"}
          style={{ width: "100%", height: "100%" }}
        >
          <NavigationControl position="top-right" />

          <Source id="panel-zonas" type="geojson" data={zonasPoligonos as never}>
            {capaActiva === "inmuebles" && (
              <Layer
                id="panel-zonas-fill"
                type="fill"
                paint={{
                  "fill-color": colorAmenazaZona as never,
                  "fill-opacity": 0.25,
                }}
              />
            )}
            <Layer
              id="panel-zonas-line"
              type="line"
              paint={{
                "line-color": colorAmenazaZona as never,
                "line-width": capaActiva === "inmuebles" ? 1.6 : 1.1,
                "line-opacity": capaActiva === "inmuebles" ? 0.9 : 0.45,
              }}
            />
          </Source>

          <Source id="panel-cauces" type="geojson" data={caucesLineas as never}>
            <Layer
              id="panel-cauces-line"
              type="line"
              paint={{
                "line-color": tema.marca.azul,
                "line-width": 2.5,
              }}
            />
          </Source>

          {/* Capa circle en GPU de MapLibre GL: 910 puntos sin trabarse */}
          {capaActiva === "inmuebles" && (
            <Source id="panel-inmuebles" type="geojson" data={mapaInmuebles as never}>
              <Layer
                id="inmuebles-circles"
                type="circle"
                paint={{
                  "circle-color": colorNivel as never,
                  "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 5, 14, 8],
                  "circle-stroke-width": [
                    "case",
                    ["boolean", ["get", "alerta_construccion_nueva"], false],
                    2.5,
                    1.2,
                  ],
                  "circle-stroke-color": [
                    "case",
                    ["boolean", ["get", "alerta_construccion_nueva"], false],
                    tema.marca.amarillo,
                    tema.marca.blanco,
                  ],
                  "circle-opacity": 0.92,
                }}
              />
            </Source>
          )}

          {/* Capa de hexágonos H3 res 9 (funcionario) */}
          {capaActiva === "hexagonos" && (
            <Source id="panel-hexagonos" type="geojson" data={mapaHexagonos as never}>
              <Layer
                id="panel-hexagonos-fill"
                type="fill"
                paint={{
                  "fill-color": colorNivelHex as never,
                  "fill-opacity": 0.35,
                }}
              />
              <Layer
                id="panel-hexagonos-line"
                type="line"
                paint={{
                  "line-color": colorNivelHex as never,
                  "line-width": 1.8,
                  "line-opacity": 1,
                }}
              />
            </Source>
          )}

          {/* Resaltado de celdas vecinas (k=1) y celda central (es_centro: true) */}
          {capaActiva === "hexagonos" && vecinosGeoJson && (
            <Source id="panel-hexagonos-vecinos" type="geojson" data={vecinosGeoJson as never}>
              <Layer
                id="panel-hexagonos-vecinos-fill"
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
                    0.34,
                    0.2,
                  ] as never,
                }}
              />
              <Layer
                id="panel-hexagonos-vecinos-line"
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

          {puntoHover && capaActiva === "inmuebles" && (
            <Popup
              longitude={puntoHover.lon}
              latitude={puntoHover.lat}
              anchor="bottom"
              maxWidth="320px"
              closeButton={false}
              closeOnClick={false}
            >
              <div className="min-w-[200px] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-marca-azul">
                    {puntoHover.id_inmueble}
                  </span>
                  <BadgeNivel
                    nivel={puntoHover.nivel}
                    puntaje={puntoHover.puntaje}
                    tamano="sm"
                  />
                </div>
                <p className="text-xs text-marca-gris">
                  {puntoHover.id_zona} ·{" "}
                  {ETIQUETA_AMENAZA[puntoHover.tipo_amenaza] ?? puntoHover.tipo_amenaza}
                </p>
                {puntoHover.alerta_construccion_nueva && (
                  <p className="text-xs font-bold text-marca-azul">
                    ★ Construcción nueva (2026)
                  </p>
                )}
                <p className="text-xs font-semibold text-marca-azul underline">
                  Clic para abrir detalle →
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

        <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-marca-azul/95 px-3 py-1.5 text-xs font-bold text-marca-blanco shadow">
          {capaActiva === "inmuebles"
            ? `${mapaInmuebles.features.length} inmuebles en mapa · Clic en un punto para ver detalle`
            : `${mapaHexagonos.features.length} celdas H3 (res 9) · Clic en una celda para ver vecinas`}
        </div>
      </div>

      {/* Resumen de la celda H3 seleccionada + vecinas */}
      {celdaSeleccionada && capaActiva === "hexagonos" && (
        <ResumenCeldaHexagono
          celda={celdaSeleccionada.datos}
          cantidadVecinos={cantidadVecinos}
          cargandoVecinos={cargandoVecinos}
          errorVecinos={errorVecinos}
          onCerrar={limpiarSeleccionCelda}
        />
      )}

      {capaActiva === "hexagonos" && mapaHexagonos.otros && (
        <NotaOtrosHexagonos otros={mapaHexagonos.otros} />
      )}

      <LeyendaRiesgo mostrarCauces />
    </div>
  );
}
