# Documento de Integración e Interoperabilidad · Territorio Previene

**Versión:** 1.0 · **Responsable:** Sergio (`sergio/mapa`) · **Alcance:** Arquitectura de integración con sistemas municipales y nacionales, estándares abiertos, actualización de datos, canales de notificación y protección de datos personales.

---

## 1. Visión de interoperabilidad

**Territorio Previene** está diseñado como una plataforma desacoplada basada en estándares abiertos (**API REST con OpenAPI 3 / Swagger en `/api/docs`**, **GeoJSON RFC 7946 en EPSG:4326** y **PostgreSQL + PostGIS**). Esto permite que una alcaldía integre la herramienta con sus fuentes oficiales sin reemplazar sus sistemas actuales ni crear dependencia de un proveedor único.

```
Fuentes institucionales                Territorio Previene                   Canales y usuarios
───────────────────────                ───────────────────                   ──────────────────
Catastro (codigo_predial) ──┐                                              ┌─► Panel Web (Next.js)
SISBÉN IV (grupo_sisben)  ──┼─► ETL / Carga (data/) ─► Neon + PostGIS ─────┼─► App Móvil (Expo)
POT / Amenazas (GeoJSON)  ──┤                          │                   ├─► Push (FCM)
IDEAM / Estaciones lluvia ──┘                          └─► API REST ───────┼─► WhatsApp / SMS
                                                           (OpenAPI 3)     └─► Sistemas 123 / UNGRD
```

---

## 2. Integración con sistemas institucionales

### 2.1 Catastro Multipropósito (`codigo_predial`)
- **Llave de cruce:** el campo `inmuebles.codigo_predial` actúa como identificador único para enlazar cada vivienda con la base catastral municipal o del IGAC.
- **Datos que aporta:** avalúo catastral (`avaluo_catastral_cop`), área construida (`area_construida_m2`), estrato, uso del suelo, dirección aproximada y geometría predial.
- **Beneficio operativo:** evita duplicar censos de campo, habilita la detección de construcciones nuevas (`anio_construccion_aprox = 2026`) en zonas de amenaza y facilita la estimación de costos de reubicación frente a mitigación.

### 2.2 SISBÉN IV (`grupo_sisben`)
- **Llave de cruce:** vínculo a nivel de hogar (`hogares.id_hogar` → `inmuebles.id_inmueble`) consumiendo únicamente la clasificación agregada `grupo_sisben` (`A`, `B`, `C`, `D` o `Sin encuesta`) y conteos demográficos (`menores_5`, `adultos_mayores`, `personas_discapacidad`).
- **Principio de minimización:** no se importan cédulas, ingresos detallados ni historias clínicas; solo las variables estrictamente necesarias para el componente de vulnerabilidad social del modelo de riesgo (25 puntos).

### 2.3 Plan de Ordenamiento Territorial (POT)
- **Integración espacial:** las tablas `zonas_amenaza` y `zonas_geometrias` (PostGIS, `SRID 4326`) almacenan los polígonos oficiales de amenaza por inundación, deslizamiento e incendio forestal, además de los cauces.
- **Compatibilidad SIG:** cualquier actualización cartográfica del POT (Shapefile, GeoPackage o WFS) se valida en QGIS (`qgis/proyecto.qgz`) y se ingesta a `zonas_geometrias` sin modificar el código de la API ni de las aplicaciones.

### 2.4 Sistemas de emergencia y gestión del riesgo (CMGRD, 123, UNGRD, IDEAM)
- **Monitoreo hidrometeorológico:** las tablas `estaciones_lluvia` y `lecturas_lluvia` reciben lecturas horarias (IDEAM, redes municipales o sensores IoT). El endpoint `POST /alertas/revisar-lluvia` (invocado por tarea programada) compara la lluvia de la última hora contra `umbral_lluvia_mm_h` y dispara alertas automáticas (máximo una por hora por zona).
- **Despacho y respuesta:** los endpoints GeoJSON (`/mapa/zonas`, `/mapa/inmuebles`, `/mapa/estaciones`) y la lista priorizada (`/inmuebles`) pueden consumirse desde salas de crisis (123 / CMGRD) o exportarse para planeación operativa de evacuación y visitas técnicas (`visitas_campo`).

---

## 3. Estándares, formatos y contratos de API

