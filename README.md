# Territorio Previene

Hackatón Territorios Inteligentes · Reto Prevención del Riesgo. Herramienta para que una alcaldía vea qué
inmuebles están en riesgo, por qué, y qué hacer en cada zona.

**Antes de escribir código lee [`AGENTS.md`](AGENTS.md)** y el SDD en [`docs/sdd/`](docs/sdd/README.md).

## Estructura (monorepo pnpm + Turborepo)

| Carpeta | Qué es | Dueño | Rama |
| --- | --- | --- | --- |
| `apps/api` | NestJS + Prisma (Neon/PostGIS), JWT, Swagger en `/api/docs`, deploy en Vercel | Gianca (`mapa/`: Sergio) | `gianca/api` |
| `apps/web` | Next.js (App Router, Tailwind, MapLibre) | Isa | `isa/web` |
| `apps/mobile` | Expo (Android/iOS, expo-router, expo-notifications/FCM) | Sergio | `sergio/mapa` |
| `packages/shared` | Tipos, cliente HTTP, permisos, tema UNGRD y mocks | Gianca | `gianca/api` |
| `data/` | Python: limpieza, modelo, plan (`data/raw/` solo lectura) | Sebas | `sebas/modelo` |
| `qgis/` | Capas QGIS | Sergio | `sergio/mapa` |

## Arranque

```bash
corepack enable            # usa la versión de pnpm de package.json
pnpm install               # también genera Prisma y compila packages/shared
cp .env.example .env       # y llena los valores

pnpm dev:api               # http://localhost:3000/api/salud  · docs en /api/docs
pnpm dev:web               # http://localhost:3001 (o el puerto que diga Next)
pnpm dev:mobile            # Expo; push necesita development build (EAS), no Expo Go
pnpm typecheck             # todo el monorepo
```

Si cambias algo en `packages/shared` (solo Gianca), corre `pnpm --filter @territorio/shared build`.
Los mocks se regeneran con `python3 -I packages/shared/scripts/generar_mocks.py data/raw packages/shared/mocks`.

## Base de datos (Neon)

1. Crear el proyecto en Neon y copiar `DATABASE_URL`.
2. Aplicar el contrato: `psql "$DATABASE_URL" -f docs/sdd/contracts/db.sql`.
3. `pnpm --filter api prisma db pull` para confirmar que `schema.prisma` coincide, y `pnpm --filter api prisma generate`.

## Deploy de la API (Vercel)

Proyecto de Vercel con **Root Directory = `apps/api`** (Vercel detecta NestJS). Variables de `.env.example`.
El cron está en `apps/api/vercel.json` (ver `docs/sdd/cambios/2026-12-09-1750-gianca-cron-vercel.md`).
