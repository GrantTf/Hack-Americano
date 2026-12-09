"""
Genera qgis/proyecto.qgz con las capas de data/raw/ estilizadas según la identidad
visual UNGRD 2024 y reporta validación topológica exacta con PyQGIS.

Uso (desde la raíz del repo):
  "C:\\Program Files\\QGIS 3.44.16\\bin\\python-qgis-ltr.bat" qgis\\generar_proyecto.py
"""

from __future__ import annotations

import json
from pathlib import Path

from qgis.core import (
    QgsApplication,
    QgsCategorizedSymbolRenderer,
    QgsCoordinateReferenceSystem,
    QgsFillSymbol,
    QgsLineSymbol,
    QgsMarkerSymbol,
    QgsProject,
    QgsRasterLayer,
    QgsRendererCategory,
    QgsRuleBasedRenderer,
    QgsSingleSymbolRenderer,
    QgsVectorLayer,
)
from qgis.PyQt.QtGui import QColor

ROOT = Path(__file__).resolve().parent.parent
DATA_RAW = ROOT / "data" / "raw"
OUT_QGZ = ROOT / "qgis" / "proyecto.qgz"

COLORES_RIESGO = {
    "baja": "#2E8B57",
    "bajo": "#2E8B57",
    "media": "#E8A202",
    "medio": "#E8A202",
    "alta": "#E4572E",
    "alto": "#E4572E",
    "critico": "#B0122B",
    "crítico": "#B0122B",
}
AZUL_MARCA = "#213362"


def crear_categorizado_nivel(campo: str, es_poligono: bool) -> QgsCategorizedSymbolRenderer:
    categorias = []
    grupos = [
        ("baja", "Bajo / Baja", "#2E8B57"),
        ("media", "Medio / Media", "#E8A202"),
        ("alta", "Alto / Alta", "#E4572E"),
        ("critico", "Crítico", "#B0122B"),
    ]
    for valor, etiqueta, hex_color in grupos:
        if es_poligono:
            fill = QColor(hex_color)
            fill.setAlphaF(0.35)
            sym = QgsFillSymbol.createSimple(
                {
                    "color": f"{fill.red()},{fill.green()},{fill.blue()},{fill.alpha()}",
                    "outline_color": hex_color,
                    "outline_width": "0.6",
                }
            )
        else:
            sym = QgsMarkerSymbol.createSimple(
                {
                    "name": "circle",
                    "color": hex_color,
                    "outline_color": "#FFFFFF",
                    "outline_width": "0.3",
                    "size": "2.4",
                }
            )
        categorias.append(QgsRendererCategory(valor, sym, etiqueta))

    renderer = QgsCategorizedSymbolRenderer(campo, categorias)
    return renderer


def validar_topologia(capa_zonas_poly: QgsVectorLayer, capa_inmuebles: QgsVectorLayer) -> dict:
    geoms_invalidas = []
    zonas_geoms = []

    for feat in capa_zonas_poly.getFeatures():
        g = feat.geometry()
        id_z = str(feat["id_zona"])
        if not g.isGeosValid():
            geoms_invalidas.append(id_z)
        zonas_geoms.append((id_z, g))

    solapamientos = []
    for i in range(len(zonas_geoms)):
        id_a, g_a = zonas_geoms[i]
        for j in range(i + 1, len(zonas_geoms)):
            id_b, g_b = zonas_geoms[j]
            if id_a == id_b:
                continue
            if g_a.intersects(g_b):
                inter = g_a.intersection(g_b)
                if inter and inter.area() > 1e-10:
                    solapamientos.append(f"{id_a} <-> {id_b}")

    por_zona: dict[str, list] = {}
    for id_z, g in zonas_geoms:
        por_zona.setdefault(id_z, []).append(g)

    fuera_de_zona = []
    for feat in capa_inmuebles.getFeatures():
        g = feat.geometry()
        if not g or g.isEmpty():
            continue
        id_inm = str(feat["id_inmueble"])
        id_z = str(feat["id_zona"] or "").strip()
        polys = por_zona.get(id_z, [])
        if polys and not any(p.contains(g) or p.touches(g) for p in polys):
            fuera_de_zona.append(f"{id_inm} ({id_z})")

    return {
        "zonas_poligonos": len(zonas_geoms),
        "geometrias_invalidas": geoms_invalidas,
        "solapamientos_entre_zonas": solapamientos,
        "inmuebles_cargados": capa_inmuebles.featureCount(),
        "inmuebles_fuera_de_su_zona": len(fuera_de_zona),
        "muestra_fuera_de_zona": fuera_de_zona[:10],
    }


