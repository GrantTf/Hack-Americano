# Proyecto QGIS · Territorio Previene

Guía rápida para armar y verificar `qgis/proyecto.qgz` usando los datos de solo lectura en `data/raw/`.

## 1. Orden de capas y simbología (Identidad UNGRD 2024)

1. **Mapa base:** XYZ Tiles → CartoDB Positron (`https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png`).
2. **`zonas_amenaza.geojson` (polígonos, `elemento = 'zona'`):**
   - CRS: `EPSG:4326`.
   - Simbología categorizada por `nivel_amenaza`:
     - `bajo`: `#2E8B57` (relleno 35 % opacidad, borde 100 %)
     - `medio`: `#E8A202` (relleno 35 % opacidad, borde 100 %)
     - `alto`: `#E4572E` (relleno 35 % opacidad, borde 100 %)
     - `critico`: `#B0122B` (relleno 35 % opacidad, borde 100 %)
3. **`zonas_amenaza.geojson` (cauces, `elemento = 'cauce'`):**
   - Línea azul institucional `#213362`, grosor `2.5 pt`.
4. **`inmuebles.csv` (capa de texto delimitado `lon`, `lat`, EPSG:4326):**
   - Categorizado por nivel de riesgo usando los mismos colores `riesgo.*`.
   - **Privacidad (Ley 1581):** no unir ni etiquetar con campos de `hogares.csv` en capturas públicas.
5. **`estaciones_lluvia.csv`:**
   - Marcador circular `#213362` con etiqueta `id_estacion`.

## 2. Validación rápida

```bash
python qgis/validar_capas.py
```

Guardar el proyecto configurado como `qgis/proyecto.qgz` y actualizar las cifras detectadas en `qgis/hallazgos.md` para Sebas.
