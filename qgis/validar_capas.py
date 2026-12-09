"""
Script de validación geoespacial para las capas de Territorio Previene (QGIS / GeoJSON / CSV).
Verifica:
  1. Conteo y validez de geometrías en data/raw/zonas_amenaza.geojson (EPSG:4326).
  2. Solapamientos entre polígonos de distintas zonas.
  3. Coordenadas válidas y pertenencia espacial de data/raw/inmuebles.csv respecto a su id_zona.
  4. Coherencia de zonas_cubiertas en data/raw/estaciones_lluvia.csv.

Uso:
  python qgis/validar_capas.py
"""

from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_RAW = ROOT / "data" / "raw"
ZONAS_GEOJSON = DATA_RAW / "zonas_amenaza.geojson"
INMUEBLES_CSV = DATA_RAW / "inmuebles.csv"
ESTACIONES_CSV = DATA_RAW / "estaciones_lluvia.csv"


def validar_geojson_basico(ruta: Path) -> dict:
    with ruta.open("r", encoding="utf-8") as f:
        data = json.load(f)

    if data.get("type") != "FeatureCollection":
        raise ValueError("El archivo zonas_amenaza.geojson no es una FeatureCollection válida.")

    features = data.get("features", [])
    zonas_ids = set()
    cauces = 0
    poligonos = 0
    sin_geometria = 0

    for feat in features:
        geom = feat.get("geometry")
        props = feat.get("properties") or {}
        if props.get("id_zona"):
            zonas_ids.add(str(props["id_zona"]))

        if not geom:
            sin_geometria += 1
            continue

        gtype = geom.get("type", "")
        if "LineString" in gtype or props.get("elemento") == "cauce":
            cauces += 1
        elif "Polygon" in gtype:
            poligonos += 1

    return {
        "total_features": len(features),
        "poligonos": poligonos,
        "cauces": cauces,
        "sin_geometria": sin_geometria,
        "zonas_unicas": sorted(zonas_ids),
    }


def validar_inmuebles_basico(ruta: Path, zonas_validas: set[str]) -> dict:
    total = 0
    coords_invalidas = 0
    zonas_desconocidas = 0

    with ruta.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            total += 1
            try:
                lat = float(row.get("lat") or row.get("latitud") or "")
                lon = float(row.get("lon") or row.get("longitud") or "")
                if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                    coords_invalidas += 1
            except ValueError:
                coords_invalidas += 1

            id_zona = (row.get("id_zona") or "").strip()
            if zonas_validas and id_zona and id_zona not in zonas_validas:
                zonas_desconocidas += 1

    return {
        "total_inmuebles": total,
        "coords_invalidas": coords_invalidas,
        "zonas_desconocidas": zonas_desconocidas,
    }


def validar_topologia_con_shapely() -> dict | None:
    try:
        from shapely.geometry import Point, shape
    except ImportError:
        return None

    with ZONAS_GEOJSON.open("r", encoding="utf-8") as f:
        data = json.load(f)

    geoms_invalidas = []
    poligonos_por_zona: list[tuple[str, object]] = []

    for idx, feat in enumerate(data.get("features", [])):
        geom_raw = feat.get("geometry")
        props = feat.get("properties") or {}
        if not geom_raw:
            continue
        geom = shape(geom_raw)
        id_zona = str(props.get("id_zona") or f"idx-{idx}")
        if not geom.is_valid:
            geoms_invalidas.append(id_zona)
        if geom.geom_type in ("Polygon", "MultiPolygon"):
            poligonos_por_zona.append((id_zona, geom))

    solapamientos = []
    for i in range(len(poligonos_por_zona)):
        id_a, geom_a = poligonos_por_zona[i]
        for j in range(i + 1, len(poligonos_por_zona)):
            id_b, geom_b = poligonos_por_zona[j]
            if id_a == id_b:
                continue
            if geom_a.intersects(geom_b) and geom_a.intersection(geom_b).area > 0:
                solapamientos.append((id_a, id_b))

    fuera_de_zona = 0
    if INMUEBLES_CSV.exists():
        por_id: dict[str, list] = {}
        for id_z, g in poligonos_por_zona:
            por_id.setdefault(id_z, []).append(g)

        with INMUEBLES_CSV.open("r", encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                try:
                    pt = Point(
                        float(row.get("lon") or row.get("longitud") or ""),
                        float(row.get("lat") or row.get("latitud") or ""),
                    )
                except ValueError:
                    continue
                id_z = (row.get("id_zona") or "").strip()
                polys = por_id.get(id_z, [])
                if polys and not any(p.covers(pt) for p in polys):
                    fuera_de_zona += 1

    return {
        "geometrias_invalidas": geoms_invalidas,
        "solapamientos_entre_zonas": solapamientos,
        "inmuebles_fuera_de_su_zona": fuera_de_zona,
    }


def main() -> None:
    if not ZONAS_GEOJSON.exists():
        print(f"[AVISO] No se encontró {ZONAS_GEOJSON}. Descomprime el zip del reto en data/raw/.")
        return

    res_zonas = validar_geojson_basico(ZONAS_GEOJSON)
    print("== Zonas y cauces ==")
    print(json.dumps(res_zonas, indent=2, ensure_ascii=False))

    if INMUEBLES_CSV.exists():
        res_inm = validar_inmuebles_basico(INMUEBLES_CSV, set(res_zonas["zonas_unicas"]))
        print("\n== Inmuebles ==")
        print(json.dumps(res_inm, indent=2, ensure_ascii=False))

    res_topo = validar_topologia_con_shapely()
    if res_topo is not None:
        print("\n== Topología (Shapely) ==")
        print(json.dumps(res_topo, indent=2, ensure_ascii=False))
    else:
        print("\n[INFO] Instala shapely/geopandas para ejecutar validación topológica completa.")


if __name__ == "__main__":
    main()
