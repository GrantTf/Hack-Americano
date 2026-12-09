# Constitución del proyecto

Principios que valen para las cuatro ramas. Si un spec contradice esto, gana este archivo.

## 1. Qué construimos

Una herramienta para que una alcaldía vea qué inmuebles están en riesgo, por qué, y qué hacer en cada
zona. Tiene cuatro roles (detalle en `contracts/roles-permisos.md`):

- **Funcionario** (inicia sesión): mapa de inmuebles, puntaje 0-100 con explicación, lista priorizada con
  filtros, plan de prevención por zona, alertas.
- **Anónimo** (sin cuenta): mapa y cifras agregadas por zona o barrio, alertas por zona.
- **Ciudadano** (se registra): lo anterior más la ficha de su propio hogar, si está vinculado.
- **Admin**: lo del funcionario más gestión de usuarios y umbrales.

Criterios del jurado: impacto 25 %, datos y calidad técnica 25 %, plan 15 %, viabilidad 15 %,
interoperabilidad 10 %, privacidad 10 %, bonus +5 (al menos uno funcionando en la demo).

## 2. Stack fijo

| Pieza | Tecnología |
| --- | --- |
| Repo | Monorepo con pnpm workspaces: `apps/api`, `apps/web`, `apps/mobile`, `packages/shared` |
| Backend | NestJS + TypeScript, API REST, Swagger en `/docs`, desplegado en Vercel |
| Base de datos | Neon (PostgreSQL) con extensión PostGIS, SRID 4326 |
| ORM | Prisma (con SQL crudo para consultas PostGIS) |
| Login | JWT propio con `@nestjs/jwt` + Passport. Sin Firebase Auth |
| Web | Next.js (App Router) + TypeScript + MapLibre GL |
| Móvil | Expo (Android y iOS con un solo código). Push probado en Android con development build de EAS |
| Push | Firebase Cloud Messaging, enviado desde NestJS con `firebase-admin` |
| Otros canales | WhatsApp Cloud API con número de prueba; SMS simulado |
| Datos y modelo | Python (pandas + geopandas) en `data/`. Resultado guardado en Neon |
| Mapas | QGIS para revisar y exportar capas a GeoJSON; la web y la app las pintan |
| Tareas programadas | Vercel Cron llama a `POST /alertas/revisar-lluvia` |

> Supuesto: Prisma y pnpm. Si el equipo prefiere TypeORM o npm, se cambia aquí antes de empezar.

## 3. Contratos primero

- `contracts/db.sql`, `contracts/api.md` y `contracts/risk-model.md` se acuerdan en la primera hora.
- Los tipos de TypeScript de `api.md` viven en `packages/shared` y web y móvil los importan de ahí.
- Mientras la API real no existe, web y móvil usan datos de prueba con la misma forma (`mocks/`).

## 4. Privacidad (Ley 1581 de 2012)

- Datos personales: todo `hogares` y los datos de un inmueble individual unidos a su hogar.
- Solo `funcionario` y `admin` los ven (permiso `inmuebles:leer`). Un `ciudadano` solo ve su propio hogar vía `/yo/hogar`.
- Endpoints `/publico/*` devuelven agregados con mínimo 5 inmuebles por grupo; si un grupo tiene menos,
  se fusiona en "otros" o no se muestra.
- `telefono_enmascarado` nunca se muestra completo ni se envía a ningún canal real. Los envíos reales van
  a los celulares del equipo registrados en `.env`.
- Mensaje a un hogar solo si `acepta_notificaciones = true`. Se registra en `notificaciones`.

## 5. Definición de terminado

Una tarea está terminada cuando:
1. Hace lo que dice su criterio de aceptación en el spec.
2. Compila sin errores de TypeScript (`pnpm -r typecheck`) o el script de Python corre de punta a punta.
3. No rompe la privacidad (sección 4).
4. Está en un commit en la rama del dueño y marcada `[x]` en el spec.

## 6. Prioridad cuando falta tiempo

1. Lo que se ve en la demo: mapa + lista priorizada + explicación del puntaje + plan por zona.
2. Roles y vista pública agregada.
3. Una alerta push llegando al celular (bonus).
4. Todo lo demás.
