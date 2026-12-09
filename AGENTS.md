# AGENTS.md · reglas para agentes de IA

Este archivo va en la raíz del repo. Lo leen todos los agentes (Claude Code, Cursor, Copilot, etc.).
Su objetivo es que 4 personas, cada una con su IA, trabajen en paralelo sin conflictos de merge.

## Antes de escribir código

1. Lee `docs/sdd/constitution.md`, todo `docs/sdd/contracts/` y el spec de tu dueño en `docs/sdd/specs/`.
2. Confirma tu rama (`git branch --show-current`). Si no es la de tu dueño, detente y pregunta.
3. Trabaja la primera tarea sin marcar de tu spec. Una tarea a la vez.
4. Si la tarea crea o estiliza una pantalla, componente, mapa o pieza visual, usa la skill `.claude/skills/identidad-visual-territorio-previene/SKILL.md`.

## Quién es dueño de qué

Cada archivo del repo tiene un solo dueño. Solo su rama lo modifica.

| Dueño | Rama | Escribe en |
| --- | --- | --- |
| Gianca | `gianca/api` | `apps/api/src/{auth,usuarios,inmuebles,planes,publico,notificaciones,alertas}/**` y los **archivos calientes** de abajo |
| Sergio | `sergio/mapa` | `apps/api/src/mapa/**`, `apps/mobile/**`, `qgis/**`, `docs/integracion.md` |
| Isa | `isa/web` | `apps/web/**` |
| Sebas | `sebas/modelo` | `data/**` (menos `data/raw/`, solo lectura), `docs/plan-prevencion.md` |

### Archivos calientes (solo Gianca)

Son los que todos quisieran tocar y que causan conflictos. Gianca los deja listos en la hora 0 y
después nadie más los edita:

- `apps/api/src/app.module.ts` (ya importa los 8 módulos, aunque estén vacíos)
- `apps/api/prisma/schema.prisma` y migraciones
- `package.json` de la raíz, `pnpm-workspace.yaml`, `pnpm-lock.yaml` (ver dependencias abajo)
- `vercel.json`, `.env.example`, `.gitignore`, `CODEOWNERS`
- `packages/shared/**` (tipos, cliente, tema, permisos y mocks) y `docs/sdd/contracts/**`

## Cómo evitamos conflictos

- **Contratos congelados.** Si necesitas cambiar un tipo, un endpoint o una tabla, no lo cambies:
  crea un archivo nuevo `docs/sdd/cambios/AAAA-MM-DD-HHMM-<dueño>-<tema>.md` con qué, por qué y a quién
  afecta. Un archivo nuevo por cambio nunca choca. Gianca lo aplica.
- **Dependencias.** Se instalan en la hora 0 todas las que piden los specs. Si necesitas otra, agrégala
  solo al `package.json` de tu app. Si `pnpm-lock.yaml` choca al traer main: quédate con el de main y
  corre `pnpm install`. Nunca edites el lockfile a mano.
- **Base de datos.** Nadie cambia el esquema. Cada tabla tiene un solo escritor:
  - Sebas escribe: zonas, geometrías, inmuebles, hogares, eventos, estaciones, lluvia, costos, `puntajes_riesgo`, `planes_zona`.
  - Gianca escribe: `usuarios`, `dispositivos_fcm`, `notificaciones`, `visitas_campo`.
  - Sergio e Isa solo leen.
- **Permisos.** Ningún endpoint ni pantalla decide acceso por su cuenta: la API usa `@Permisos(...)` y la web y la app usan `puede()` de `@territorio/shared`.
- **Nadie espera a nadie.** Si lo que consumes no existe todavía, usa `packages/shared/mocks/`.
- **Specs.** Cada quien marca `[x]` solo en su propio spec.
- **Sincronizar.** `git fetch origin && git merge origin/main` en tu rama al empezar cada bloque del plan.
  Sin rebase, sin `force push`, sin push a `main`.

## Commits y PR

- Commits pequeños, en español, con prefijo: `api:`, `mapa:`, `mobile:`, `web:`, `datos:`, `docs:`.
- Al terminar una tarea: márcala en tu spec, commit y push a tu rama.
- PR hacia `main` en cada punto de merge del plan. Gianca revisa y hace merge.
- Si tu PR toca un archivo fuera de tus carpetas, el PR se rechaza. Revisa con `git diff --stat origin/main`.

## Reglas que no se rompen

- **Privacidad (Ley 1581):** ninguna respuesta pública, log, captura o archivo de ejemplo lleva datos
  de un hogar o inmueble individual. Lo público va agregado, con mínimo 5 inmuebles por grupo.
- **Notificaciones:** un mensaje a un hogar solo sale si `acepta_notificaciones = true`. Las alertas
  generales por zona no tienen esa restricción.
- **Secretos:** nada de llaves en el código. `.env` está ignorado por git.
- **Datos:** el zip original está en `data/raw/` desde la hora 0 y nadie lo modifica.
- Si algo del spec es ambiguo, elige lo más simple, anótalo como `> Supuesto:` en tu spec y sigue.
