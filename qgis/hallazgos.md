# Hallazgos de revisión geoespacial (QGIS)

- **Responsable:** Sergio (`sergio/mapa`)
- **Destinatario:** Sebas (`sebas/modelo` · `data/limpieza.py`)
- **CRS objetivo:** `EPSG:4326` (WGS 84)
- **Extensión geográfica real:** `lat ∈ [10.94, 11.05]`, `lon ∈ [-74.86, -74.77]` (Barranquilla)
- **Proyecto QGIS:** `qgis/proyecto.qgz` generado y validado con QGIS 3.44.16 (`qgis/generar_proyecto.py`).

## 1. Resumen de capas en `qgis/proyecto.qgz`

| Capa | Archivo origen (`data/raw/`) | Registros / Elementos | Simbología (identidad UNGRD 2024) |
| --- | --- | --- | --- |
| Mapa base | CartoDB Positron (XYZ) | — | Mapa claro para contraste |
| Zonas de amenaza | `zonas_amenaza.geojson` (`Polygon`/`MultiPolygon`) | **28 polígonos** (14 zonas: `ZI-01..07`, `ZD-01..05`, `ZF-01..02`) | Relleno `riesgo.*` al 35 %, borde al 100 % |
| Cauces | `zonas_amenaza.geojson` (`LineString`) | **7 cauces** (total GeoJSON: **35 features**) | Línea `#213362` (azul marca), ancho 0.9 mm |
| Inmuebles | `inmuebles.csv` (`longitud`, `latitud`) | **915 filas crudas** (910 únicos tras deduplicación) | Puntos categorizados por `nivel_amenaza` (`riesgo.*`) |
| Estaciones de lluvia | `estaciones_lluvia.csv` (`longitud`, `latitud`) | **4 estaciones** | Triángulo `#213362` con borde `#FFCD00` |

## 2. Hallazgos detectados para `data/limpieza.py` (Sebas)

| Categoría | Cantidad detectada | IDs / Zonas afectadas | Acción recomendada para Sebas |
| --- | --- | --- | --- |
| **Inmuebles fuera del polígono de su `id_zona`** | **157** (de 915 filas) | Muestra: `INM-00015 (ZI-01)`, `INM-00043 (ZI-01)`, `INM-00050 (ZI-01)`, `INM-00053 (ZI-01)`, `INM-00065 (ZI-01)`, `INM-00067 (ZI-01)`, `INM-00069 (ZI-01)`, `INM-00073 (ZI-01)`, `INM-00075 (ZI-01)`, `INM-00093 (ZI-01)` | Verificar si son puntos en zona de amortiguamiento/borde o si requieren reasignación espacial con `sjoin`; documentar en `reporte_limpieza.md` |
| **Solapamientos entre polígonos de distintas zonas** | **2 pares** (4 cruces entre polígonos de alta/media) | `ZI-04 <-> ZD-04`, `ZI-05 <-> ZD-04` | Tenerlo en cuenta para evitar doble asignación si se cruzan por geometría; mantener `id_zona` explícito del inmueble como fuente de verdad |
| **Coordenadas `latitud`/`longitud` invertidas** | **3** | `INM-00067` (`-74.773531, 10.963104`), `INM-00142` (`-74.779526, 10.983567`), `INM-00259` (`-74.817184, 10.941408`) | Intercambiar `latitud` ↔ `longitud` cuando `latitud < 0` y `longitud > 0` antes de construir `ST_Point(lon, lat)` |
| **Filas duplicadas por `id_inmueble`** | **5** (915 → 910) | `INM-00033`, `INM-00122`, `INM-00210`, `INM-00307`, `INM-00739` | Deduplicar conservando el registro más completo / reciente y documentar en `reporte_limpieza.md` |
| Geometrías inválidas en `zonas_amenaza.geojson` | **0** (28/28 válidas en GEOS) | Ninguna | No requiere `ST_MakeValid` |
| Coordenadas nulas o `id_zona` inexistente en `inmuebles.csv` | **0** | Ninguno | Sin acción requerida |

> Nota de privacidad (Ley 1581): este reporte contiene únicamente identificadores técnicos (`id_inmueble`) y coordenadas geográficas para depuración espacial; no incluye datos personales de `hogares.csv`.
