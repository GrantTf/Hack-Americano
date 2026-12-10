# Documento de Integración e Interoperabilidad · Territorio Previene

**Versión:** 1.1 · **Responsable:** Sergio (`sergio/mapa`) · **Alcance:** Arquitectura de integración con sistemas municipales y nacionales, estándares abiertos (GeoJSON, H3, OpenAPI 3), actualización de datos, canales de notificación y protección de datos personales (Ley 1581 de 2012).

---

## 1. Visión de interoperabilidad

**Territorio Previene** está diseñado como una plataforma desacoplada basada en estándares abiertos (**API REST con OpenAPI 3 / Swagger en `/api/docs`**, **GeoJSON RFC 7946 en EPSG:4326**, **índice hexagonal H3** y **PostgreSQL + PostGIS**). Esto permite a cualquier alcaldía integrar la herramienta con sus sistemas vigentes sin reemplazarlos ni crear dependencia de un proveedor único.

```
Fuentes institucionales                Territorio Previene                       Canales y consumidores
───────────────────────                ───────────────────                       ──────────────────────
Catastro (codigo_predial) ──┐                                                  ┌─► Panel Web (Next.js + MapLibre)
SISBÉN IV (grupo_sisben)  ──┼─► ETL (data/) ─► Neon (PostGIS + h3_postgis) ────┼─► App Móvil (Expo + RN Maps)
POT / Amenazas (GeoJSON)  ──┤                          │                       ├─► Push por zona (FCM)
IDEAM / Estaciones lluvia ──┘                          └─► API REST ───────────┼─► WhatsApp Cloud / SMS
                                                           (OpenAPI 3)         └─► Salas de crisis (123 / CMGRD)
```

---

## 2. Integración con sistemas institucionales

### 2.1 Catastro Multipropósito (`codigo_predial`)
- **Llave de cruce:** `inmuebles.codigo_predial` enlaza cada vivienda con el catastro municipal o del IGAC.
- **Atributos consumidos:** avalúo catastral (`avaluo_catastral_cop`), área construida (`area_construida_m2`), estrato, uso del suelo, dirección aproximada y geometría predial.
- **Valor operativo:** evita censos duplicados, detecta construcciones nuevas (`anio_construccion_aprox = 2026`, marca `alerta_construccion_nueva`) en zonas de amenaza y sustenta la comparación de costos **mitigar vs. reubicar**.

### 2.2 SISBÉN IV (`grupo_sisben`)
- **Llave de cruce:** vínculo a nivel de hogar (`hogares.id_hogar` → `inmuebles.id_inmueble`), consumiendo solo la clasificación agregada `grupo_sisben` (`A`, `B`, `C`, `D` o `Sin encuesta`) y conteos demográficos (`menores_5`, `adultos_mayores`, `personas_discapacidad`).
- **Principio de minimización:** no se almacenan cédulas, ingresos detallados ni historias clínicas; únicamente las variables necesarias para el componente de vulnerabilidad social del modelo de riesgo (25 puntos).

### 2.3 Plan de Ordenamiento Territorial (POT)
- **Integración espacial:** `zonas_amenaza` y `zonas_geometrias` (`SRID 4326`) almacenan los polígonos oficiales de amenaza por inundación, deslizamiento e incendio forestal, además de los cauces.
- **Flujo SIG:** cualquier actualización cartográfica del POT (Shapefile, GeoPackage, GeoJSON o WFS) se valida topológicamente en QGIS (`qgis/proyecto.qgz` y `qgis/validar_capas.py`) y se carga a PostGIS sin modificar el código de la API ni de las aplicaciones.

### 2.4 Sistemas de emergencia y monitoreo (CMGRD, 123, UNGRD, IDEAM)
- **Monitoreo hidrometeorológico:** `estaciones_lluvia` y `lecturas_lluvia` reciben lecturas horarias (IDEAM, redes locales o sensores IoT). La tarea programada en Vercel Cron invoca `GET /alertas/revisar-lluvia` (`Authorization: Bearer <CRON_SECRET>`) para comparar la lluvia de la última hora contra `umbral_lluvia_mm_h` y emitir alertas (máximo una por hora por zona); además existe `POST /alertas/simular` para simulacros y pruebas.
- **Despacho y respuesta:** los endpoints GeoJSON (`/mapa/zonas`, `/mapa/inmuebles`, `/mapa/estaciones`, `/mapa/hexagonos` y `/mapa/hexagonos/:celda/vecinos`) y la lista priorizada (`/inmuebles`) permiten a salas 123 y CMGRD ubicar inmediatamente los sectores y hogares vecinos a un evento (`h3_grid_disk`) y registrar inspecciones (`visitas_campo`).

