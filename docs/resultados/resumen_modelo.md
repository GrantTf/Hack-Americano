# Resumen del Modelo de Riesgo (v2.1) · Territorio Previene

**Inmuebles evaluados:** 910 · **Construcciones nuevas alertadas (2026 en amenaza alta/media):** 37

## 1. Distribución por nivel de riesgo

| Nivel | Rango | Inmuebles | % | Criterio (< 50 %) |
| --- | --- | ---: | ---: | :---: |
| `critico` | 80–100 | 35 | 3.8 % | OK |
| `alto` | 60–79 | 318 | 34.9 % | OK |
| `medio` | 40–59 | 438 | 48.1 % | OK |
| `bajo` | 0–39 | 119 | 13.1 % | OK |

- **Puntaje:** mín `15.29`, mediana `56.50`, media `55.61`, máx `90.67`.
- **Calibración `v2.1` sobre `risk-model.md`:** mantiene exactamente los pesos máximos 40 (Amenaza) + 35 (Física) + 25 (Social) = 100, aplicando normalización min-max 0–10 en `eventos_zona`, los 6 pts completos de protección faltante según tipo de amenaza, normalización al percentil 90 en `num_personas` (9) y `poblacion_sensible` (3) para evitar compresión por outliers, e indexación espacial H3 resolución 9 (`celda_h3_r9`) en `resultados_modelo.csv`.
- **Posición en la priorización (`posicion_prioridad`, 1 a 910):** orden por puntaje de mayor a menor; a igual puntaje va primero el de mayor vulnerabilidad social (población sensible, personas, SISBÉN, tenencia) y luego por `id_inmueble`, para que cada posición sea única y estable. Es el mismo orden de la lista priorizada en la API y el panel.

## 2. Validación probabilística (Regresión Logística, 5-fold CV)

- **Modelo:** Regresión Logística regularizada (L2, C=0.5, 5-fold CV)
- **Variable objetivo:** `eventos_previos >= 1` (tasa base = 0.700)
- **AUC-ROC (5-fold CV):** **0.679**
- **Brier Score (5-fold CV):** **0.192** (mejor que baseline nulo `0.210`)

| Variable | Coeficiente estandarizado (log-odds) |
| --- | ---: |
| `amenaza_alta` | +0.555 |
| `es_inundacion` | +0.155 |
| `sin_muro_desl` | +0.135 |
| `prox_riesgo` | +0.104 |
| `informal` | +0.100 |
| `sin_alcantarillado_inund` | +0.093 |
| `mat_precario` | +0.036 |
| `eventos_zona` | +0.035 |
| `es_deslizamiento` | -0.041 |
| `estado_malo` | -0.150 |
| `amenaza_media` | -0.187 |

## 3. Tres casos para Mentoría 1 (sin datos personales de hogares)

1. **Caso más alto (`INM-00291`, zona `ZI-05`):** puntaje **90.67/100** (`critico`), `P(evento ML) = 86.2 %`  
   - Componentes: Amenaza `37.56/40`, Física `29.0/35`, Social `24.11/25`.  
   - Explicación: _Riesgo crítico: amenaza alta de inundacion, zona con historial recurrente (15 eventos) y estructura en estado malo._
2. **Caso medio (`INM-00399`, zona `ZI-06`):** puntaje **56.47/100** (`medio`), `P(evento ML) = 72.1 %`  
   - Componentes: Amenaza `16.8/40`, Física `18.0/35`, Social `21.67/25`.  
   - Explicación: _Riesgo medio: amenaza media de inundacion, 10 personas expuestas en el inmueble y 2 personas de población sensible (menores, mayores o discapacidad)._
3. **Caso más bajo (`INM-00383`, zona `ZI-06`):** puntaje **15.29/100** (`bajo`), `P(evento ML) = 67.4 %`  
   - Componentes: Amenaza `7.4/40`, Física `4.0/35`, Social `3.89/25`.  
   - Explicación: _Riesgo bajo: amenaza baja de inundacion, 1 evento previo registrado y hogar en SISBÉN B._
