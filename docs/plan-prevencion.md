# Plan de Prevención y Mitigación por Zona · Territorio Previene

**Cobertura:** 14 zonas de amenaza · **910 inmuebles** · **4.560 personas** · **Modelo:** `v2.0` (scoring explicable 0–100 + validación Regresión Logística)

> **Privacidad (Ley 1581 de 2012):** Este plan opera exclusivamente a nivel de **zona** y cifras agregadas. No expone datos personales de hogares ni direcciones individuales.

---

## 1. Tres cifras fuertes para el pitch (para Gianca)

1. **Ahorro del 54.0 % frente a reubicar a ciegas:** El plan combinado para las 14 zonas (reubicar solo los **33 inmuebles críticos no mitigables en amenaza alta** + obras focalizadas de mitigación + vigilancia) cuesta **\$21.94 mil M COP**, frente a **\$47.66 mil M COP** que costaría reubicar los 353 inmuebles en riesgo alto y crítico.
2. **Expansión informal sin control en 2026:** **100 % de las 41 construcciones nuevas de 2026 son informales**, **37 (90.2 %)** están en zonas de amenaza alta o media y **30 (73.2 %) nunca han recibido visita técnica** —detectables hoy con una sola alerta en Territorio Previene.
3. **Protección con rostro humano y Ley 1581:** De **4.560 personas** en zona de amenaza, **1.381 (30.3 %)** son población sensible (menores de 5 años, adultos mayores y personas con discapacidad), y el **81.3 % de los hogares** ya autorizó recibir alertas tempranas antes de los picos de lluvia (Abr–Jun y Sep–Nov, que concentran el **78.6 %** de las emergencias históricas).

---

## 2. Criterios de decisión del plan (`data/plan.py`)

| Acción | Regla de activación por zona | Intervención base (`costos_referencia.csv`) |
| --- | --- | --- |
| `reubicar` | Inmuebles con **puntaje ≥ 80 en amenaza alta** (riesgo crítico no mitigable in situ). | Reubicación de vivienda (VIP/VIS) — \$135 M/vivienda |
| `mitigar` | Obras según amenaza y concentración de riesgo alto/crítico: canalización o limpieza de cauce (inundación), muro de contención o drenaje en ladera (deslizamiento), franja cortafuego (incendio). | Costos unitarios oficiales de `costos_referencia.csv` |
| `vigilar` | Construcciones nuevas 2026 en amenaza alta/media e inmuebles altos/críticos sin visita técnica. | Visita técnica de evaluación — \$350 mil/visita |
| `comunicar` | **Siempre activa** en las 14 zonas: alertas por umbral de lluvia + canal preferido respetando `acepta_notificaciones` (Ley 1581). | Operación institucional + app/FCM |

---

## 3. Resumen ejecutivo por zona (ordenadas por puntaje promedio)

