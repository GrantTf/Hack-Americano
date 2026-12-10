import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView as WebViewBase, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import type { FeatureCollection } from '@territorio/shared';
import { tema } from '@/tema';

/**
 * Mapa con MapLibre GL JS dentro de un WebView: no necesita llave de Google Maps y usa el mismo
 * mapa base (Carto Positron) que la web. Dibuja las mismas capas que antes: zonas de amenaza
 * (polígonos y cauces), hexágonos H3, estaciones de lluvia e inmuebles (solo funcionario/admin).
 */
export interface MapaTerritorioProps {
  zonasGeo: FeatureCollection | null;
  hexagonosGeo: FeatureCollection | null;
  estacionesGeo: FeatureCollection | null;
  inmueblesGeo: FeatureCollection | null;
  mostrarHexagonos: boolean;
  mostrarEstaciones: boolean;
  puedeVerInmuebles: boolean;
}

// Los tipos de react-native-webview todavía no encajan con @types/react 19.3; el componente funciona igual.
type WebViewRef = { postMessage: (data: string) => void };
const WebView = WebViewBase as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewRef> }>;

const VACIA: FeatureCollection = { type: 'FeatureCollection', features: [] } as FeatureCollection;

const COLORES = {
  critico: tema.riesgo.critico,
  alto: tema.riesgo.alto,
  medio: tema.riesgo.medio,
  bajo: tema.riesgo.bajo,
  azul: tema.marca.azul,
};

