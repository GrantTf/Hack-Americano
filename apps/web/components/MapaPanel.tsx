"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Map, { Layer, NavigationControl, Popup, Source } from "react-map-gl/maplibre";
import type { MapLayerMouseEvent } from "react-map-gl/maplibre";
import { tema, type FeatureCollection, type Nivel, type TipoAmenaza } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";
import { LeyendaRiesgo } from "@/components/LeyendaRiesgo";
import { ETIQUETA_AMENAZA, MAP_INITIAL_VIEW, MAP_STYLE_POSITRON } from "@/lib/formatos";

interface MapaPanelProps {
  mapaZonas: FeatureCollection;
  mapaInmuebles: FeatureCollection;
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

export function MapaPanel({ mapaZonas, mapaInmuebles }: MapaPanelProps) {
  const router = useRouter();
  const [seleccion, setSeleccion] = useState<PuntoSeleccionado | null>(null);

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

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    const id = feature?.properties?.id_inmueble;
    if (id) {
      router.push(`/panel/inmuebles/${encodeURIComponent(String(id))}`);
    }
  }

  function handleMouseMove(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    if (!feature?.properties?.id_inmueble) {
      setSeleccion(null);
      return;
    }
    const p = feature.properties;
    setSeleccion({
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

  return (
    <div className="space-y-3">
      <div className="relative h-[560px] w-full overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-grisClaro/20">
        <Map
          initialViewState={MAP_INITIAL_VIEW}
          mapStyle={MAP_STYLE_POSITRON}
          interactiveLayerIds={["inmuebles-circles"]}
          onClick={handleClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setSeleccion(null)}
          cursor={seleccion ? "pointer" : "grab"}
          style={{ width: "100%", height: "100%" }}
        >
          <NavigationControl position="top-right" />

          <Source id="panel-zonas" type="geojson" data={zonasPoligonos as never}>
            <Layer
              id="panel-zonas-fill"
              type="fill"
              paint={{
                "fill-color": colorAmenazaZona as never,
                "fill-opacity": 0.25,
              }}
            />
            <Layer
              id="panel-zonas-line"
              type="line"
              paint={{
                "line-color": colorAmenazaZona as never,
                "line-width": 1.6,
                "line-opacity": 0.9,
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

          {/* Capa circle en GPU de MapLibre GL: soporta los 910 puntos sin trabarse */}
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

          {seleccion && (
            <Popup
              longitude={seleccion.lon}
              latitude={seleccion.lat}
              anchor="bottom"
              closeButton={false}
              closeOnClick={false}
            >
              <div className="min-w-[200px] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-marca-azul">
                    {seleccion.id_inmueble}
                  </span>
                  <BadgeNivel
                    nivel={seleccion.nivel}
                    puntaje={seleccion.puntaje}
                    tamano="sm"
                  />
                </div>
                <p className="text-xs text-marca-gris">
                  {seleccion.id_zona} ·{" "}
                  {ETIQUETA_AMENAZA[seleccion.tipo_amenaza] ?? seleccion.tipo_amenaza}
                </p>
                {seleccion.alerta_construccion_nueva && (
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
        </Map>

        <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-marca-azul/95 px-3 py-1.5 text-xs font-bold text-marca-blanco shadow">
          {mapaInmuebles.features.length} inmuebles en mapa · Clic en un punto para ver detalle
        </div>
      </div>

      <LeyendaRiesgo mostrarCauces />
    </div>
  );
}