| Zona | Nombre | Amenaza | Inm. | Puntaje prom. | Críticos | Altos | Nuevos 2026 | Acciones | Costo estimado |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `ZI-05` | Inundación Villa Paraíso - El Porvenir | inundacion | 85 | 60.8 | 7 | 42 | 3 | 4 | \$4.81 mil M |
| `ZI-07` | Inundación ribereña Las Garzas | inundacion | 60 | 58.9 | 3 | 27 | 3 | 4 | \$3.22 mil M |
| `ZD-04` | Ladera Nueva Vida - El Mirador | deslizamiento | 70 | 58.6 | 3 | 28 | 3 | 4 | \$631.9 M |
| `ZI-01` | Inundación San Isidro - La Esperanza | inundacion | 95 | 58.5 | 6 | 40 | 3 | 4 | \$5.13 mil M |
| `ZD-01` | Ladera Alto Bonito | deslizamiento | 70 | 57.7 | 6 | 21 | 4 | 4 | \$1.12 mil M |
| `ZI-04` | Inundación Los Almendros - Brisas del Sur | inundacion | 90 | 56.4 | 1 | 36 | 2 | 4 | \$3.38 mil M |
| `ZD-03` | Ladera Los Pinos - La Colina | deslizamiento | 80 | 55.9 | 2 | 29 | 3 | 4 | \$580.0 M |
| `ZD-02` | Ladera Loma Verde | deslizamiento | 75 | 55.3 | 4 | 24 | 5 | 4 | \$889.1 M |
| `ZD-05` | Ladera Las Palmas | deslizamiento | 45 | 54.9 | 1 | 16 | 3 | 4 | \$315.9 M |
| `ZI-02` | Inundación El Carmen - El Centro | inundacion | 55 | 53.2 | 2 | 12 | 2 | 4 | \$293.7 M |
| `ZI-06` | Inundación Puerto Nuevo | inundacion | 45 | 52.0 | 0 | 14 | 2 | 3 | \$1.51 mil M |
| `ZI-03` | Inundación Santa Inés - San Rafael | inundacion | 50 | 51.4 | 0 | 13 | 2 | 3 | \$24.8 M |
| `ZF-01` | Cobertura vegetal Villa Linda | incendio forestal | 50 | 51.3 | 0 | 13 | 1 | 3 | \$15.6 M |
| `ZF-02` | Cobertura vegetal Humedal Norte | incendio forestal | 40 | 41.1 | 0 | 3 | 1 | 3 | \$14.2 M |

- **Inversión total estimada (52 acciones en 14 zonas):** **\$21.94 mil M COP** (Mitigación: \$17.45 mil M · Reubicación crítica: \$4.46 mil M).

---

## 4. Detalle de acciones por zona

### `ZI-05` — Inundación Villa Paraíso - El Porvenir (puntaje prom. 60.8/100, 493 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`6`) — Reubicación prioritaria de 6 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de inundacion.  
   - **Costo estimado:** \$810.0 M · **Meta reducción:** 17.6 % · **Indicador:** 100 % de los 6 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Obra de control de inundaciones (canalización de cauce)* (`222`) — Canalización y control hidráulico en 222 m de cauce para proteger 37 inmuebles en riesgo alto/crítico a menos de 90 m del cuerpo de agua.  
   - **Costo estimado:** \$4.00 mil M · **Meta reducción:** 32.0 % · **Indicador:** 222 m intervenidos y reducción ≥ 32 % de eventos de desbordamiento en ZI-05.
3. **VIGILAR** · *Visita técnica de evaluación* (`18`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 18 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$6.3 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 18 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 20 mm/h) y comunicación focalizada a 101 de 125 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (101) notificados en < 15 min ante alerta de ZI-05.

### `ZI-07` — Inundación ribereña Las Garzas (puntaje prom. 58.9/100, 284 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`3`) — Reubicación prioritaria de 3 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de inundacion.  
   - **Costo estimado:** \$405.0 M · **Meta reducción:** 12.5 % · **Indicador:** 100 % de los 3 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Obra de control de inundaciones (canalización de cauce)* (`156`) — Canalización y control hidráulico en 156 m de cauce para proteger 26 inmuebles en riesgo alto/crítico a menos de 90 m del cuerpo de agua.  
   - **Costo estimado:** \$2.81 mil M · **Meta reducción:** 32.0 % · **Indicador:** 156 m intervenidos y reducción ≥ 32 % de eventos de desbordamiento en ZI-07.
3. **VIGILAR** · *Visita técnica de evaluación* (`14`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 14 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$4.9 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 14 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 40 mm/h) y comunicación focalizada a 66 de 76 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (66) notificados en < 15 min ante alerta de ZI-07.

### `ZD-04` — Ladera Nueva Vida - El Mirador (puntaje prom. 58.6/100, 370 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`2`) — Reubicación prioritaria de 2 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de deslizamiento.  
   - **Costo estimado:** \$270.0 M · **Meta reducción:** 7.1 % · **Indicador:** 100 % de los 2 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Muro de contención en ladera* (`112`) — Construcción de 112 m lineales de muro de contención en ladera crítica para estabilizar taludes que afectan a 28 inmuebles sin protección.  
   - **Costo estimado:** \$358.4 M · **Meta reducción:** 30.0 % · **Indicador:** 112 m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido.
