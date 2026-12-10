# Spec · Gianca · Hora 0, API base, notificaciones e integración

- **Rama:** `gianca/api`
- **Carpetas tuyas:** `apps/api/src/{auth,usuarios,inmuebles,planes,publico,notificaciones,alertas}/**` y todos los **archivos calientes** de `AGENTS.md`
- **Lee primero:** `constitution.md`, `contracts/db.sql`, `contracts/api.md`, `contracts/roles-permisos.md`
- **Rol extra:** integrador. Revisas los PR y haces los merge a `main`.

## Objetivo

Dejar en la hora 0 un repo donde las otras 3 personas puedan trabajar sin tocar nada compartido, y
construir la API base, las notificaciones y el deploy.

## Hora 0 · en `main`, antes de crear las ramas

Todo esto existe para que nadie más tenga que tocar archivos compartidos.

- [x] Monorepo pnpm: `apps/api` (`nest new`), `apps/web` (`create-next-app`, TypeScript, App Router, Tailwind), `apps/mobile` (`create-expo-app` con `expo-router`), `packages/shared`, `data/raw/` (el zip del reto descomprimido, de solo lectura), `qgis/`, `docs/sdd/` (esta carpeta), `docs/sdd/cambios/.gitkeep`.
- [x] Instalar de una vez todas las dependencias que piden los 4 specs:
  - api: `@nestjs/jwt @nestjs/passport passport passport-jwt bcrypt @nestjs/swagger prisma @prisma/client firebase-admin class-validator class-transformer`
  - web: `maplibre-gl react-map-gl`
  - mobile: `expo-notifications expo-device react-native-maps expo-location`
- [x] Neon: crear proyecto, aplicar `contracts/db.sql`, `prisma db pull`, `PrismaModule` global con `PrismaService`.
  > Hecho: proyecto Neon `falling-cherry-04163434` (Postgres 18 + PostGIS) con `db.sql` aplicado y los 8 usuarios semilla. `schema.prisma` se escribió a mano desde `db.sql` (no hizo falta `db pull`). La `DATABASE_URL` necesita `&ssl=true` al final.
  > Pendiente: cuando Sebas cargue los datos, correr `pnpm --filter api seed` para vincular a los ciudadanos con su hogar y crear los puntajes y planes de ejemplo.
  > Supuesto: `vercel.json` va en `apps/api/` y el cron es diario por el plan Hobby (ver `docs/sdd/cambios/`).
