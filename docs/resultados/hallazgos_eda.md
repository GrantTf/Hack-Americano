# Hallazgos del Análisis Exploratorio de Datos (EDA) · Territorio Previene

**Fuente:** `data/raw/` (datos sintéticos del reto, sin modificar) · **Notebook reproducible:** `data/eda.ipynb`  
**Alcance:** 910 inmuebles únicos (915 filas crudas), 1.220 hogares, 4.560 personas, 14 zonas de amenaza, 140 eventos históricos (2015–2026), 4 estaciones pluviométricas y 2.880 lecturas horarias (septiembre 2026).

> **Cumplimiento Ley 1581 de 2012:** Todas las cifras de este documento son agregadas (mínimo 22 inmuebles por barrio y 40 por zona). No se exponen datos personales ni registros individuales de hogares o inmuebles.

---

## Resumen de auditoría de calidad (insumo para `data/limpieza.py`)

| Problema detectado | Cantidad | Tratamiento definido para limpieza |
| --- | ---: | --- |
| Filas duplicadas exactas en `inmuebles.csv` | 5 | Eliminar conservando el primer registro → **910 inmuebles únicos** |
| Coordenadas `latitud`/`longitud` invertidas | 3 | Intercambiar lat/lon; todos quedan dentro del área (lat 10.92–11.05, lon -74.86 a -74.77) |
| Barrios escritos en MAYÚSCULAS | 6 | Normalizar a formato título consistente (26 valores crudos → **21 barrios únicos**, todos ≥ 22 inmuebles) |
| Vacíos en `estado_estructural` | 22 (2.4 %) | Conservar como `NULL` en BD; imputar en `modelo.py` marcando `imputado: true` |
| Vacíos en `material_predominante` | 15 (1.6 %) | Conservar como `NULL` en BD; imputar en `modelo.py` marcando `imputado: true` |
| Nulos estructurales verificados (100 % consistentes) | — | `codigo_predial` y `avaluo_catastral_cop` nulos solo en ocupación `Informal` (380); `distancia_cauce_m` solo en inundación (480); `distancia_vegetacion_m` solo en incendio (90); `tiene_muro_contencion` solo en deslizamiento (340); `fecha_ultimo_evento` nulo solo cuando `eventos_previos = 0` (273). |
| Integridad `inmuebles` ↔ `hogares` | 0 errores | 1.220 hogares en 887 inmuebles residenciales/mixtos (sumas de personas y población sensible 100 % exactas); los 23 inmuebles sin hogar son exactamente los 23 de uso `Comercial`. |

---

## 5 hallazgos clave (para el pitch y para justificar los pesos de `risk-model.md`)

### 1. La amenaza física dispara la recurrencia de emergencias, pero no explica sola el riesgo
- En zonas de amenaza **alta** (362 inmuebles), el **87.6 %** ya sufrió al menos un evento previo (promedio **2.18 eventos**; en inundación alta sube al **89.6 %**), frente al **56.9 %** en amenaza media y **62.3 %** en baja.
- Las variables geométricas separan claramente la exposición: en inundación alta la distancia media al cauce es **44.0 m** (rango 0–90 m) frente a **138.3 m** en media y **266.8 m** en baja (`r = -0.19` con `eventos_previos`); en deslizamiento alta la pendiente media es **38.7 %** frente a **28.2 %** en media y **19.2 %** en baja (`r = +0.16`).
- **Por qué justifica los pesos:** Confirma que **Amenaza (40 pts)** debe ser el componente de mayor peso (`nivel_amenaza` + cercanía/pendiente + historial zonal), pero el hecho de que más de la mitad de los inmuebles en amenaza media/baja también hayan registrado eventos demuestra que el riesgo real exige sumar vulnerabilidad física y social.

### 2. La informalidad multiplica la fragilidad estructural y concentra el 100 % de las construcciones nuevas de 2026
- El **41.8 %** del parque inmobiliario (380 de 910) es de ocupación **Informal** (sin código predial ni avalúo catastral).
- Mientras el **73.2 %** de los inmuebles formales están construidos en bloque/concreto y solo el **27.9 %** presenta mal estado estructural, entre los informales el **41.1 %** está en **estado estructural Malo** y solo el **26.6 %** es de bloque/concreto (predominan materiales recuperados, madera y bahareque).
- **Dato clave para el pitch:** Las **41 construcciones nuevas detectadas en 2026** son **100 % informales**; **90.2 % (37 de 41)** se levantaron en zonas de amenaza **alta (21) o media (16)**, y **73.2 % (30 de 41) nunca han recibido visita técnica**.
- **Por qué justifica los pesos:** Sustenta el bloque de **Vulnerabilidad física (35 pts)** —especialmente `estado_estructural` (10), `material_predominante` (8) y `tipo_ocupacion` (5)— y la alerta prioritaria `alerta_construccion_nueva` para inspección preventiva.

