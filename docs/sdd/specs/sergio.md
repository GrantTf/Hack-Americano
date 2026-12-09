# Spec · Sergio · API del mapa, capas QGIS, app Expo y doc de integración

- **Rama:** `sergio/mapa`
- **Carpetas tuyas:** `apps/api/src/mapa/**`, `apps/mobile/**`, `qgis/**`, `docs/integracion.md`
- **Lee primero:** `constitution.md`, `contracts/api.md` (sección Sergio y tipos), `contracts/roles-permisos.md`, `contracts/db.sql`
- **Importas, no editas:** `PrismaService`, `JwtAuthGuard`, `PermisosGuard` y `@Permisos()` de `apps/api/src/`; tipos, mocks y `crearCliente()` de `@territorio/shared` (la app usa ese cliente, sin `fetch` propio)
- **Estilo de la app:** sigue la skill `identidad-visual-territorio-previene` (tokens desde `@territorio/shared`, Nunito Sans).
- **Herramientas:** NestJS, PostGIS (`ST_AsGeoJSON`, `ST_MakeEnvelope`, `ST_Intersects`), QGIS, Expo, `react-native-maps`, `expo-notifications`, EAS Build

## Objetivo

Que la web y la app pinten el mapa de riesgo desde una API GeoJSON rápida y estándar, y que la app
reciba las alertas de la zona del usuario.

## Historias y criterios de aceptación

1. **Mapa de zonas.** `GET /mapa/zonas` devuelve los 35 elementos del GeoJSON (zonas y cauces) y valida en geojson.io.
2. **Mapa de inmuebles.** `GET /mapa/inmuebles` con token devuelve los 910 puntos en menos de 1 s; con `bbox` y filtros devuelve solo los que caen dentro. Sin token da 401; con ciudadano da 403 (requiere `inmuebles:leer`).
3. **Mapa público.** `GET /mapa/publico` devuelve solo polígonos con cifras agregadas; ningún punto de inmueble.
4. **Estaciones.** `GET /mapa/estaciones` incluye la lluvia de la última hora.
5. **Capas revisadas.** `qgis/proyecto.qgz` muestra zonas, cauces e inmuebles por nivel; `qgis/hallazgos.md` anota geometrías raras (inmuebles fuera de su zona, polígonos que se cruzan) y se las pasa a Sebas.
6. **App.** La app abre en Android y iOS. Se puede usar sin cuenta (elige zona, ve mapa y alertas) o iniciar sesión / registrarse como ciudadano. Un ciudadano vinculado ve "Mi hogar" con su nivel y qué hacer. Un funcionario que inicia sesión ve además los inmuebles en el mapa. En Android llega el push de la zona con la app cerrada.
7. **Doc de integración.** `docs/integracion.md`, máximo 3 páginas: catastro (`codigo_predial`), SISBÉN, POT, sistemas de emergencia, formatos (GeoJSON, API REST con OpenAPI), actualización de datos, canales de notificación y protección de datos.

## Tareas

### Día 1, mañana
- [ ] QGIS: cargar el GeoJSON y los CSV del zip, revisar geometrías, escribir `qgis/hallazgos.md`.
- [ ] `mapa/` en NestJS: `GET /mapa/zonas` leyendo primero `data/raw/zonas_amenaza.geojson` (solo lectura), así no esperas la carga a Neon.
- [ ] App: pantallas Inicio (elegir zona), Mapa, Alertas con `expo-router`, leyendo mocks.
- [ ] `app.json` con `googleServicesFile` y el plugin de `expo-notifications`; lanzar `eas build --profile development --platform android` (tarda, déjalo corriendo).

### Día 1, tarde
- [ ] Después del merge 1, pasar `/mapa/*` y `/zonas` a consultas PostGIS sobre Neon.
- [ ] Filtros y `bbox` en `/mapa/inmuebles`, con el guard de funcionario.
- [ ] `/mapa/estaciones` y `/mapa/publico`.
- [ ] App: mapa con zonas coloreadas; pedir permiso de notificaciones, `getDevicePushTokenAsync()` y `POST /dispositivos` (mock hasta que Gianca lo tenga).

### Día 2, mañana
- [ ] App: pantalla Alertas con `/publico/alertas`; probar push real con el endpoint de Gianca.
- [ ] App: login, registro de ciudadano y pantalla "Mi hogar" (`api.miHogar()`); mostrar u ocultar pantallas con `puede()`. Guardar el token con `expo-secure-store`.
- [ ] `docs/integracion.md`.
- [ ] Ensayar con Isa y Gianca: "simular lluvia" en la web → push en el celular.

## Fuera de alcance
Teselas vectoriales propias, push en iOS (necesita cuenta de Apple Developer), publicación en tiendas, administración de usuarios en la app.