3. **VIGILAR** · *Visita técnica de evaluación* (`10`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 10 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$3.5 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 10 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 30 mm/h) y comunicación focalizada a 80 de 96 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (80) notificados en < 15 min ante alerta de ZD-04.

### `ZI-01` — Inundación San Isidro - La Esperanza (puntaje prom. 58.5/100, 497 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`6`) — Reubicación prioritaria de 6 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de inundacion.  
   - **Costo estimado:** \$810.0 M · **Meta reducción:** 15.8 % · **Indicador:** 100 % de los 6 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Obra de control de inundaciones (canalización de cauce)* (`240`) — Canalización y control hidráulico en 240 m de cauce para proteger 40 inmuebles en riesgo alto/crítico a menos de 90 m del cuerpo de agua.  
   - **Costo estimado:** \$4.32 mil M · **Meta reducción:** 32.0 % · **Indicador:** 240 m intervenidos y reducción ≥ 32 % de eventos de desbordamiento en ZI-01.
3. **VIGILAR** · *Visita técnica de evaluación* (`11`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 11 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$3.9 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 11 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 25 mm/h) y comunicación focalizada a 106 de 131 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (106) notificados en < 15 min ante alerta de ZI-01.

### `ZD-01` — Ladera Alto Bonito (puntaje prom. 57.7/100, 360 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`6`) — Reubicación prioritaria de 6 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de deslizamiento.  
   - **Costo estimado:** \$810.0 M · **Meta reducción:** 21.4 % · **Indicador:** 100 % de los 6 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Muro de contención en ladera* (`96`) — Construcción de 96 m lineales de muro de contención en ladera crítica para estabilizar taludes que afectan a 24 inmuebles sin protección.  
   - **Costo estimado:** \$307.2 M · **Meta reducción:** 30.0 % · **Indicador:** 96 m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido.
3. **VIGILAR** · *Visita técnica de evaluación* (`9`) — Inspección técnica y control urbano a 4 construcción(es) nueva(s) de 2026 en amenaza alta/media y 9 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$3.1 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 9 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 35 mm/h) y comunicación focalizada a 74 de 94 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (74) notificados en < 15 min ante alerta de ZD-01.

### `ZI-04` — Inundación Los Almendros - Brisas del Sur (puntaje prom. 56.4/100, 462 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`1`) — Reubicación prioritaria de 1 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de inundacion.  
   - **Costo estimado:** \$135.0 M · **Meta reducción:** 2.8 % · **Indicador:** 100 % de los 1 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Obra de control de inundaciones (canalización de cauce)* (`180`) — Canalización y control hidráulico en 180 m de cauce para proteger 30 inmuebles en riesgo alto/crítico a menos de 90 m del cuerpo de agua.  
   - **Costo estimado:** \$3.24 mil M · **Meta reducción:** 32.0 % · **Indicador:** 180 m intervenidos y reducción ≥ 32 % de eventos de desbordamiento en ZI-04.
3. **VIGILAR** · *Visita técnica de evaluación* (`12`) — Inspección técnica y control urbano a 2 construcción(es) nueva(s) de 2026 en amenaza alta/media y 12 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$4.2 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 12 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 20 mm/h) y comunicación focalizada a 96 de 122 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (96) notificados en < 15 min ante alerta de ZI-04.

### `ZD-03` — Ladera Los Pinos - La Colina (puntaje prom. 55.9/100, 369 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`2`) — Reubicación prioritaria de 2 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de deslizamiento.  
   - **Costo estimado:** \$270.0 M · **Meta reducción:** 6.2 % · **Indicador:** 100 % de los 2 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Muro de contención en ladera* (`96`) — Construcción de 96 m lineales de muro de contención en ladera crítica para estabilizar taludes que afectan a 24 inmuebles sin protección.  
   - **Costo estimado:** \$307.2 M · **Meta reducción:** 30.0 % · **Indicador:** 96 m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido.