### 3. Existe una brecha crítica de infraestructura de protección en zonas expuestas
- En las 5 zonas de **deslizamiento** (340 inmuebles), el **81.5 % (277)** carece de muro de contención; estos inmuebles acumulan un **31 % más de eventos previos promedio** que quienes sí cuentan con muro (1.52 vs. 1.16 eventos).
- En las 7 zonas de **inundación** (480 inmuebles), el **25.0 % (120)** no tiene alcantarillado y registra una mayor tasa de afectación histórica (**80.0 %** con eventos previos vs. **74.7 %** con alcantarillado).
- **Por qué justifica los pesos:** Respalda los **6 puntos de protección física** (alcantarillado en inundación y muro de contención en deslizamiento) y demuestra por qué el plan por zona debe priorizar obras de mitigación (muros, drenaje, limpieza/canalización de cauces) antes que solo reubicación.

### 4. Alta vulnerabilidad social concentrada y necesidad de canales inclusivos bajo Ley 1581
- En los 910 inmuebles habitan **4.560 personas** distribuidas en **1.220 hogares**, de las cuales **1.381 (30.3 %)** corresponden a población altamente sensible (**865 menores de 5 años**, **431 adultos mayores** y **85 personas con discapacidad**).
- El **70.3 % de los hogares (858 de 1.220)** pertenece a **SISBÉN A (30.6 %)** o **B (39.8 %)**, y el **36.6 % (446)** habita bajo *Posesión sin título*.
- En comunicación preventiva, el **81.3 % (992 hogares)** acepta notificaciones (siendo **WhatsApp** el canal preferido por el 53.6 %), mientras un **18.7 % (228 hogares)** **no autoriza notificaciones personales** —lo que hace obligatorio respetar `acepta_notificaciones` y complementar con alertas generales por zona y visitas presenciales.
- **Por qué justifica los pesos:** Fundamenta el componente de **Vulnerabilidad social y exposición (25 pts)** (`menores_5 + adultos_mayores + personas_discapacidad` = 10, `num_personas` = 8, `grupo_sisben` = 4, `tenencia` = 3).

### 5. Estacionalidad bimodal y alerta temprana accionable con focos territoriales claros
- Los **140 eventos históricos (2015–2026)** se concentran en **dos temporadas de lluvia**: abril–junio (57 eventos, 40.7 %) y septiembre–noviembre (53 eventos, 37.9 %), agrupando el **78.6 % de todas las emergencias en 6 meses**.
- Durante septiembre 2026, las 4 estaciones registraron picos de hasta **47.0 mm/h** (`EST-04`), superando los umbrales de alerta en **10 de las 12 zonas hidro-geológicas** (destacan `ZI-06` con 5 horas ≥ 25 mm/h, y `ZI-01`, `ZI-04` y `ZI-05` con 3 horas sobre umbral).
- **Focos territoriales prioritarios:**
  - *Inundación:* `ZI-05` lidera en historial (15 eventos, 107 viviendas afectadas, 10 destruidas, 493 personas), junto con `ZI-01` (58 inmuebles en amenaza alta, 497 personas, 174 sensibles) y `ZI-04` (51 en alta, 462 personas).
  - *Deslizamiento:* `ZD-03` (80 inmuebles, 98 viviendas afectadas), `ZD-04` (12 eventos, 370 personas) y `ZD-01` (20 en alta, 115 sensibles).
  - *Incendio forestal:* `ZF-01` concentra 14 eventos y 10 viviendas destruidas (junto con `ZF-02` con 12 viviendas destruidas en solo 5 eventos de alta severidad).
- **Por qué justifica los pesos:** Valida incorporar los **eventos históricos por zona (10 pts)** en el componente de amenaza y demuestra el valor operativo del sistema de alerta temprana conectado a los umbrales de lluvia por zona.

---

## Nota exploratoria sobre ML (insumo para la decisión del modelo)

