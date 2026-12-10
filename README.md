# GeoVigía · Gestión Preventiva del Riesgo Territorial

> **Proyecto de la UNGRD** (Unidad Nacional para la Gestión del Riesgo de Desastres · **Ley 1523 de 2012** · Privacidad **Ley 1581 de 2012**)  
> Hackatón Territorios Inteligentes · Reto Prevención del Riesgo · Barranquilla

**GeoVigía** es una plataforma integral (Web, Móvil, API geoespacial, Modelo de Riesgo e IA local) diseñada para que la alcaldía, el Consejo Municipal de Gestión del Riesgo de Desastres (**CMGRD**) y la ciudadanía identifiquen **dónde está el riesgo, a quién atender primero, por qué y qué medidas preventivas ejecutar** antes de que ocurra una emergencia.

Hoy analiza **910 inmuebles**, **1.220 hogares** (**4.560 personas**) distribuidos en **14 zonas de amenaza** (inundación, deslizamiento e incendio forestal), **140 eventos históricos (2015–2026)** y **4 estaciones pluviométricas**.

---

## Tabla de contenido

1. [Arquitectura general](#arquitectura-general)
2. [Cómo funciona de punta a punta](#cómo-funciona-de-punta-a-punta)
3. [Capturas de pantalla de la plataforma](#capturas-de-pantalla-de-la-plataforma)
4. [Pipeline de datos y modelo explicable de riesgo (v2.1)](#pipeline-de-datos-y-modelo-explicable-de-riesgo-v21)
5. [IA local QVAC y alertas con control humano](#ia-local-qvac-y-alertas-con-control-humano)
6. [Roles, permisos y privacidad (Ley 1581 de 2012)](#roles-permisos-y-privacidad-ley-1581-de-2012)
7. [Estructura del monorepo y módulos](#estructura-del-monorepo-y-módulos)
8. [Instalación, arranque local y despliegue](#instalación-arranque-local-y-despliegue)

---

## Arquitectura general

GeoVigía está organizado como un **monorepo con pnpm Workspaces + Turborepo**, con contratos tipados compartidos en `@territorio/shared` para garantizar coherencia total entre el backend, la web y la app móvil.

```mermaid
flowchart TB
  subgraph Datos["1. Ciencia de Datos y Modelo (Python · data/)"]
    RAW["data/raw/\n(CSV + GeoJSON)"] --> LIMP["limpieza.py\n(duplicados, lat/lon, barrios)"]
    LIMP --> MOD["modelo.py (v2.1)\nPuntaje 0–100 + H3 res 9\n+ validación LogReg 5-fold CV"]
    MOD --> PLAN["plan.py\nPlanes por zona + costos COP"]
    PLAN --> CARGA["cargar.py"]
  end

  subgraph DB["2. Base de Datos Geoespacial (Neon PostgreSQL)"]
    PG[("PostgreSQL + PostGIS (SRID 4326)\n+ h3_postgis (res 8 y res 9)\ninmuebles, hogares, puntajes_riesgo,\nplanes_zona, reportes, alertas_propuestas")]
  end

  subgraph API["3. Backend REST (NestJS + Prisma · apps/api · Vercel)"]
    REST["Módulos NestJS + Swagger /api/docs\nauth · usuarios · inmuebles · planes\npublico · mapa · alertas · notificaciones · reportes"]
    QVAC["Módulo qvac/\nIA local (triaje, informe,\nborrador de plan UNGRD)"]
    CRON["Vercel Cron\nPOST /alertas/revisar-lluvia"]
    FCM["Firebase Admin (FCM)\nPush por topic zona-*"]
    SMTP["Gmail SMTP\nCódigos 6 dígitos"]
  end

  subgraph Shared["4. Contratos Compartidos (packages/shared)"]
    SH["@territorio/shared\nTipos TS · crearCliente() · puede()\nTokens UNGRD (tema) · Mocks"]
  end

  subgraph Clientes["5. Clientes"]
    WEB["apps/web\nNext.js 16 + App Router\nTailwind v4 + MapLibre GL\nCookie httpOnly + PDF + Modo oscuro"]
    MOB["apps/mobile\nExpo (Android/iOS)\nMapLibre WebView + Push FCM\nReporte ciudadano con foto y GPS"]
  end

  CARGA --> PG
  PG <--> REST
  REST <--> QVAC
  CRON --> REST
  REST --> FCM
  REST --> SMTP
  REST <--> SH
  SH --> WEB
  SH --> MOB
  FCM --> MOB
```

### Stack tecnológico

| Capa | Tecnología | Rol en el sistema |
| --- | --- | --- |
| **Monorepo** | `pnpm` Workspaces + Turborepo + GitHub Actions CI | Compilación, `typecheck`, lint y pruebas coordinadas |
| **Datos y ML** | Python (`pandas`, `geopandas`, `scikit-learn`, `h3`, `psycopg`) | EDA, limpieza trazable, modelo de riesgo v2.1 y planes por zona |
| **Base de datos** | Neon (PostgreSQL + **PostGIS** + **h3_postgis**) | Consultas espaciales en `EPSG:4326` e indexación hexagonal H3 |
| **Backend API** | NestJS + Prisma + Swagger (`/api/docs`) en Vercel | 10 módulos REST, JWT 8 h, `@Permisos()`, cron de lluvias y QVAC |
| **Paquete compartido** | `@territorio/shared` (TypeScript + esbuild) | Fuente única de tipos, cliente HTTP, permisos `puede()`, tema UNGRD y mocks |
| **Web** | Next.js 16 (App Router, Turbopack), React 19, Tailwind v4, MapLibre GL | Portal público, panel operativo, planes UNGRD, PDF, reportes IA y admin |
| **Móvil** | Expo (Android / iOS), `expo-router`, `expo-notifications` (FCM) | Consulta territorial, reporte ciudadano con foto/GPS y alertas push |
| **SIG / Cartografía** | QGIS (`qgis/`) + MapLibre GL (`react-map-gl/maplibre`) | Validación de capas GeoJSON, polígonos de amenaza, cauces y hexágonos H3 |

---

## Cómo funciona de punta a punta

1. **Ingesta, limpieza y modelado (`data/`):**
   - `limpieza.py` depura los registros crudos (elimina 5 duplicados exactos, corrige 3 coordenadas `lat`/`lon` invertidas, normaliza nombres de barrios y conserva los vacíos para imputación transparente).
   - `modelo.py` calcula el puntaje explicable **0–100** por inmueble, asigna el nivel (`bajo`, `medio`, `alto`, `critico`), redacta la frase explicativa (`texto`), etiqueta construcciones nuevas 2026 (`alerta_construccion_nueva`) e indexa cada predio en H3 (`celda_h3_r9`).
   - `plan.py` genera el plan preventivo priorizado por zona con acciones (`mitigar`, `reubicar`, `vigilar`, `comunicar`), costos en COP, metas de reducción y comparación financiera **Mitigar vs. Reubicar**.
   - `cargar.py` carga todo en Neon (PostgreSQL + PostGIS + H3).

2. **Exposición segura por permisos (`apps/api`):**
   - Cada endpoint valida permisos granulares con `@Permisos(...)` + `PermisosGuard` en lugar de roles fijos.
   - Los endpoints públicos (`/publico/*`, `/mapa/publico`, `/mapa/hexagonos?res=8`) **nunca devuelven datos personales**: agregan por zona, barrio o celda H3 con mínimo **5 inmuebles por grupo** (las celdas menores se agrupan en `otros`, cumpliendo la Ley 1581).
   - El registro y la recuperación de contraseña verifican identidad con **código de 6 dígitos enviado por correo (SMTP)**.

3. **Operación en tiempo real (`apps/web` y `apps/mobile`):**
   - **Ciudadanía:** consulta el portal público, mapas de zonas y hexágonos H3 `res 8`, impacto antes/después del plan (con descarga CSV), envía **reportes ciudadanos con foto y GPS** incluso sin iniciar sesión, y vincula *Mi hogar* previa aprobación administrativa.
   - **Funcionarios y administradores:** acceden al panel con los **910 inmuebles** renderizados en GPU (capa `circle` de MapLibre GL) + **hexágonos H3 `res 9`** con resaltado de celdas vecinas (`h3_grid_disk`), revisan la explicación factor por factor de cada predio, imprimen la **ficha familiar**, gestionan el **plan de zona alineado al Marco Estratégico UNGRD** (con exportación a PDF), y revisan reportes ciudadanos y alertas propuestas antes de disparar notificaciones push FCM.

---

## Capturas de pantalla de la plataforma

### 1. Inicio público, propósito e impacto territorial (`/`)
Presenta el propósito de GeoVigía, cifras agregadas de los 910 inmuebles y 4.560 personas expuestas, impacto esperado del plan por zona (con descarga CSV) y acceso directo a barrios y registro ciudadano. Incluye interruptor de modo claro/oscuro accesible (WCAG AA).

![Inicio público de GeoVigía](docs/capturas/web-inicio.png)

### 2. Mapa público en hexágonos H3 (`res 8`) y alertas por zona (`/`)
Visualización territorial en hexágonos H3 coloreados por `nivel_predominante` (paleta semántica de riesgo + leyenda visible), nota agregada de celdas con menos de 5 inmuebles (`otros`, Ley 1581) y últimas alertas oficiales por zona. Al hacer clic en una celda se resalta su anillo de vecinas (`k=1`).

![Mapa público con hexágonos H3 res 8 y alertas](docs/capturas/web-mapa-h3.png)

### 3. Panel operativo de priorización de riesgo (`/panel`)
Diseñado para que un funcionario identifique en menos de 10 segundos dónde concentrar la atención: mapa MapLibre con selector de capa **Inmuebles / Hexágonos (res 9)**, lista priorizada ordenada por puntaje descendente y filtros sincronizados por query string (zona, tipo de amenaza, barrio, niveles y construcciones nuevas 2026).

![Panel operativo con mapa y lista priorizada](docs/capturas/web-panel-mapa.png)

### 4. Explicabilidad del riesgo por inmueble (`/panel/inmuebles/[id]`)
Muestra la barra de puntaje 0–100, la frase explicativa automática (`texto`), el desglose por los tres componentes (**Amenaza /40**, **Vulnerabilidad física /35**, **Vulnerabilidad social /25**), la tabla detallada de factores (marcando valores imputados), enlace al plan de zona y acceso a la **ficha familiar imprimible** (`@media print`).

![Detalle de inmueble con explicación del puntaje](docs/capturas/web-inmueble-detalle.png)

### 5. Plan de prevención por zona alineado al Marco Estratégico UNGRD (`/panel/zonas/[id]`)
Clasifica cada acción según los ejes de la Ley 1523 de 2012 (*Conocimiento*, *Reducción · Intervención correctiva*, *Protección financiera*, *Manejo de desastres*), compara visualmente **Mitigar vs. Reubicar** mostrando el ahorro estimado en COP, permite editar acciones, generar un **borrador con IA QVAC**, enviar alerta push a la zona y **descargar el plan en PDF** para el CMGRD.

![Plan de prevención por zona y comparación financiera](docs/capturas/web-plan-zona.png)

### 6. Análisis de reportes ciudadanos con IA local QVAC y aprobación de alertas (`/admin/reportes`)
Centraliza los reportes ciudadanos con foto y GPS enriquecidos automáticamente con zona PostGIS y celda H3, ofrece análisis ejecutivo y triaje **100 % local en QVAC** (sin APIs externas en la nube), y muestra la bandeja de **Alertas por aprobar** generadas por lluvia sobre umbral antes de enviar notificaciones push a los celulares.

![Panel de Reportes IA QVAC y aprobación de alertas](docs/capturas/web-reportes-ia.png)

### 7. Acceso institucional y ciudadano (`/login`)
Diseño en dos columnas conforme a la identidad visual UNGRD 2024: panel institucional azul con cifra destacada en amarillo y formulario con contraseña visible/oculta, cookie `httpOnly` de 8 horas, recuperación por código de 6 dígitos y acceso a vista pública sin cuenta.

![Pantalla de inicio de sesión GeoVigía](docs/capturas/web-login.png)

---

## Pipeline de datos y modelo explicable de riesgo (v2.1)

El modelo implementado en [`data/modelo.py`](data/modelo.py) y documentado en [`docs/resultados/resumen_modelo.md`](docs/resultados/resumen_modelo.md) combina tres componentes que suman **100 puntos**:

$$\text{Puntaje} = \text{Amenaza (40)} + \text{Vulnerabilidad física (35)} + \text{Vulnerabilidad social y exposición (25)}$$

| Componente | Variables clave | Puntos máx. |
| --- | --- | ---: |
| **Amenaza (40)** | `nivel_amenaza` (18), distancia a cauce/vegetación o pendiente (12), eventos históricos de la zona normalizados (10) | **40** |
| **Vulnerabilidad física (35)** | `estado_estructural` (10), `material_predominante` (8), protección faltante —alcantarillado/muro— (6), `eventos_previos` (6), `tipo_ocupacion` (5) | **35** |
| **Vulnerabilidad social (25)** | Población sensible: menores <5, adultos mayores, discapacidad (10), `num_personas` (8), `grupo_sisben` (4), `tenencia` (3) | **25** |

### Resultados verificados sobre los 910 inmuebles

| Nivel | Rango | Inmuebles | Porcentaje | Color semántico |
| --- | :---: | ---: | ---: | --- |
| **Crítico** | 80–100 | 35 | 3.8 % | `#B0122B` |
| **Alto** | 60–79 | 318 | 34.9 % | `#E4572E` |
| **Medio** | 40–59 | 438 | 48.1 % | `#E8A202` |
| **Bajo** | 0–39 | 119 | 13.1 % | `#2E8B57` |

- **Validación estadística:** Regresión Logística regularizada (L2, 5-fold CV) prediciendo recurrencia (`eventos_previos >= 1`) con **AUC-ROC = 0.679** y **Brier Score = 0.192** (superando la línea base `0.210`).
- **Hallazgos críticos del EDA ([`docs/resultados/hallazgos_eda.md`](docs/resultados/hallazgos_eda.md)):**
  - **37 construcciones nuevas en 2026** ubicadas en zonas de amenaza alta o media (100 % informales y 73.2 % sin visita técnica previa), marcadas con `alerta_construccion_nueva = true`.
  - **81.5 %** de los predios en zonas de deslizamiento carece de muro de contención y **25.0 %** en zonas de inundación carece de alcantarillado.
  - **1.381 personas (30.3 %)** pertenecen a población altamente sensible (865 menores de 5 años, 431 adultos mayores y 85 personas con discapacidad).

---

## IA local QVAC y alertas con control humano

GeoVigía aplica el principio de **Human-in-the-Loop (la IA y el cron sugieren; las personas autorizadas deciden)**:

- **Módulo `qvac/` (`apps/api/src/qvac/`):** ejecuta inferencia local vía QVAC (sin enviar datos a APIs externas en la nube) para:
  1. **Triaje de reportes ciudadanos** (severidad sugerida, tipo de amenaza y verificación prioritaria).
  2. **Informe ejecutivo global** cruzando reportes, zonas PostGIS y celdas H3.
  3. **Borrador de plan de prevención** ajustado a cada zona bajo el Marco Estratégico UNGRD.
- **Alertas propuestas por lluvia (`alertas_propuestas`):** cuando Vercel Cron (`POST /alertas/revisar-lluvia`) detecta lluvia horaria sobre `umbral_lluvia_mm_h`, crea una propuesta pendiente en `/admin/reportes`; ningún celular recibe push hasta que un funcionario o administrador revisa, ajusta el texto si hace falta y aprueba el envío por **Firebase Cloud Messaging (FCM)**.

---

## Roles, permisos y privacidad (Ley 1581 de 2012)

El acceso se controla mediante permisos en `@territorio/shared` (`puede(rol, permiso)`) reflejados en `PermisosGuard` (API) y `middleware.ts` (Web, leyendo el rol exclusivamente desde el JWT en cookie `httpOnly`):

| Rol | Alcance y permisos principales |
| --- | --- |
| **Anónimo / Público** | Inicio, mapa de zonas y hexágonos H3 `res 8` (`otros` para `< 5` inmuebles), `/barrios`, impacto antes/después + CSV, alertas por zona y envío de reportes ciudadanos con foto y GPS. |
| **Ciudadano** | Lo anterior + perfil propio, suscripción a zonas de interés y ficha de **su propio hogar** (`/mi-hogar`) únicamente tras solicitud y vinculación aprobada por un administrador. Nunca ve datos de terceros. |
| **Funcionario** | Lo anterior + panel operativo (`/panel`), 910 inmuebles individuales, mapa H3 `res 9`, explicación del puntaje, ficha imprimible, planes por zona (edición, borrador QVAC y PDF), **Reportes IA** y aprobación/envío de alertas push. |
| **Administrador** | Lo anterior + administración de usuarios, asignación de roles, desactivación de cuentas, configuración de umbrales y aprobación de solicitudes de vínculo de hogar (`/admin/usuarios`). |

---

## Estructura del monorepo y módulos

```text
Hack-Americano/
├── apps/
│   ├── api/                  # NestJS + Prisma + PostGIS + H3 + QVAC + FCM + Swagger (/api/docs)
│   │   └── src/
│   │       ├── auth/         # JWT 8h, códigos 6 dígitos SMTP, @Permisos, rate-limit
│   │       ├── usuarios/     # Gestión de cuentas y solicitudes de vínculo de hogar
│   │       ├── inmuebles/    # Listado priorizado con filtros y detalle explicable
│   │       ├── planes/       # Planes por zona, costos COP y borrador QVAC
│   │       ├── publico/      # Resumen, barrios, alertas e impacto + CSV (Ley 1581)
│   │       ├── mapa/         # PostGIS GeoJSON + hexágonos H3 res 8/9 y vecinos
│   │       ├── reportes/     # Reportes ciudadanos (con/sin sesión) + enriquecimiento espacial
│   │       ├── qvac/         # Cliente de IA local QVAC (triaje, informe y borrador de plan)
│   │       ├── alertas/      # Revisión de lluvia (Vercel Cron) y alertas_propuestas
│   │       └── notificaciones/ # Dispositivos FCM y envío de push por topic zona-*
│   ├── web/                  # Next.js 16 (App Router) + Tailwind v4 + MapLibre GL + Modo oscuro
│   └── mobile/               # Expo (Android/iOS) + MapLibre WebView + Push FCM + Reportar
├── packages/
│   └── shared/               # @territorio/shared: tipos, crearCliente(), puede(), tema, mocks
├── data/                     # Python: eda.ipynb, limpieza.py, modelo.py, plan.py, cargar.py
├── qgis/                     # Capas y revisión cartográfica QGIS
└── docs/
    ├── capturas/             # Capturas de la plataforma usadas en este README
    ├── resultados/           # hallazgos_eda.md, reporte_limpieza.md, resumen_modelo.md, CSVs
    ├── plan-prevencion.md    # Documento de plan de prevención por zona
    ├── integracion.md        # Arquitectura de interoperabilidad (GeoJSON, API, SISBÉN, POT)
    └── sdd/                  # Constitución, contratos (db.sql, api.md, risk-model.md) y specs
```

---

## Instalación, arranque local y despliegue

### Requisitos previos
- **Node.js ≥ 20** y **pnpm** (`corepack enable` o `npm install -g pnpm`)
- **Python ≥ 3.10** (solo si deseas re-ejecutar el pipeline de `data/`)

### Arranque local

```bash
# 1. Instalar dependencias (compila @territorio/shared y genera Prisma Client)
pnpm install

# 2. Configurar variables de entorno
cp .env.example .env
# Para la web, crea apps/web/.env.local con:
#   NEXT_PUBLIC_API_URL=https://territorio-previene-api.vercel.app/api
#   NEXT_PUBLIC_USAR_MOCK=0   (usa 1 si quieres correr la web sin backend)

# 3. Levantar servicios en desarrollo
pnpm dev:api       # API NestJS · http://localhost:3000/api/salud · Swagger en /api/docs
pnpm dev:web       # Web Next.js · http://localhost:3000 (o 3001 si la API usa el 3000)
pnpm dev:mobile    # App Expo (notificaciones push reales requieren build EAS)

# 4. Verificación de tipos y pruebas
pnpm typecheck
pnpm --filter api test
```

*(En PowerShell de Windows con política de scripts restringida, usa `pnpm.cmd` en lugar de `pnpm`.)*

### Base de datos (Neon · PostgreSQL + PostGIS + H3)

```bash
psql "$DATABASE_URL" -f docs/sdd/contracts/db.sql
pnpm --filter api prisma db pull
pnpm --filter api prisma generate
python data/cargar.py
```

### Despliegue en producción

- **API (Vercel):** Root Directory = `apps/api` (incluye `apps/api/vercel.json` para el cron de lluvias). Configurar las variables de `.env.example` (`DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `FIREBASE_SERVICE_ACCOUNT`, `QVAC_API_URL`, `QVAC_API_KEY`, SMTP y `CORS_ORIGIN`).
- **Web (Vercel):** Root Directory = `apps/web` con `NEXT_PUBLIC_API_URL` apuntando a la API desplegada y `NEXT_PUBLIC_USAR_MOCK=0`.
- **App Móvil (EAS):** `eas build --platform android --profile preview` desde `apps/mobile` con `google-services.json` cargado como variable de archivo en EAS.