3. **VIGILAR** · *Visita técnica de evaluación* (`8`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 8 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$2.8 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 8 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 30 mm/h) y comunicación focalizada a 88 de 108 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (88) notificados en < 15 min ante alerta de ZD-03.

### `ZD-02` — Ladera Loma Verde (puntaje prom. 55.3/100, 342 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`4`) — Reubicación prioritaria de 4 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de deslizamiento.  
   - **Costo estimado:** \$540.0 M · **Meta reducción:** 13.3 % · **Indicador:** 100 % de los 4 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Muro de contención en ladera* (`108`) — Construcción de 108 m lineales de muro de contención en ladera crítica para estabilizar taludes que afectan a 27 inmuebles sin protección.  
   - **Costo estimado:** \$345.6 M · **Meta reducción:** 30.0 % · **Indicador:** 108 m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido.
3. **VIGILAR** · *Visita técnica de evaluación* (`10`) — Inspección técnica y control urbano a 5 construcción(es) nueva(s) de 2026 en amenaza alta/media y 10 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$3.5 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 10 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 35 mm/h) y comunicación focalizada a 79 de 99 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (79) notificados en < 15 min ante alerta de ZD-02.

### `ZD-05` — Ladera Las Palmas (puntaje prom. 54.9/100, 191 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`1`) — Reubicación prioritaria de 1 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de deslizamiento.  
   - **Costo estimado:** \$135.0 M · **Meta reducción:** 5.6 % · **Indicador:** 100 % de los 1 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Muro de contención en ladera* (`56`) — Construcción de 56 m lineales de muro de contención en ladera crítica para estabilizar taludes que afectan a 14 inmuebles sin protección.  
   - **Costo estimado:** \$179.2 M · **Meta reducción:** 30.0 % · **Indicador:** 56 m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido.
3. **VIGILAR** · *Visita técnica de evaluación* (`5`) — Inspección técnica y control urbano a 3 construcción(es) nueva(s) de 2026 en amenaza alta/media y 5 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$1.8 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 5 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 35 mm/h) y comunicación focalizada a 41 de 56 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (41) notificados en < 15 min ante alerta de ZD-05.

### `ZI-02` — Inundación El Carmen - El Centro (puntaje prom. 53.2/100, 254 personas)
1. **REUBICAR** · *Reubicación de vivienda (VIP/VIS)* (`2`) — Reubicación prioritaria de 2 inmueble(s) en riesgo crítico (puntaje ≥ 80) ubicados en polígono de amenaza alta de inundacion.  
   - **Costo estimado:** \$270.0 M · **Meta reducción:** 9.1 % · **Indicador:** 100 % de los 2 hogares críticos reubicados y predios liberados de uso residencial.
2. **MITIGAR** · *Limpieza y mantenimiento de cauce* (`180`) — Limpieza preventiva, retiro de sedimentos y mantenimiento de 180 m de cauce antes de las temporadas de lluvia (Abr–Jun y Sep–Nov).  
   - **Costo estimado:** \$21.6 M · **Meta reducción:** 20.0 % · **Indicador:** 180 m intervenidos y reducción ≥ 20 % de eventos de desbordamiento en ZI-02.
3. **VIGILAR** · *Visita técnica de evaluación* (`6`) — Inspección técnica y control urbano a 2 construcción(es) nueva(s) de 2026 en amenaza alta/media y 6 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$2.1 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 6 visitas técnicas registradas en app de campo en 60 días.
4. **COMUNICAR** — Alertas tempranas por zona (umbral 30 mm/h) y comunicación focalizada a 54 de 68 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (54) notificados en < 15 min ante alerta de ZI-02.

### `ZI-06` — Inundación Puerto Nuevo (puntaje prom. 52.0/100, 243 personas)
1. **MITIGAR** · *Obra de control de inundaciones (canalización de cauce)* (`84`) — Canalización y control hidráulico en 84 m de cauce para proteger 14 inmuebles en riesgo alto/crítico a menos de 90 m del cuerpo de agua.  
   - **Costo estimado:** \$1.51 mil M · **Meta reducción:** 32.0 % · **Indicador:** 84 m intervenidos y reducción ≥ 32 % de eventos de desbordamiento en ZI-06.