- **K-means exploratorio (K = 2..6):** El coeficiente de silueta máximo es **0.184 en K = 4**, lo cual confirma que el riesgo en el territorio es un **gradiente continuo** y no grupos discretos bien separados. K-means sirve en el EDA para identificar **4 arquetipos útiles de política pública**:
  1. *Construcciones nuevas informales 2026* (n = 41; 100 % informales, materiales precarios, 73 % sin visita).
  2. *Alta densidad y vulnerabilidad social crítica* (n = 168; promedio 9.4 personas y 3.4 sensibles por inmueble, SISBÉN A/B).
  3. *Fragilidad física e informalidad consolidada* (n = 287; 89 % informales, peor estado estructural y materiales precarios).
  4. *Vivienda formal consolidada en zona expuesta* (n = 414; 91 % formales en bloque/concreto, pero expuestas a amenaza y eventos).
- **Implicación para modelado probabilístico:** La variable `eventos_previos > 0` correlaciona con variables de **amenaza** y **falta de protección**, pero tiene correlación casi nula con variables de **vulnerabilidad social** (porque la ocurrencia de una lluvia/deslizamiento depende del sitio, mientras que el *daño humano* depende de la vulnerabilidad física y social). Por tanto, un modelo probabilístico (Regresión Logística regularizada sobre `eventos_previos > 0`) es ideal para **estimar la probabilidad de ocurrencia (amenaza/exposición) y validar pesos**, complementando el puntaje integral 0–100 de `risk-model.md`.

---

## Concentración espacial de eventos históricos por hexágono H3 (resolución 8)

Para validar espacialmente el factor `eventos_zona` (0–10 pts) del modelo sin depender únicamente de los límites administrativos de los polígonos, se indexaron los **140 eventos históricos (2015–2026)** sobre la malla hexagonal **H3 resolución 8** (~0.74 km² por celda):

- Los 140 eventos se distribuyen en **38 celdas H3 res 8**, pero la concentración es marcada: las **12 celdas con ≥ 5 eventos** (31.6 % de las celdas) agrupan **89 emergencias (63.6 % del total)**, y el **top 10** concentra **79 eventos (56.4 %)**.
- La celda líder (`88662209ebfffff`, 14 eventos) coincide exactamente con la zona de solapamiento multi-amenaza **`ZD-04` + `ZI-05`** (deslizamiento + inundación) identificada en la revisión QGIS (`qgis/hallazgos.md`), y el resto del top 12 corresponde directamente a las zonas de mayor recurrencia histórica (`ZD-01`, `ZD-02`, `ZD-03`, `ZF-01`, `ZD-05`, `ZI-01`, `ZI-04`, `ZF-02`, `ZI-02`, `ZI-05`), validando el peso de `eventos_zona` en `data/modelo.py`.

| Celda H3 (res 8) | Eventos | % del total | Zonas asociadas | Viviendas afectadas | Viviendas destruidas | Personas afectadas |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| `88662209ebfffff` | 14 | 10.0 % | `ZD-04, ZI-05` | 64 | 2 | 243 |
| `8866220955fffff` | 10 | 7.1 % | `ZD-01` | 88 | 7 | 323 |
| `8866220911fffff` | 9 | 6.4 % | `ZD-02` | 66 | 8 | 266 |
| `8866220937fffff` | 8 | 5.7 % | `ZD-03` | 57 | 4 | 253 |
| `88662246d7fffff` | 8 | 5.7 % | `ZF-01` | 51 | 6 | 205 |
| `8866220915fffff` | 7 | 5.0 % | `ZD-05` | 36 | 4 | 125 |
| `88662246d1fffff` | 6 | 4.3 % | `ZF-01` | 37 | 4 | 129 |
| `8866220801fffff` | 6 | 4.3 % | `ZI-01, ZI-03` | 24 | 1 | 114 |
| `88662209c9fffff` | 6 | 4.3 % | `ZI-04` | 27 | 3 | 109 |
| `8866225697fffff` | 5 | 3.6 % | `ZF-02` | 75 | 12 | 292 |
| `8866220845fffff` | 5 | 3.6 % | `ZI-02` | 28 | 3 | 112 |
| `88662246dbfffff` | 5 | 3.6 % | `ZI-05` | 25 | 3 | 99 |
| *Resto (26 celdas con 1–4 eventos)* | *51* | *36.4 %* | *Otras celdas* | *335* | *25* | *1.305* |

> **Nota H3 en entregables:** Cada inmueble en `resultados_modelo.csv` incorpora además su índice **`celda_h3_r9`** (resolución 9, ~0.11 km²) para agregaciones territoriales en mapa sin exponer ubicaciones exactas de hogares.
