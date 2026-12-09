# SDD · Territorio Previene

Spec-Driven Development para el hackatón "Territorios Inteligentes · Reto Prevención del Riesgo".
Cada integrante trabaja con su propia IA en su propia rama. Las carpetas no se solapan, los archivos
compartidos los deja listos Gianca en la hora 0 y todos programan contra contratos y mocks, así que
las cuatro ramas avanzan en paralelo.

## Cómo usarlo

1. Gianca hace la hora 0 de su spec: monorepo con las 3 apps creadas, módulos vacíos, dependencias,
   mocks y esta carpeta en `docs/sdd/`. Sube eso a `main` y crea las 4 ramas desde ahí.
2. Copia `AGENTS.md` a la raíz del repo y crea un `CLAUDE.md` que diga solo: `Lee AGENTS.md.`
3. Cada persona abre su IA en su rama con este primer mensaje:

   > Eres el agente de **<nombre>**. Lee `AGENTS.md`, `docs/sdd/constitution.md`,
   > `docs/sdd/contracts/` y `docs/sdd/specs/<nombre>.md`. Trabaja solo en la rama
   > `<rama>` y solo en las carpetas que tu spec marca como tuyas. Empieza por la primera
   > tarea sin marcar y marca `[x]` cada tarea al terminarla.

## Reparto

| Persona | Rama | Se encarga de |
| --- | --- | --- |
| Gianca | `gianca/api` | Hora 0, API base (login, inmuebles, planes, vista pública), notificaciones y alerta por lluvia, deploy, integración de ramas |
| Sergio | `sergio/mapa` | API del mapa (GeoJSON de zonas, inmuebles y estaciones), capas en QGIS, app Expo, doc de integración |
| Isa | `isa/web` | Web Next.js: panel de funcionario, vista pública, ficha imprimible |
| Sebas | `sebas/modelo` | Análisis exploratorio, limpieza, carga a Neon, modelo de riesgo, plan por zona |

## Archivos

| Archivo | Para qué |
| --- | --- |
| `AGENTS.md` | Reglas para los agentes: dueños, archivos calientes, cómo evitar conflictos. |
| `constitution.md` | Stack, privacidad (Ley 1581), definición de terminado. |
| `plan.md` | Plan de 2 días, puntos de merge y dependencias. |
| `contracts/db.sql` | Esquema de Neon (PostgreSQL + PostGIS). |
| `contracts/api.md` | Endpoints REST con su dueño, roles y tipos. |
| `contracts/risk-model.md` | Cómo se calcula y se guarda el puntaje 0-100. |
| `contracts/roles-permisos.md` | Roles, matriz de permisos, endpoints de usuarios y usuarios semilla. |
| `specs/<nombre>.md` | Lo que hace cada persona, con criterios de aceptación y tareas. |