2. **VIGILAR** · *Visita técnica de evaluación* (`4`) — Inspección técnica y control urbano a 2 construcción(es) nueva(s) de 2026 en amenaza alta/media y 4 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$1.4 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 4 visitas técnicas registradas en app de campo en 60 días.
3. **COMUNICAR** — Alertas tempranas por zona (umbral 25 mm/h) y comunicación focalizada a 52 de 59 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (52) notificados en < 15 min ante alerta de ZI-06.

### `ZI-03` — Inundación Santa Inés - San Rafael (puntaje prom. 51.4/100, 265 personas)
1. **MITIGAR** · *Limpieza y mantenimiento de cauce* (`195`) — Limpieza preventiva, retiro de sedimentos y mantenimiento de 195 m de cauce antes de las temporadas de lluvia (Abr–Jun y Sep–Nov).  
   - **Costo estimado:** \$23.4 M · **Meta reducción:** 20.0 % · **Indicador:** 195 m intervenidos y reducción ≥ 20 % de eventos de desbordamiento en ZI-03.
2. **VIGILAR** · *Visita técnica de evaluación* (`4`) — Inspección técnica y control urbano a 2 construcción(es) nueva(s) de 2026 en amenaza alta/media y 4 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$1.4 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 4 visitas técnicas registradas en app de campo en 60 días.
3. **COMUNICAR** — Alertas tempranas por zona (umbral 30 mm/h) y comunicación focalizada a 52 de 68 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (52) notificados en < 15 min ante alerta de ZI-03.

### `ZF-01` — Cobertura vegetal Villa Linda (puntaje prom. 51.3/100, 231 personas)
1. **MITIGAR** · *Franja cortafuego y limpieza de vegetación* (`3`) — Implementación y mantenimiento de 3 ha de franja cortafuego y remoción de material combustible en el borde urbano-vegetal que protege 26 inmuebles.  
   - **Costo estimado:** \$13.5 M · **Meta reducción:** 28.0 % · **Indicador:** 3 ha de franja cortafuego activa durante temporada seca (Ene–Mar y Jul–Ago).
2. **VIGILAR** · *Visita técnica de evaluación* (`6`) — Inspección técnica y control urbano a 1 construcción(es) nueva(s) de 2026 en amenaza alta/media y 6 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$2.1 M · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 6 visitas técnicas registradas en app de campo en 60 días.
3. **COMUNICAR** — Alertas tempranas por zona y comunicación focalizada a 55 de 67 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (55) notificados en < 15 min ante alerta de ZF-01.

### `ZF-02` — Cobertura vegetal Humedal Norte (puntaje prom. 41.1/100, 199 personas)
1. **MITIGAR** · *Franja cortafuego y limpieza de vegetación* (`3`) — Implementación y mantenimiento de 3 ha de franja cortafuego y remoción de material combustible en el borde urbano-vegetal que protege 12 inmuebles.  
   - **Costo estimado:** \$13.5 M · **Meta reducción:** 28.0 % · **Indicador:** 3 ha de franja cortafuego activa durante temporada seca (Ene–Mar y Jul–Ago).
2. **VIGILAR** · *Visita técnica de evaluación* (`2`) — Inspección técnica y control urbano a 1 construcción(es) nueva(s) de 2026 en amenaza alta/media y 2 inmueble(s) en riesgo alto/crítico sin visita previa.  
   - **Costo estimado:** \$700.000 · **Meta reducción:** 10.0 % · **Indicador:** 100 % de las 2 visitas técnicas registradas en app de campo en 60 días.
3. **COMUNICAR** — Alertas tempranas por zona y comunicación focalizada a 48 de 51 hogares con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in.  
   - **Costo estimado:** Costo operativo interno (\$0 obra) · **Meta reducción:** 12.0 % · **Indicador:** ≥ 85 % de hogares con opt-in (48) notificados en < 15 min ante alerta de ZF-02.
