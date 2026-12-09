"""Carga idempotente de las 10 tablas de Sebas en Neon (PostgreSQL + PostGIS).

Lee `DATABASE_URL` del archivo `.env` en la raíz del repositorio (o variable de entorno).
Tablas que escribe (solo las de Sebas según `docs/sdd/specs/sebas.md` y `contracts/db.sql`):
1. `zonas_amenaza`
2. `zonas_geometrias`
3. `costos_referencia`
4. `inmuebles`
5. `hogares`
6. `eventos_historicos`
7. `estaciones_lluvia`
8. `lecturas_lluvia`
9. `puntajes_riesgo`
10. `planes_zona`

Uso:
    python data/cargar.py                  # Idempotente (upsert + recarga segura sin borrar usuarios de Gianca)
    python data/cargar.py --reset-cascade  # Limpia con TRUNCATE CASCADE antes de cargar (solo BD fresca)
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from typing import Any

import pandas as pd

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

try:
    import psycopg
except ImportError as exc:
    raise SystemExit(
        "Falta instalar psycopg. Ejecuta: pip install 'psycopg[binary]>=3.2' python-dotenv"
    ) from exc

BASE_DIR = Path(__file__).resolve().parent
REPO_DIR = BASE_DIR.parent
RAW_DIR = BASE_DIR / "raw"
OUT_DIR = BASE_DIR / "out"


def _na(val: Any) -> Any:
    """Convierte NaN/NaT de pandas a None para PostgreSQL."""
    if val is None or pd.isna(val):
        return None
    if hasattr(val, "item"):
        return val.item()
    return val


def obtener_database_url() -> str:
    if load_dotenv is not None:
        load_dotenv(REPO_DIR / ".env")
    url = os.getenv("DATABASE_URL")
    if not url:
        raise SystemExit(
            "No se encontró DATABASE_URL en las variables de entorno ni en .env de la raíz."
        )
    return url


def cargar_todo(reset_cascade: bool = False) -> None:
    db_url = obtener_database_url()

    # Verificar que existan las salidas previas
    inm_path = OUT_DIR / "inmuebles_limpios.csv"
    puntajes_path = OUT_DIR / "puntajes_riesgo.json"
    planes_path = OUT_DIR / "planes_zona.json"
    for p in (inm_path, puntajes_path, planes_path):
        if not p.exists():
            raise SystemExit(f"Falta {p}. Ejecuta primero limpieza.py, modelo.py y plan.py.")

    with open(RAW_DIR / "zonas_amenaza.geojson", "r", encoding="utf-8") as f:
        geo = json.load(f)

    inm = pd.read_csv(inm_path)
    hog = pd.read_csv(RAW_DIR / "hogares.csv")
    evt = pd.read_csv(RAW_DIR / "eventos_historicos.csv")
    est = pd.read_csv(RAW_DIR / "estaciones_lluvia.csv")
    llu = pd.read_csv(RAW_DIR / "lluvia_horaria_sep2026.csv")
    cos = pd.read_csv(RAW_DIR / "costos_referencia.csv")
    puntajes = json.loads(puntajes_path.read_text(encoding="utf-8"))
    planes = json.loads(planes_path.read_text(encoding="utf-8"))

    # Preparar catálogo de zonas (14 zonas únicas) y geometrías (35 features)
    zonas_map: dict[str, dict[str, Any]] = {}
    geoms_rows: list[tuple[Any, ...]] = []
    for ft in geo["features"]:
        props = ft["properties"]
        zid = props["id_zona"]
        if zid not in zonas_map or props.get("nivel_amenaza") == "alta":
            zonas_map[zid] = {
                "id_zona": zid,
                "nombre_zona": props.get("nombre_zona"),
                "tipo_amenaza": props.get("tipo_amenaza"),
                "fuente": props.get("fuente"),
                "localidad": props.get("localidad"),
                "barrios": props.get("barrios"),
                "umbral_lluvia_mm_h": _na(props.get("umbral_lluvia_mm_h")),
                "nivel_amenaza": props.get("nivel_amenaza") or "alta",
            }
        geoms_rows.append((
            zid,
            props.get("elemento"),
            _na(props.get("nivel_amenaza")),
            json.dumps(ft["geometry"]),
        ))

    with psycopg.connect(db_url, autocommit=False) as conn:
        with conn.cursor() as cur:
            if reset_cascade:
                cur.execute(
                    """
                    TRUNCATE TABLE
                      planes_zona, puntajes_riesgo, lecturas_lluvia, estaciones_lluvia,
                      eventos_historicos, hogares, inmuebles, zonas_geometrias,
                      zonas_amenaza, costos_referencia
                    RESTART IDENTITY CASCADE;
                    """
                )
            else:
                # Borra tablas hoja sin FKs externas de Gianca para garantizar idempotencia limpia
                cur.execute("DELETE FROM planes_zona;")
                cur.execute("DELETE FROM puntajes_riesgo;")
                cur.execute("DELETE FROM lecturas_lluvia;")
                cur.execute("DELETE FROM estaciones_lluvia;")
                cur.execute("DELETE FROM eventos_historicos;")
                cur.execute("DELETE FROM zonas_geometrias;")

            # 1. zonas_amenaza
            cur.executemany(
                """
                INSERT INTO zonas_amenaza (
                  id_zona, nombre_zona, tipo_amenaza, fuente, localidad, barrios, umbral_lluvia_mm_h, nivel_amenaza
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id_zona) DO UPDATE SET
                  nombre_zona = EXCLUDED.nombre_zona,
                  tipo_amenaza = EXCLUDED.tipo_amenaza,
                  fuente = EXCLUDED.fuente,
                  localidad = EXCLUDED.localidad,
                  barrios = EXCLUDED.barrios,
                  umbral_lluvia_mm_h = EXCLUDED.umbral_lluvia_mm_h,
                  nivel_amenaza = EXCLUDED.nivel_amenaza;
                """,
                [
                    (
                        z["id_zona"], z["nombre_zona"], z["tipo_amenaza"], z["fuente"],
                        z["localidad"], z["barrios"], z["umbral_lluvia_mm_h"], z["nivel_amenaza"],
                    )
                    for z in zonas_map.values()
                ],
            )

            # 2. zonas_geometrias
            cur.executemany(
                """
                INSERT INTO zonas_geometrias (id_zona, elemento, nivel_amenaza, geom)
                VALUES (%s, %s, %s, ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326));
                """,
                geoms_rows,
            )

            # 3. costos_referencia
            cur.executemany(
                """
                INSERT INTO costos_referencia (intervencion, unidad, costo_referencia_cop)
                VALUES (%s, %s, %s)
                ON CONFLICT (intervencion) DO UPDATE SET
                  unidad = EXCLUDED.unidad,
                  costo_referencia_cop = EXCLUDED.costo_referencia_cop;
                """,
                [
                    (_na(r["intervencion"]), _na(r["unidad"]), _na(r["costo_referencia_cop"]))
                    for _, r in cos.iterrows()
                ],
            )

            # 4. inmuebles
            inm_rows = [
                (
                    _na(r["id_inmueble"]), _na(r["codigo_predial"]), _na(r["direccion_aprox"]),
                    _na(r["barrio"]), _na(r["localidad"]), _na(r["id_zona"]), _na(r["tipo_amenaza"]),
                    _na(r["fuente_amenaza"]), _na(r["nivel_amenaza"]), _na(r["distancia_cauce_m"]),
                    _na(r["distancia_vegetacion_m"]), _na(r["pendiente_terreno_pct"]), _na(r["uso"]),
                    _na(r["estrato"]), _na(r["tipo_ocupacion"]), _na(r["material_predominante"]),
                    _na(r["num_pisos"]), _na(r["anio_construccion_aprox"]), _na(r["estado_estructural"]),
                    _na(r["area_construida_m2"]), _na(r["tiene_alcantarillado"]), _na(r["tiene_muro_contencion"]),
                    _na(r["eventos_previos"]), _na(r["fecha_ultimo_evento"]), _na(r["num_hogares"]),
                    _na(r["num_personas"]), _na(r["menores_5"]), _na(r["adultos_mayores"]),
                    _na(r["personas_discapacidad"]), _na(r["avaluo_catastral_cop"]), _na(r["fecha_ultima_visita"]),
                    float(r["longitud"]), float(r["latitud"]),
                )
                for _, r in inm.iterrows()
            ]
            cur.executemany(
                """
                INSERT INTO inmuebles (
                  id_inmueble, codigo_predial, direccion_aprox, barrio, localidad, id_zona,
                  tipo_amenaza, fuente_amenaza, nivel_amenaza, distancia_cauce_m,
                  distancia_vegetacion_m, pendiente_terreno_pct, uso, estrato, tipo_ocupacion,
                  material_predominante, num_pisos, anio_construccion_aprox, estado_estructural,
                  area_construida_m2, tiene_alcantarillado, tiene_muro_contencion, eventos_previos,
                  fecha_ultimo_evento, num_hogares, num_personas, menores_5, adultos_mayores,
                  personas_discapacidad, avaluo_catastral_cop, fecha_ultima_visita, geom
                ) VALUES (
                  %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                  %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                  %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                  ST_SetSRID(ST_MakePoint(%s, %s), 4326)
                )
                ON CONFLICT (id_inmueble) DO UPDATE SET
                  barrio = EXCLUDED.barrio,
                  id_zona = EXCLUDED.id_zona,
                  nivel_amenaza = EXCLUDED.nivel_amenaza,
                  estado_estructural = EXCLUDED.estado_estructural,
                  material_predominante = EXCLUDED.material_predominante,
                  geom = EXCLUDED.geom;
                """,
                inm_rows,
            )

            # 5. hogares
            hog_rows = [
                (
                    _na(r["id_hogar"]), _na(r["id_inmueble"]), _na(r["num_personas"]),
                    _na(r["menores_5"]), _na(r["adultos_mayores"]), _na(r["personas_discapacidad"]),
                    _na(r["jefe_hogar_sexo"]), _na(r["jefe_hogar_rango_edad"]), _na(r["grupo_sisben"]),
                    _na(r["tenencia"]), _na(r["canal_contacto_preferido"]), _na(r["telefono_enmascarado"]),
                    bool(r["acepta_notificaciones"]),
                )
                for _, r in hog.iterrows()
            ]
            cur.executemany(
                """
                INSERT INTO hogares (
                  id_hogar, id_inmueble, num_personas, menores_5, adultos_mayores,
                  personas_discapacidad, jefe_hogar_sexo, jefe_hogar_rango_edad, grupo_sisben,
                  tenencia, canal_contacto_preferido, telefono_enmascarado, acepta_notificaciones
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id_hogar) DO UPDATE SET
                  id_inmueble = EXCLUDED.id_inmueble,
                  num_personas = EXCLUDED.num_personas,
                  grupo_sisben = EXCLUDED.grupo_sisben,
                  tenencia = EXCLUDED.tenencia,
                  acepta_notificaciones = EXCLUDED.acepta_notificaciones;
                """,
                hog_rows,
            )

            # 6. eventos_historicos
            evt_rows = [
                (
                    _na(r["id_evento"]), _na(r["fecha"]), _na(r["tipo_evento"]), _na(r["id_zona"]),
                    _na(r["barrio"]), _na(r["lluvia_mm_24h"]), _na(r["viviendas_afectadas"]),
                    _na(r["viviendas_destruidas"]), _na(r["personas_afectadas"]), _na(r["personas_heridas"]),
                    _na(r["atendido_por"]), float(r["longitud"]), float(r["latitud"]),
                )
                for _, r in evt.iterrows()
            ]
            cur.executemany(
                """
                INSERT INTO eventos_historicos (
                  id_evento, fecha, tipo_evento, id_zona, barrio, lluvia_mm_24h,
                  viviendas_afectadas, viviendas_destruidas, personas_afectadas,
                  personas_heridas, atendido_por, geom
                ) VALUES (
                  %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                  ST_SetSRID(ST_MakePoint(%s, %s), 4326)
                );
                """,
                evt_rows,
            )

            # 7. estaciones_lluvia
            est_rows = [
                (
                    _na(r["id_estacion"]),
                    _na(r["nombre"]),
                    [z.strip() for z in str(r["zonas_cubiertas"]).split(",") if z.strip()],
                    float(r["longitud"]),
                    float(r["latitud"]),
                )
                for _, r in est.iterrows()
            ]
            cur.executemany(
                """
                INSERT INTO estaciones_lluvia (id_estacion, nombre, zonas_cubiertas, geom)
                VALUES (%s, %s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326));
                """,
                est_rows,
            )

            # 8. lecturas_lluvia
            llu_rows = [
                (_na(r["id_estacion"]), _na(r["fecha_hora"]), float(r["lluvia_mm"]))
                for _, r in llu.iterrows()
            ]
            cur.executemany(
                """
                INSERT INTO lecturas_lluvia (id_estacion, fecha_hora, lluvia_mm)
                VALUES (%s, %s, %s);
                """,
                llu_rows,
            )

            # 9. puntajes_riesgo
            cur.executemany(
                """
                INSERT INTO puntajes_riesgo (
                  id_inmueble, puntaje, nivel, factores, alerta_construccion_nueva, version_modelo
                ) VALUES (%s, %s, %s, %s::jsonb, %s, %s);
                """,
                [
                    (
                        p["id_inmueble"], p["puntaje"], p["nivel"],
                        json.dumps(p["factores"], ensure_ascii=False),
                        p["alerta_construccion_nueva"], p["version_modelo"],
                    )
                    for p in puntajes
                ],
            )

            # 10. planes_zona
            cur.executemany(
                """
                INSERT INTO planes_zona (
                  id_zona, accion, descripcion, orden_prioridad, intervencion,
                  cantidad, costo_estimado_cop, inmuebles_objetivo, meta_reduccion_pct, indicador
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s);
                """,
                [
                    (
                        pl["id_zona"], pl["accion"], pl["descripcion"], pl["orden_prioridad"],
                        pl["intervencion"], pl["cantidad"], pl["costo_estimado_cop"],
                        pl["inmuebles_objetivo"], pl["meta_reduccion_pct"], pl["indicador"],
                    )
                    for pl in planes
                ],
            )

        conn.commit()

    print(
        f"Carga completada en Neon: {len(zonas_map)} zonas, {len(geoms_rows)} geometrías, "
        f"{len(inm_rows)} inmuebles, {len(hog_rows)} hogares, {len(evt_rows)} eventos, "
        f"{len(est_rows)} estaciones, {len(llu_rows)} lecturas, {len(puntajes)} puntajes, "
        f"{len(planes)} acciones de plan."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Carga idempotente a Neon para Territorio Previene.")
    parser.add_argument(
        "--reset-cascade",
        action="store_true",
        help="Ejecuta TRUNCATE CASCADE antes de insertar (solo si la BD está fresca).",
    )
    args = parser.parse_args()
    cargar_todo(reset_cascade=args.reset_cascade)


if __name__ == "__main__":
    main()
