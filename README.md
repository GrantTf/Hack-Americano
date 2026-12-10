# GeoVigía · Gestión Preventiva del Riesgo Territorial

> **Proyecto de la UNGRD** (Unidad Nacional para la Gestión del Riesgo de Desastres · **Ley 1523 de 2012** · Privacidad **Ley 1581 de 2012**)  
> Hackatón Territorios Inteligentes · Reto Prevención del Riesgo

**GeoVigía** es una plataforma web y móvil para que la alcaldía, el Consejo Municipal de Gestión del Riesgo (CMGRD) y la ciudadanía identifiquen **qué zonas e inmuebles están en riesgo, por qué y qué medidas preventivas priorizar** antes de que ocurra un desastre.

---

## Qué hace GeoVigía

1. **Limpieza y trazabilidad de datos (`data/limpieza.py`)**: trata duplicados, coordenadas `lat`/`lon` invertidas, barrios inconsistentes y vacíos conservando trazabilidad (`imputado: true`).
2. **Modelo explicable de riesgo 0–100 (`data/modelo.py`, v2.1)**: combina **Amenaza (40 pts)**, **Vulnerabilidad física (35 pts)** y **Vulnerabilidad social y exposición (25 pts: personas, menores <5, adultos mayores, discapacidad, SISBÉN y tenencia)**, validado con Regresión Logística (5-fold CV). Cada inmueble muestra el desglose exacto de factores que subieron su puntaje.
3. **Mapas interactivos (Web y App)**: MapLibre con polígonos de zonas de amenaza, líneas de cauces, inmuebles coloreados por nivel de riesgo y capa de **hexágonos H3** (`res 8` público con mínimo 5 inmuebles por Ley 1581; `res 9` operativo para funcionarios).
4. **Planes de prevención por zona alineados al Marco Estratégico UNGRD (`/panel/zonas/[id]`)**:
   - Clasifica cada acción en sus ejes oficiales: *Conocimiento (`vigilar`)*, *Reducción · Intervención correctiva (`mitigar`)*, *Reducción · Reasentamiento (`reubicar`)*, *Reducción · Protección financiera (Mitigar vs. Reubicar)* y *Manejo de desastres (`comunicar`)*.
   - **Editor amigable** con etiquetas claras, vista previa en COP, metas en % e indicadores.
   - **Descarga en PDF** lista para presentar al CMGRD.
   - **Impacto antes/después** con selector por zona y exportación CSV (`GET /publico/impacto.csv`).
5. **IA local QVAC (sugiere, nunca decide sola)**:
   - **Triaje de reportes ciudadanos** con foto y GPS en `/admin/reportes`.
   - **Informe ejecutivo global** sobre focos prioritarios, patrón de eventos y acciones recomendadas.
   - **Borrador de plan ajustado a cada zona** basado en el Marco Estratégico UNGRD, población vulnerable, construcciones nuevas 2026 y relación costo-beneficio.
6. **Reportes ciudadanos y alertas push prioritarias (App Android/iOS + Web)**:
   - Ciudadanos pueden **reportar emergencias con foto y GPS sin iniciar sesión** (protegido contra spam), o desde la pestaña **Alertas** si ya iniciaron sesión.
   - Tanto **administradores** como **funcionarios** revisan reportes y alertas propuestas en `/admin/reportes` y deciden si emiten la **alerta push FCM** a los celulares suscritos a esa zona.

---

## Roles y privacidad (Ley 1581 de 2012)

| Rol | Qué puede hacer |
| --- | --- |
| **Ciudadano / Público** | Consultar cifras agregadas (mín. 5 inmuebles por grupo), mapa público, barrios, impacto del plan, alertas por zona, enviar reportes con foto/GPS y vincular *Mi hogar* con cuenta. |
| **Funcionario** | Todo lo anterior + Panel operativo con inmuebles individuales y explicación de riesgo, mapa H3 `res 9`, edición y descarga PDF de planes por zona, **Reportes IA** y decisión/envío de alertas push. |
| **Administrador** | Todo lo anterior + Gestión de usuarios, roles y aprobación de solicitudes de vínculo de hogar (`/admin/usuarios`). |

---

## Capturas de pantalla

*(Guarda las capturas en `docs/capturas/` con estos nombres para que se muestren automáticamente aquí.)*

| Vista Web | App Móvil (GeoVigía) |
| --- | --- |
| ![Inicio público web](docs/capturas/web-inicio.png) | ![Inicio móvil](docs/capturas/app-inicio.png) |
| ![Panel de riesgo y mapa](docs/capturas/web-panel-mapa.png) | ![Mapa móvil](docs/capturas/app-mapa.png) |
| ![Plan de zona y editor](docs/capturas/web-plan-zona.png) | ![Alertas y reportar](docs/capturas/app-alertas-reportar.png) |
| ![Reportes IA QVAC](docs/capturas/web-reportes-ia.png) | ![Notificación push](docs/capturas/app-push.png) |

---

## Estructura del monorepo (pnpm + Turborepo)

| Carpeta | Descripción | Dueño | Rama |
| --- | --- | --- | --- |
| `apps/api` | NestJS + Prisma (Neon/PostGIS + H3), JWT, QVAC, FCM, Swagger en `/api/docs` | Gianca (`mapa/`: Sergio) | `gianca/api` |
| `apps/web` | Next.js (App Router, Tailwind, MapLibre, exportación PDF) | Isa | `isa/web` |
| `apps/mobile` | Expo (Android/iOS, expo-router, MapLibre WebView, FCM push) | Sergio | `sergio/mapa` |
| `packages/shared` | Tipos, cliente HTTP, permisos, tema UNGRD y mocks | Gianca | `gianca/api` |
| `data/` | Python: EDA, limpieza, modelo de riesgo v2.1, plan por zona y carga a Neon | Sebas | `sebas/modelo` |
| `qgis/` | Capas QGIS | Sergio | `sergio/mapa` |
| `docs/` | SDD, contratos, resultados del modelo y `plan-prevencion.md` | Equipo | — |

---

## Arranque local

```bash
corepack enable            # usa la versión de pnpm definida en package.json
pnpm install               # genera Prisma y compila packages/shared
cp .env.example .env       # completa las variables de entorno

pnpm dev:api               # http://localhost:3000/api/salud · Swagger en /api/docs
pnpm dev:web               # http://localhost:3001
pnpm dev:mobile            # Expo (push reales requieren development build / APK EAS)
pnpm typecheck             # verifica TypeScript en todo el monorepo
```

## Base de datos (Neon / PostGIS + H3)

1. Crear el proyecto en Neon y copiar `DATABASE_URL`.
2. Aplicar el esquema: `psql "$DATABASE_URL" -f docs/sdd/contracts/db.sql`.
3. Verificar Prisma: `pnpm --filter api prisma db pull` y `pnpm --filter api prisma generate`.
4. Cargar datos limpios, puntajes y planes: `python data/cargar.py`.

## Deploy

- **API (Vercel):** Root Directory = `apps/api`. Configurar variables de `.env.example` (incluyendo `QVAC_API_URL`, `QVAC_API_KEY` y `FIREBASE_SERVICE_ACCOUNT`).
- **Web (Vercel):** Root Directory = `apps/web` con `NEXT_PUBLIC_API_URL` apuntando a la API.
- **App Móvil (EAS):** `eas build --platform android --profile preview` desde `apps/mobile` (con `google-services.json` como variable de archivo en EAS).