function construirHtml(): string {
  const c = JSON.stringify(COLORES);
  return `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
<style>
  html,body,#mapa{margin:0;padding:0;height:100%;width:100%;}
  .maplibregl-popup-content{font-family:sans-serif;font-size:13px;max-width:220px;}
</style>
</head><body><div id="mapa"></div>
<script>
  var C = ${c};
  var colorNivel = ['match', ['downcase', ['to-string', ['coalesce', ['get','nivel_predominante'], ['get','nivel_amenaza'], ['get','nivel'], 'bajo']]],
    ['critico','crítico'], C.critico, ['alta','alto'], C.alto, ['media','medio'], C.medio, C.bajo];
  var vacia = { type: 'FeatureCollection', features: [] };
  var listo = false, pendiente = null;

  var mapa = new maplibregl.Map({
    container: 'mapa',
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    center: [-74.81, 10.99], zoom: 11.3, attributionControl: { compact: true }
  });
  mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

  mapa.on('load', function () {
    ['zonas','hexagonos','estaciones','inmuebles'].forEach(function (id) {
      mapa.addSource(id, { type: 'geojson', data: vacia });
    });
    mapa.addLayer({ id: 'zonas-relleno', type: 'fill', source: 'zonas',
      filter: ['all', ['!=', ['get','elemento'], 'cauce'], ['in', ['geometry-type'], ['literal', ['Polygon','MultiPolygon']]]],
      paint: { 'fill-color': colorNivel, 'fill-opacity': 0.35 } });
    mapa.addLayer({ id: 'zonas-borde', type: 'line', source: 'zonas',
      filter: ['all', ['!=', ['get','elemento'], 'cauce'], ['in', ['geometry-type'], ['literal', ['Polygon','MultiPolygon']]]],
      paint: { 'line-color': colorNivel, 'line-width': 2 } });
    mapa.addLayer({ id: 'cauces', type: 'line', source: 'zonas',
      filter: ['in', ['geometry-type'], ['literal', ['LineString','MultiLineString']]],
      paint: { 'line-color': C.azul, 'line-width': 3 } });
    mapa.addLayer({ id: 'hex-relleno', type: 'fill', source: 'hexagonos',
      paint: { 'fill-color': colorNivel, 'fill-opacity': 0.35 } });
    mapa.addLayer({ id: 'hex-borde', type: 'line', source: 'hexagonos',
      paint: { 'line-color': colorNivel, 'line-width': 1.5 } });
    mapa.addLayer({ id: 'inmuebles', type: 'circle', source: 'inmuebles',
      paint: { 'circle-radius': 4, 'circle-color': colorNivel, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1 } });
    mapa.addLayer({ id: 'estaciones', type: 'circle', source: 'estaciones',
      paint: { 'circle-radius': 7, 'circle-color': C.azul, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });

    function popup(capa, texto) {
      mapa.on('click', capa, function (e) {
        var p = (e.features && e.features[0] && e.features[0].properties) || {};
        new maplibregl.Popup({ closeButton: true }).setLngLat(e.lngLat).setHTML(texto(p)).addTo(mapa);
      });
    }
    popup('zonas-relleno', function (p) {
      return '<b>' + (p.id_zona || '') + ' ' + (p.nombre_zona || '') + '</b><br/>' +
        'Amenaza: ' + (p.tipo_amenaza || '') + ' · nivel ' + (p.nivel_amenaza || p.nivel_predominante || '');
    });
    popup('hex-relleno', function (p) {
      return '<b>Celda H3</b><br/>Nivel predominante: ' + (p.nivel_predominante || '') +
        (p.inmuebles != null ? '<br/>Inmuebles: ' + p.inmuebles : '');
    });
    popup('estaciones', function (p) {
      return '<b>Estación ' + (p.nombre || p.id_estacion || '') + '</b><br/>Lluvia última hora: ' +
        (p.lluvia_ultima_hora_mm || 0) + ' mm';
    });
    popup('inmuebles', function (p) {
      return '<b>' + (p.id_inmueble || '') + '</b><br/>Nivel ' + (p.nivel || '') + ' · ' + (p.puntaje || 0) + '/100';
    });

    listo = true;
    if (pendiente) { aplicar(pendiente); pendiente = null; }
  });

  function aplicar(d) {
    if (!listo) { pendiente = d; return; }
    mapa.getSource('zonas').setData(d.zonas || vacia);
    mapa.getSource('hexagonos').setData(d.hexagonos || vacia);
    mapa.getSource('estaciones').setData(d.estaciones || vacia);
    mapa.getSource('inmuebles').setData(d.inmuebles || vacia);
    var hex = d.mostrarHexagonos ? 'visible' : 'none';
    var zon = d.mostrarHexagonos ? 'none' : 'visible';
    ['hex-relleno','hex-borde'].forEach(function (l) { mapa.setLayoutProperty(l, 'visibility', hex); });
    ['zonas-relleno','zonas-borde'].forEach(function (l) { mapa.setLayoutProperty(l, 'visibility', zon); });
    mapa.setLayoutProperty('estaciones', 'visibility', d.mostrarEstaciones ? 'visible' : 'none');
    mapa.setLayoutProperty('inmuebles', 'visibility', d.puedeVerInmuebles ? 'visible' : 'none');
  }

  function recibir(ev) { try { aplicar(JSON.parse(ev.data)); } catch (e) {} }
  document.addEventListener('message', recibir);
  window.addEventListener('message', recibir);
  window.ReactNativeWebView && window.ReactNativeWebView.postMessage('listo');
</script></body></html>`;
}

export function MapaTerritorio({
  zonasGeo,
  hexagonosGeo,
  estacionesGeo,
  inmueblesGeo,
  mostrarHexagonos,
  mostrarEstaciones,
  puedeVerInmuebles,
}: MapaTerritorioProps) {
  const webRef = useRef<WebViewRef>(null);
  const [webLista, setWebLista] = useState(false);
  const html = useMemo(() => construirHtml(), []);

  const datos = useMemo(
    () =>
      JSON.stringify({
        zonas: zonasGeo ?? VACIA,
        hexagonos: hexagonosGeo ?? VACIA,
        estaciones: estacionesGeo ?? VACIA,
        inmuebles: puedeVerInmuebles ? (inmueblesGeo ?? VACIA) : VACIA,
        mostrarHexagonos,
        mostrarEstaciones,
        puedeVerInmuebles,
      }),
    [zonasGeo, hexagonosGeo, estacionesGeo, inmueblesGeo, mostrarHexagonos, mostrarEstaciones, puedeVerInmuebles],
  );

  useEffect(() => {
    if (webLista) webRef.current?.postMessage(datos);
  }, [datos, webLista]);

  return (
    <View style={styles.contenedor}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.mapa}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(e: WebViewMessageEvent) => {
          if (e.nativeEvent.data === 'listo') setWebLista(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  mapa: { flex: 1, backgroundColor: tema.marca.blanco },
});