| Componente | Estándar / Formato | Detalle técnico |
| --- | --- | --- |
| Cartografía web y móvil | **GeoJSON (RFC 7946)** | Todas las rutas `/mapa/*` responden `FeatureCollection` en **EPSG:4326**. |
| Interfaz de servicios | **API REST + OpenAPI 3** | Documentación interactiva en `/api/docs`, JSON UTF-8, fechas **ISO 8601**. |
| Motor espacial | **PostgreSQL + PostGIS** | Consultas `ST_AsGeoJSON`, `ST_MakeEnvelope` y `ST_Intersects` con índices **GIST** (< 1 s para 910 inmuebles con soporte `bbox`). |
| Contratos compartidos | **TypeScript (`@territorio/shared`)** | Tipos únicos, matriz de permisos (`puede()`) y cliente HTTP compartido entre web y app. |
| Intercambio analítico | **CSV / JSONB** | Exportación de `resultados_modelo.csv` y explicación trazable en `puntajes_riesgo.factores`. |

---

## 4. Esquema de actualización de datos

| Fuente / Tabla | Frecuencia recomendada | Mecanismo de actualización |
| --- | --- | --- |
| `lecturas_lluvia` | **Cada 15–60 minutos** | Ingesta automática desde estaciones / API IDEAM + revisión horaria vía cron (`POST /alertas/revisar-lluvia`). |
| `visitas_campo` y `notificaciones` | **Tiempo real** | Registro directo desde la API y la app móvil con trazabilidad de usuario y fecha. |
| `puntajes_riesgo` y `planes_zona` | **Mensual o ante cambio de datos** | Re-ejecución versionada de `data/modelo.py` (`version_modelo`) y ajuste técnico en `PUT /planes/:id_zona`. |
| `inmuebles` y `hogares` (Catastro / SISBÉN) | **Trimestral / Semestral** | Proceso ETL validado (`data/limpieza.py`) con reporte de calidad. |
| `zonas_amenaza` y `zonas_geometrias` (POT) | **Anual o por decreto POT** | Validación topológica en QGIS (`qgis/validar_capas.py`) y carga a PostGIS. |

---

## 5. Canales de notificación y alertamiento

1. **Notificaciones push (Firebase Cloud Messaging — FCM):**
   - Canal principal para alertas tempranas por zona (suscripción a topics `zona-<id_zona>` vía `POST /dispositivos`).
   - Funciona incluso para usuarios **anónimos** en la app móvil, sin requerir registro de datos personales.
2. **WhatsApp Cloud API:**
   - Canal preferido para comunicación directa con hogares (`POST /notificaciones/hogar`) que otorgaron consentimiento explícito.
3. **SMS, llamada telefónica y visita presencial:**
   - Contemplados en `hogares.canal_contacto_preferido` para población sin acceso a internet o adulto mayor; en el prototipo se registran como `simulada` y en producción se conectan vía pasarela SMS/IVR o agenda de campo.
4. **Auditoría:** todo envío, simulación o bloqueo queda registrado en la tabla `notificaciones` con tipo, canal, motivo, estado y marca de tiempo.

---

## 6. Protección de datos personales (Ley 1581 de 2012)

El diseño incorpora privacidad desde el inicio (*privacy by design*):

- **Segregación estricta por roles y permisos:** el acceso se controla por permiso en el backend (`@Permisos(...)` + `PermisosGuard` con JWT de 8 h). Solo `funcionario` y `admin` poseen `inmuebles:leer` (`/inmuebles`, `/mapa/inmuebles`). Un `ciudadano` solo consulta su propio hogar mediante `GET /yo/hogar` tras vinculación verificada por un `admin`.
- **Regla de agregación pública (k-anonimato ≥ 5):** los endpoints `/publico/*` y `/mapa/publico` devuelven únicamente polígonos y cifras agregadas por zona o barrio con **mínimo 5 inmuebles por grupo**; grupos menores se fusionan en `"otros"` o se omiten. Nunca exponen identificadores, direcciones ni coordenadas individuales.
- **Consentimiento previo e informado:** ningún mensaje dirigido a un hogar se despacha si `acepta_notificaciones = false`; la API responde `409 Conflict` y deja traza `bloqueada_sin_consentimiento`.
- **Enmascaramiento y manejo de secretos:** `telefono_enmascarado` nunca se muestra completo ni se usa para envíos reales; credenciales y llaves residen exclusivamente en variables de entorno seguras y nunca en el repositorio.
