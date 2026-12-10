# Spec · Sebas · Análisis exploratorio, datos, modelo de riesgo y plan por zona

- **Rama:** `sebas/modelo`
- **Carpetas tuyas:** `data/**` (menos `data/raw/`, que es de solo lectura), `docs/plan-prevencion.md`
- **Lee primero:** `constitution.md`, `contracts/db.sql`, `contracts/risk-model.md`, el `README.md` y `diccionario_de_datos.csv` del zip
- **Herramientas:** Python 3.11+, pandas, geopandas, shapely, psycopg, Jupyter. Sin dependencias de Node: tu rama nunca toca `package.json` ni el lockfile.

## Objetivo

Convertir los datos del reto en datos limpios dentro de Neon, con un puntaje de riesgo explicado para
cada inmueble y un plan de prevención por zona que el jurado pueda defender.

## Tablas que escribes (y nadie más)

`zonas_amenaza`, `zonas_geometrias`, `inmuebles`, `hogares`, `eventos_historicos`, `estaciones_lluvia`,
`lecturas_lluvia`, `costos_referencia`, `puntajes_riesgo`, `planes_zona`. No cambias el esquema: si
necesitas una columna, pídela en `docs/sdd/cambios/`.

## Historias y criterios de aceptación

1. **Entender los datos.** `data/eda.ipynb` y `data/out/hallazgos_eda.md` con 5 hallazgos que justifican los pesos y sirven para el pitch.
2. **Datos limpios con trazabilidad.**
   - `data/out/inmuebles_limpios.csv` con 910 filas únicas.
   - Los 3 inmuebles con lat/lon invertidas corregidos y dentro del área (lat ≈ 10.9-11.05).
   - Los 6 barrios en MAYÚSCULAS con el mismo formato que los demás.
   - Vacíos de `estado_estructural` (22) y `material_predominante` (15) quedan nulos; el modelo los marca como imputados.
   - `data/out/reporte_limpieza.md` lista cada problema, cuántas filas tocó y qué se hizo.
3. **Puntaje explicable.**
   - Una fila por inmueble en `puntajes_riesgo`, con `factores` en la forma de `risk-model.md` y `texto` en español claro.
   - `data/out/resultados_modelo.csv` con id, puntaje, nivel y los 3 factores principales (entregable del reto).
   - Ningún nivel tiene más del 50 % de los inmuebles.
4. **Plan por zona.** Las 14 zonas con 2 a 4 acciones en `planes_zona`, en orden, con meta de reducción, indicador y costo desde `costos_referencia`. `docs/plan-prevencion.md` lo resume para el jurado.

## Tareas

### Día 1, mañana
- [x] `data/eda.ipynb` (máximo 1 h y media): distribución por tipo de amenaza y zona, vacíos, valores raros, relación entre `nivel_amenaza`, eventos históricos y lluvia, mapa rápido. Cerrar con `data/out/hallazgos_eda.md`.
- [x] `data/limpieza.py` → `data/out/` y `reporte_limpieza.md`. Revisar también lo que Sergio anote en `qgis/hallazgos.md`.
- [x] `data/cargar.py`: carga todo a Neon con `DATABASE_URL`. Idempotente: borra tus tablas y vuelve a cargar (reemplaza los datos de ejemplo del seed de Gianca). *(Corrido en Neon producción el 2026-12-09: 910 inmuebles, 1220 hogares, 910 puntajes, 52 acciones. Si cambias el modelo, vuelve a correrlo.)*

### Día 1, tarde
- [x] `data/modelo.py`: puntaje con los pesos de `risk-model.md`; escribe `puntajes_riesgo` y `resultados_modelo.csv`.
- [x] Revisar la distribución y ajustar pesos si hace falta (subir `version_modelo`).
- [x] 3 casos para la Mentoría 1: el inmueble más alto, uno medio y uno bajo, con su explicación.

### Día 2, mañana
- [ ] Ajustar el modelo con lo que diga la mentoría y volver a correrlo.
- [x] `data/plan.py`: reglas por zona (reubicar si puntaje ≥ 80 en amenaza alta sin mitigación posible; obra de mitigación si hay muchos inmuebles altos cerca del cauce o en ladera; vigilar construcciones nuevas de 2026; comunicar siempre). Calcula costo, meta e indicador.
- [x] `docs/plan-prevencion.md`.
- [x] Pasar a Gianca 3 cifras fuertes para el pitch.

### Entregables y ajustes (agregado 2026-12-09)
- [x] Subir los resultados al repo: `data/out/` está en `.gitignore`. Copiar a `docs/resultados/` `resultados_modelo.csv`, `resumen_modelo.md`, `hallazgos_eda.md`, `reporte_limpieza.md` y `planes_zona.csv` (el reto pide el archivo de resultados).
- [x] Tras la mentoría: subir `version_modelo`, correr `limpieza.py` → `modelo.py` → `plan.py` → `cargar.py` contra `local-equipo` y avisar a Gianca para recargar producción. *(Completado: `version_modelo` subido a `v2.1`, corridos `limpieza.py` → `modelo.py` → `plan.py` → `cargar.py` en Neon: 14 zonas, 910 inmuebles, 1220 hogares, 910 puntajes, 52 acciones de plan. Pendiente avisar a Gianca para recargar producción.)*
- [x] Opcional (hexágonos): agregar `celda_h3_r9` a `resultados_modelo.csv` y en `hallazgos_eda.md` una tabla de eventos por celda H3 res 8 (qué celdas concentran eventos); sirve para el pitch y para validar el factor `eventos_zona`.

### Mejoras (revisión 2026-12-09 noche)
- [ ] Validación del modelo en `docs/resultados/resumen_modelo.md`: comparar el puntaje promedio por zona con los eventos históricos de cada zona (por ejemplo, correlación de Spearman) y decir en una frase si el modelo ordena bien las zonas. Suma al criterio de calidad técnica (25 %).
- [ ] Sensibilidad de pesos: variar cada componente ±20 % y contar cuántos inmuebles cambian de nivel. Si son pocos, el modelo es estable; es un buen argumento para el jurado.
- [ ] Dejar en `docs/resultados/` el resumen de lo que dijo la mentoría y qué se cambió (o por qué no se cambió nada).

## Fuera de alcance
Machine learning, datos externos que no vengan en el zip.