---

## 3. Estándares, formatos y contratos de API

| Componente | Estándar / Formato | Detalle técnico |
| --- | --- | --- |
| Cartografía web y móvil | **GeoJSON (RFC 7946)** | Todas las rutas `/mapa/*` devuelven `FeatureCollection` en **EPSG:4326**. |
| Grilla espacial multi-escala | **H3 (`h3_postgis`)** | Agrupación con `h3_lat_lng_to_cell`, contornos con `h3_cell_to_boundary_geometry` y vecindad con `h3_grid_disk` (`res=8` ~0,74 km² público; `res=9` ~0,10 km² funcionario). |
| Interfaz de servicios | **API REST + OpenAPI 3** | Documentación Swagger interactiva en `/api/docs`, JSON UTF-8 y fechas **ISO 8601**. |
| Motor espacial | **PostgreSQL + PostGIS** | Consultas `ST_AsGeoJSON`, `ST_MakeEnvelope` y `ST_Intersects` con índices **GIST** (< 1 s para 910 inmuebles con `bbox`). |
| Contratos compartidos | **TypeScript (`@territorio/shared`)** | Tipos únicos, matriz de permisos (`puede()`) y cliente HTTP compartido entre web y app. |
| Intercambio analítico | **CSV / JSONB** | Exportación de `resultados_modelo.csv` y trazabilidad de factores en `puntajes_riesgo.factores`. |

---

## 4. Esquema de actualización de datos

| Fuente / Tabla | Frecuencia recomendada | Mecanismo de actualización |
| --- | --- | --- |
| `lecturas_lluvia` | **Cada 15–60 min** | Ingesta desde estaciones / API IDEAM + revisión automática por cron (`GET /alertas/revisar-lluvia`). |
| `visitas_campo` y `notificaciones` | **Tiempo real** | Registro directo desde la API y la app móvil con usuario y marca de tiempo. |
| `puntajes_riesgo` y `planes_zona` | **Mensual o ante cambio de datos** | Re-ejecución versionada de `data/modelo.py` (`version_modelo`) y ajuste vía `PUT /planes/:id_zona`. |
| `inmuebles` y `hogares` (Catastro / SISBÉN) | **Trimestral / Semestral** | ETL validado (`data/limpieza.py`) con reporte de calidad y hallazgos QGIS. |
| `zonas_amenaza` y `zonas_geometrias` (POT) | **Anual o por decreto POT** | Validación topológica en QGIS (`qgis/proyecto.qgz`) y carga a PostGIS. |

---

## 5. Canales de notificación y alertamiento

1. **Notificaciones push (Firebase Cloud Messaging — FCM):** canal principal para alertas tempranas por zona (topics `zona-<id_zona>` vía `POST /dispositivos`). Funciona incluso para usuarios **anónimos** en Android sin recolectar datos personales.
2. **WhatsApp Cloud API:** canal preferido para avisos directos a hogares (`POST /notificaciones/hogar`) que otorgaron consentimiento explícito; en demo solo envía a `TELEFONOS_PRUEBA`.
3. **SMS, llamada telefónica y visita presencial:** contemplados en `hogares.canal_contacto_preferido` para población sin internet o adultos mayores; en el prototipo quedan auditados como `simulada` y en producción se conectan a pasarelas SMS/IVR o agenda de campo.
4. **Auditoría:** todo envío, simulación o bloqueo se registra en `notificaciones` con tipo, canal, motivo, estado y fecha.

---

## 6. Protección de datos personales (Ley 1581 de 2012)

- **Control por permisos en backend:** todas las rutas sensibles se protegen con `@Permisos(...)` + `PermisosGuard` (JWT de 8 h). Solo `funcionario` y `admin` tienen `inmuebles:leer` (`/inmuebles`, `/mapa/inmuebles` y hexágonos `res=9`). Un `ciudadano` solo consulta su propia vivienda en `GET /yo/hogar` tras vinculación verificada por un `admin`.
- **Agregación pública (k-anonimato ≥ 5):** `/publico/*`, `/mapa/publico` y `/mapa/hexagonos?res=8` devuelven únicamente polígonos o celdas con **mínimo 5 inmuebles**; los grupos o celdas menores se fusionan en `"otros"` o se omiten, evitando reidentificación individual.
- **Consentimiento previo e informado:** ningún mensaje directo a un hogar sale si `acepta_notificaciones = false`; la API responde `409 Conflict` y registra `bloqueada_sin_consentimiento`.
- **Enmascaramiento y secretos:** `telefono_enmascarado` nunca se expone completo ni se usa para envíos reales; llaves y archivos sensibles (`google-services.json`, `.env`) permanecen fuera del repositorio.
