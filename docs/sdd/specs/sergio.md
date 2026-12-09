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
- [x] QGIS: cargar el GeoJSON y los CSV del zip, revisar geometrías, escribir `qgis/hallazgos.md`. *(Generado `qgis/proyecto.qgz` con QGIS 3.44.16 y hallazgos topológicos completos en `qgis/hallazgos.md`: 35 features válidas, 2 cruces entre zonas, 5 inmuebles duplicados, 3 con lat/lon invertidas y 157 fuera del polígono de su `id_zona`.)*
- [x] `mapa/` en NestJS: `GET /mapa/zonas` leyendo primero `data/raw/zonas_amenaza.geojson` (solo lectura), así no esperas la carga a Neon.
- [x] App: pantallas Inicio (elegir zona), Mapa, Alertas con `expo-router`, leyendo mocks.
- [ ] `app.json` con `googleServicesFile` y el plugin de `expo-notifications`; lanzar `eas build --profile development --platform android` (tarda, déjalo corriendo). *(`app.json` y `eas.json` configurados; falta copiar `google-services.json` de Firebase y ejecutar `eas build` en una máquina con Node/EAS CLI.)*

### Día 1, tarde
- [x] Después del merge 1, pasar `/mapa/*` y `/zonas` a consultas PostGIS sobre Neon.
- [x] Filtros y `bbox` en `/mapa/inmuebles`, con el guard de funcionario.
- [x] `/mapa/estaciones` y `/mapa/publico`.
- [x] App: mapa con zonas coloreadas; pedir permiso de notificaciones, `getDevicePushTokenAsync()` y `POST /dispositivos` (mock hasta que Gianca lo tenga).

### Día 2, mañana
- [x] App: pantalla Alertas con `/publico/alertas`; probar push real con el endpoint de Gianca. *(Pantalla y registro FCM implementados; prueba real en dispositivo Android pendiente tras `eas build` y deploy de Gianca.)*
- [x] App: login, registro de ciudadano y pantalla "Mi hogar" (`api.miHogar()`); mostrar u ocultar pantallas con `puede()`. Guardar el token con `expo-secure-store`.
- [x] `docs/integracion.md`.
- [ ] Ensayar con Isa y Gianca: "simular lluvia" en la web → push en el celular.

> Supuesto: Los imports de `apps/api/src/mapa/` asumen las rutas de Hora 0 de Gianca (`../prisma/prisma.service`, `../auth/jwt-auth.guard`, `../auth/permisos.guard`, `../auth/permisos.decorator`) y los símbolos exportados en `@territorio/shared` (`crearCliente`, `puede`, `tema`, `Rol`, `Permiso`, `Nivel`, `TipoAmenaza`, `Zona`, `Alerta`, `Explicacion`).
> Supuesto: En este entorno no se cuenta con `google-services.json` de Firebase ni con los despliegues de Gianca/Isa, por lo que `eas build` y el ensayo push con la web quedan listos para ejecutarse al integrar las ramas. `pnpm -r typecheck` y `pnpm --filter api test` pasan en verde.

## Fuera de alcance
Teselas vectoriales propias, push en iOS (necesita cuenta de Apple Developer), publicación en tiendas, administración de usuarios en la app.