- [x] `app.module.ts` importando los 8 módulos: `AuthModule`, `UsuariosModule`, `InmueblesModule`, `PlanesModule`, `PublicoModule`, `NotificacionesModule`, `AlertasModule`, `MapaModule`. Cada uno con su carpeta, módulo y controlador vacío.
- [x] `auth/` mínimo: `JwtAuthGuard`, `PermisosGuard` y `@Permisos()` exportados (aunque el login venga después), para que Sergio los importe desde el primer momento.
- [x] `packages/shared/src/permisos.ts` con roles, permisos, `PERMISOS_POR_ROL` y `puede()` según `roles-permisos.md`.
- [x] `packages/shared/src/tipos.ts` con los tipos de `api.md` y `packages/shared/mocks/` con todos los archivos listados ahí.
- [x] `packages/shared/src/tema.ts`: tokens de la identidad visual (colores, tipografía, colores de nivel de riesgo) según la skill de identidad visual. Isa y Sergio los importan; nadie los copia.
- [x] `packages/shared/src/cliente.ts`: cliente HTTP tipado único para web y app (ver "Cliente compartido" en `api.md`). Una función por endpoint, todas devolviendo mock si `usarMock` es verdadero. Así Isa y Sergio no escriben su propio cliente.
- [x] `.env.example` completo: `DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `FIREBASE_SERVICE_ACCOUNT`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `TELEFONOS_PRUEBA`, `SEED_PASSWORD`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_USAR_MOCK`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_USAR_MOCK`.
- [x] `vercel.json` con el cron cada hora a `/api/alertas/revisar-lluvia`.
- [x] `CODEOWNERS` con la tabla de `AGENTS.md`. `AGENTS.md` y `CLAUDE.md` en la raíz.
- [x] Commit a `main`, crear y subir `gianca/api`, `sergio/mapa`, `isa/web`, `sebas/modelo`.

## Historias y criterios de aceptación

1. **Login y permisos.** Cada usuario semilla de `roles-permisos.md` inicia sesión. Sin token, `GET /inmuebles` da 401; con un ciudadano da 403; con un funcionario da 200. Solo el admin puede usar `/usuarios`.
1b. **Ciudadano.** `POST /auth/registro` crea un ciudadano; `GET /yo/hogar` de `ciudadana.esperanza@territorio.demo` devuelve solo la ficha de `HOG-00007`.
2. **Lista priorizada.** `GET /inmuebles?nivel=critico,alto&zona=ZI-04` devuelve solo esos, de mayor a menor puntaje, en menos de 1 s.
3. **Explicación.** `GET /inmuebles/:id` incluye `explicacion` leída de `puntajes_riesgo.factores`.
4. **Plan.** `GET /planes/:id_zona` suma costos y compara mitigar vs. reubicar.
5. **Vista pública.** `/publico/*` nunca devuelve ids, direcciones ni coordenadas de inmuebles; grupos de menos de 5 van en "otros".
6. **Push.** `POST /notificaciones/zona` llega a un Android suscrito al topic.
7. **Consentimiento.** `POST /notificaciones/hogar` a un hogar con `acepta_notificaciones = false` responde 409 y queda registrado.
8. **Lluvia.** `POST /alertas/simular` con lluvia sobre el umbral manda la alerta de la zona.

## Tareas

### Día 1, mañana
- [x] Login JWT (bcrypt, 8 h), `PermisosGuard` y seed de los 8 usuarios de `roles-permisos.md` (contraseña desde `SEED_PASSWORD`).
- [x] `/auth/registro`, `/yo`, `PATCH /yo`.
- [x] Seed de 20 filas de ejemplo en `puntajes_riesgo` y 3 en `planes_zona` (Sebas las reemplaza al cargar).
- [x] `GET /inmuebles` y `GET /inmuebles/:id`.
- [x] Merge 1 (revisar que cada PR solo toque las carpetas de su dueño). *(Las 4 ramas en `dev` sin conflictos; typecheck, tests y builds OK.)*

### Día 1, tarde
- [x] Filtros completos de `/inmuebles`.
- [x] `/publico/resumen`, `/publico/barrios`, `/publico/alertas` con la regla de 5.
- [x] `/yo/hogar` (con `que_hacer` según tipo de amenaza y nivel) y `/usuarios` para el admin.
- [x] Deploy en Vercel, variables cargadas, CORS para la web.
  > Hecho: https://territorio-previene-api.vercel.app/api (Swagger en `/api/docs`). Producción sale de `gianca/api`: cada push despliega solo. Variables: `DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `SEED_PASSWORD` y `FIREBASE_SERVICE_ACCOUNT`. CORS abierto por ahora: poner `CORS_ORIGIN` cuando la web esté desplegada.
- [x] Merge 2 y prueba de la demo base en el deploy. *(2026-12-09: `dev` → `main`, primer deploy desde `main`: API https://territorio-previene-api.vercel.app/api y web https://territorio-previene-web.vercel.app con datos reales de Neon.)*

### Día 2, mañana
- [x] `GET/PUT /planes/:id_zona`.
  > Supuesto: `comparacion.mitigar_cop` = suma de acciones `mitigar`; `reubicar_cop` = reubicar todas las viviendas alto + crítico de la zona al costo de referencia.
- [x] `notificaciones/`: `FirebaseService`, `/dispositivos`, `/notificaciones/zona`, `/notificaciones/hogar`, historial.
- [x] `alertas/`: revisar lluvia y simular.
  > Supuesto: `/alertas/simular` decide con la lluvia simulada contra el umbral y fuerza la alerta (sin el límite de una por hora) para que la demo sea predecible. Sin `FIREBASE_SERVICE_ACCOUNT` los push quedan `simulada`.
- [x] Si da tiempo: WhatsApp Cloud API al número de prueba.
  > Código listo; falta cargar `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` y `TELEFONOS_PRUEBA` en Vercel. Mientras tanto queda `simulada`.
- [x] Firebase: `FIREBASE_SERVICE_ACCOUNT` cargada en Vercel y probada contra FCM. Falta ver un push llegar a un Android (depende de la app de Sergio).
- [x] Swagger completo: los 20 endpoints con DTOs de entrada, tipos de respuesta y errores (`apps/api/src/comun/respuestas.ts`).
- [x] Merge 3. *(2026-12-09: `sergio/mapa` (squash), `sebas/modelo` y `gianca/api` en `dev`; typecheck, 18 tests y builds OK.)*

### Integración y despliegue (agregado 2026-12-09 tarde)
- [x] Historial limpio: sin coautoría de Claude en ningún commit (reescrito en las 6 ramas).
- [x] Flujo de ramas: ramas personales → `dev` → `main`. Primer deploy desde `main`.
- [x] Vercel: proyecto nuevo `territorio-previene-web` (raíz `apps/web`, rama de producción `main`) con `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_USAR_MOCK=0`; `CORS_ORIGIN` en la API con el dominio de la web.
- [x] `apps/api/vercel.json`: el `ignoreCommand` compara contra el último deploy (`VERCEL_GIT_PREVIOUS_SHA`), ya no cancela builds tras un merge.
- [x] Neon producción con los datos del reto (corrido `data/cargar.py`) y 3 ciudadanos semilla vinculados a su hogar.
- [x] Rama de Neon `local-equipo` (copia de producción) y `.env` de pruebas locales para el equipo, sin secretos de producción.
- [x] `data/requirements.txt` con `scikit-learn`.
- [x] Vercel: cambiar la rama de producción de `territorio-previene-api` de `gianca/api` a `main` (dashboard → Settings → Environments → Production). *(Cambiada y verificada 2026-12-09 16:52 hora Colombia.)*
- [x] Arreglar la línea `DATABASE_URL` del `.env` local (quedó pegado el texto de ejemplo).
- [x] Activar `h3_postgis` en Neon producción antes de desplegar `/mapa/hexagonos` de Sergio. *(Activada 2026-12-09, h3 4.2.3; `/mapa/hexagonos?res=8` responde en producción.)*
- [x] Recargar Neon producción cuando Sebas ajuste el modelo tras la mentoría. *(v2.1 solo cambia la etiqueta `version_modelo` y agrega `celda_h3_r9` al CSV; puntajes y planes idénticos a local-equipo, se actualizó `version_modelo` en producción.)*
- [ ] Rotar la llave de Firebase después del hackatón.

### Día 2, mediodía
- [ ] Merge final, deploy, ensayo de la ruta del pitch.

### Mejoras (revisión 2026-12-09 noche)
- [x] Límite de intentos propio, sin dependencias: login 10 cada 15 min y registro 5 por hora, por IP + correo, con 429 en el formato del contrato. *(En `dev`; pasa a `main` con el merge final.)*
- [ ] CORS: si falta `CORS_ORIGIN`, `main.ts` acepta cualquier origen (`origin: true`). Cambiar el valor por defecto a solo `localhost` para que un deploy sin la variable no quede abierto.
- [ ] CI mínima en GitHub Actions: `pnpm typecheck` y `pnpm --filter api test` en cada PR a `dev`, para que un merge roto no llegue a `main`.
- [ ] `tema.ts`: decidir si `riesgo.alto` pasa a `#C2410C` y `riesgo.bajo` a `#237A4B` (texto blanco pasa de 3.7:1 y 4.3:1 a más de 5:1, WCAG AA). Ver sección 3 de la skill de identidad visual.
- [ ] Guion del pitch de 5 min y slides con la sección 9 de la skill (portada, problema, demo, modelo, plan, privacidad, cierre).
- [ ] Plan B de la demo: video corto grabado de la ruta completa y la web con `NEXT_PUBLIC_USAR_MOCK=1` en local por si falla internet.

## Fuera de alcance
Recuperar contraseña, verificación real de identidad del ciudadano, multi-municipio.