def main() -> None:
    QgsApplication.setPrefixPath(r"C:\Program Files\QGIS 3.44.16\apps\qgis-ltr", True)
    qgs = QgsApplication([], False)
    qgs.initQgis()

    try:
        project = QgsProject.instance()
        project.clear()
        project.setTitle("Territorio Previene · Riesgo Municipal")
        project.setCrs(QgsCoordinateReferenceSystem("EPSG:4326"))

        # 1. Mapa base claro (CartoDB Positron)
        xyz_uri = "type=xyz&url=https://basemaps.cartocdn.com/light_all/%7Bz%7D/%7Bx%7D/%7By%7D.png&zmax=19&zmin=0"
        base = QgsRasterLayer(xyz_uri, "CartoDB Positron", "wms")
        if base.isValid():
            project.addMapLayer(base)

        # 2. Polígonos de zonas de amenaza
        zonas_path = (DATA_RAW / "zonas_amenaza.geojson").as_posix()
        capa_zonas_poly = QgsVectorLayer(
            f"{zonas_path}|geometrytype=Polygon", "Zonas de amenaza", "ogr"
        )
        if capa_zonas_poly.isValid():
            capa_zonas_poly.setRenderer(crear_categorizado_nivel("nivel_amenaza", es_poligono=True))
            project.addMapLayer(capa_zonas_poly)

        # 3. Cauces (líneas en azul institucional)
        capa_cauces = QgsVectorLayer(
            f"{zonas_path}|geometrytype=LineString", "Cauces", "ogr"
        )
        if capa_cauces.isValid():
            line_sym = QgsLineSymbol.createSimple({"color": AZUL_MARCA, "width": "0.9"})
            capa_cauces.setRenderer(QgsSingleSymbolRenderer(line_sym))
            project.addMapLayer(capa_cauces)

        # 4. Inmuebles (puntos por nivel_amenaza)
        inm_uri = (
            f"file:///{(DATA_RAW / 'inmuebles.csv').as_posix()}"
            "?encoding=UTF-8&delimiter=,&xField=longitud&yField=latitud&crs=EPSG:4326"
        )
        capa_inmuebles = QgsVectorLayer(inm_uri, "Inmuebles (nivel amenaza)", "delimitedtext")
        if capa_inmuebles.isValid():
            capa_inmuebles.setRenderer(crear_categorizado_nivel("nivel_amenaza", es_poligono=False))
            project.addMapLayer(capa_inmuebles)

        # 5. Estaciones de lluvia
        est_uri = (
            f"file:///{(DATA_RAW / 'estaciones_lluvia.csv').as_posix()}"
            "?encoding=UTF-8&delimiter=,&xField=longitud&yField=latitud&crs=EPSG:4326"
        )
        capa_estaciones = QgsVectorLayer(est_uri, "Estaciones de lluvia", "delimitedtext")
        if capa_estaciones.isValid():
            est_sym = QgsMarkerSymbol.createSimple(
                {
                    "name": "triangle",
                    "color": AZUL_MARCA,
                    "outline_color": "#FFCD00",
                    "outline_width": "0.5",
                    "size": "3.6",
                }
            )
            capa_estaciones.setRenderer(QgsSingleSymbolRenderer(est_sym))
            project.addMapLayer(capa_estaciones)

        # Validación topológica real
        if capa_zonas_poly.isValid() and capa_inmuebles.isValid():
            reporte = validar_topologia(capa_zonas_poly, capa_inmuebles)
            print("TOPOLOGIA_JSON:" + json.dumps(reporte, ensure_ascii=False))

        ok = project.write(str(OUT_QGZ))
        print(f"PROYECTO_GUARDADO:{ok}:{OUT_QGZ}")
    finally:
        qgs.exitQgis()


if __name__ == "__main__":
    main()
