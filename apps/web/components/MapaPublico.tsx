"use client";

import { useState } from "react";
import Map, { Layer, NavigationControl, Popup, Source } from "react-map-gl/maplibre";
import type { MapLayerMouseEvent } from "react-map-gl/maplibre";
import { tema, type FeatureCollection, type Nivel, type TipoAmenaza } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";
import { LeyendaRiesgo } from "@/components/LeyendaRiesgo";
import {
  ETIQUETA_AMENAZA,
  MAP_INITIAL_VIEW,
  MAP_STYLE_POSITRON,
  formatearNumero,
} from "@/lib/formatos";

interface MapaPublicoProps {
  mapaPublico: FeatureCollection;
  mapaZonas: FeatureCollection;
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

export function MapaPublico({
  mapaPublico,
  mapaZonas,
  altura = "h-[460px]",
}: MapaPublicoProps) {
  const [seleccion, setSeleccion] = useState<PopupZonaPublica | null>(null);

  const caucesGeoJson: FeatureCollection = {
    type: "FeatureCollection",
    features: mapaZonas.features.filter((f) => f.properties?.elemento === "cauce"),
  };

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    if (!feature?.properties) {
      setSeleccion(null);
      return;
    }
    const p = feature.properties;
    setSeleccion({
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

  return (
    <div className="space-y-3">
      <div
        className={`relative w-full overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-grisClaro/20 ${altura}`}
      >
        <Map
          initialViewState={MAP_INITIAL_VIEW}
          mapStyle={MAP_STYLE_POSITRON}
          interactiveLayerIds={["zonas-publico-fill"]}
          onClick={handleClick}
          cursor="pointer"
          style={{ width: "100%", height: "100%" }}
        >
          <NavigationControl position="top-right" />

          <Source id="zonas-publico" type="geojson" data={mapaPublico as never}>
            <Layer
              id="zonas-publico-fill"
              type="fill"
              paint={{
                "fill-color": colorPorNivel as never,
                "fill-opacity": 0.35,
              }}
            />
            <Layer
              id="zonas-publico-line"
              type="line"
              paint={{
                "line-color": colorPorNivel as never,
                "line-width": 2.2,
                "line-opacity": 1,
              }}
            />
          </Source>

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

          {seleccion && (
            <Popup
              longitude={seleccion.lon}
              latitude={seleccion.lat}
              anchor="bottom"
              onClose={() => setSeleccion(null)}
              closeOnClick={false}
            >
              <div className="min-w-[220px] space-y-2">
                <div>
                  <div className="text-xs font-bold uppercase text-marca-gris">
                    {seleccion.id_zona}
                    {seleccion.tipo_amenaza
                      ? ` · ${ETIQUETA_AMENAZA[seleccion.tipo_amenaza] ?? seleccion.tipo_amenaza}`
                      : ""}
                  </div>
                  <h3 className="text-sm font-extrabold text-marca-azul">
                    {seleccion.nombre_zona}
                  </h3>
                </div>
                <BadgeNivel
                  nivel={seleccion.nivel_predominante}
                  puntaje={seleccion.puntaje_promedio}
                  tamano="sm"
                />
                <p className="text-xs text-marca-gris">
                  <strong className="text-marca-azul">
                    {formatearNumero(seleccion.inmuebles)}
                  </strong>{" "}
                  inmuebles evaluados (cifra agregada).
                </p>
              </div>
            </Popup>
          )}
        </Map>
      </div>

      <LeyendaRiesgo mostrarCauces />
    </div>
  );
}
