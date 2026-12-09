# Spec · Isa · Web Next.js

- **Rama:** `isa/web`
- **Carpetas tuyas:** `apps/web/**`
- **Lee primero:** `constitution.md`, `contracts/api.md`, `contracts/risk-model.md` (niveles y colores)
- **Estilo:** sigue la skill `identidad-visual-territorio-previene` (tokens desde `@territorio/shared`, Nunito Sans, colores de riesgo).
- **Consumes:** `/inmuebles`, `/planes`, `/publico`, `/alertas/simular` (Gianca) y `/mapa/*`, `/zonas` (Sergio). Hasta el merge 2, todo desde `packages/shared/mocks/`.
- **No tocas:** nada fuera de `apps/web/`. Si te falta un tipo o un campo, pídelo en `docs/sdd/cambios/`.
- **Herramientas:** Next.js (App Router), TypeScript, MapLibre GL (`react-map-gl/maplibre`), Tailwind
- **Importa tipos de:** `@territorio/shared`

## Objetivo

Que un funcionario vea en 10 segundos dónde está el riesgo, a quién atender primero y por qué, y que un
ciudadano vea el riesgo de su barrio sin ver datos de nadie. La estética cuenta para el bonus.

## Pantallas

| Ruta | Rol | Contenido |
| --- | --- | --- |
| `/` | público | Mapa de `/mapa/publico` (zonas coloreadas por riesgo promedio), tarjetas con cifras de `/publico/resumen`, últimas alertas por zona |
| `/barrios` | público | Tabla y mapa por barrio con `/publico/barrios` |
| `/login` | anónimo | Email y contraseña; guarda el JWT en cookie httpOnly vía route handler; redirige según rol |
| `/registro` | anónimo | Registro de ciudadano: nombre, email, contraseña, zonas de interés, consentimiento |
| `/mi-hogar` | ciudadano | Ficha de su propio hogar (`/yo/hogar`): nivel, explicación y qué hacer. Si no está vinculado, solo sus zonas y alertas |
| `/admin/usuarios` | admin | Tabla de usuarios, crear funcionario, cambiar rol, desactivar, vincular ciudadano con hogar |
| `/panel` | funcionario | Mapa de inmuebles por nivel + lista priorizada al lado; filtros: zona, barrio, tipo de amenaza, nivel, construcciones nuevas |
| `/panel/inmuebles/[id]` | funcionario | Detalle con barra del puntaje, aportes de amenaza, física y social, y la frase `texto` |
| `/panel/zonas/[id]` | funcionario | Plan de la zona (`/planes/:id_zona`): acciones en orden, costo, meta de reducción, comparación mitigar vs. reubicar; botón "simular lluvia" (llama a `POST /alertas/simular`) |
| `/panel/inmuebles/[id]/ficha` | funcionario | Ficha imprimible para la familia (bonus): nivel de riesgo, qué hacer, a quién llamar. Sin datos de otros hogares |

## Criterios de aceptación

1. Con `NEXT_PUBLIC_USAR_MOCK=1` todo funciona sin la API.
2. El mapa del panel muestra los 910 puntos sin trabarse (capa `circle` de MapLibre desde `/mapa/inmuebles`).
3. Clic en un punto o en una fila abre el detalle; la lista y el mapa responden a los mismos filtros.
4. Colores de nivel iguales a `risk-model.md` y una leyenda visible.
5. El middleware protege por permiso con `puede()`: `/panel/**` pide `inmuebles:leer`, `/mi-hogar` pide `mi_hogar:leer`, `/admin/**` pide `usuarios:gestionar`. Los botones de editar plan, enviar alerta y simular lluvia solo aparecen con su permiso.
6. Las páginas públicas no llaman nunca a endpoints de funcionario.
7. Se ve bien en pantalla de portátil y en el proyector del pitch (texto grande, contraste alto).

## Tareas

### Día 1, mañana
- [x] Crear `apps/web` con Next.js, Tailwind y MapLibre. Mapa base con estilo gratuito (OpenFreeMap o Carto Positron).
- [x] Pintar `zonas_amenaza.geojson` (copia en `public/`) y los inmuebles del mock.
- [x] Crear `lib/api.ts` que solo instancia `crearCliente()` de `@territorio/shared` con las variables de entorno. No escribir llamadas `fetch` propias.

### Día 1, tarde
- [x] `/login`, `/registro` y middleware por permisos.
- [x] `/panel`: mapa + lista priorizada + filtros sincronizados por query string.
- [x] `/panel/inmuebles/[id]` con la explicación del puntaje.

### Día 2, mañana
- [x] `/panel/zonas/[id]` con plan, costos y botón "simular lluvia".
- [x] `/` y `/barrios` con datos agregados.
- [x] Ficha imprimible con `@media print`.
- [x] `/mi-hogar` y `/admin/usuarios`.
- [x] Pulido visual para la demo.

### Mapa en hexágonos (agregado 2026-12-09, depende de Sergio)
- [x] Capa de hexágonos con `api.mapaHexagonos(res)` del cliente compartido: relleno por nivel de riesgo (colores de `tema`), `res=8` en `/` y `/barrios`, `res=9` en `/panel` con selector de capa (inmuebles / hexágonos). Usar el mock mientras Sergio publica el endpoint.
- [x] Al hacer clic en una celda: resumen de la celda y resaltar sus vecinas con `api.mapaHexagonoVecinos(celda, 1)` (`/mapa/hexagonos/:celda/vecinos`).

> Supuesto: como `apps/web` usa Tailwind CSS v4 (`@tailwindcss/turbopack`), los tokens de `tema` de `@territorio/shared` se inyectan como variables CSS en `app/layout.tsx` y se exponen con `@theme inline` en `app/globals.css`, sin ningún color hex escrito a mano en componentes.

### Mejoras (revisión 2026-12-09 noche)
- [x] Login y registro con acento amarillo, foco visible y mensaje cuando la API responde 429. *(Hecho en `dev`.)*
- [ ] Login en dos columnas según la sección 8 de la skill de identidad visual: panel azul con el nombre, una línea y una cifra del reto en amarillo; formulario a la derecha con mostrar/ocultar contraseña y enlace "Seguir sin cuenta". En móvil, una columna con encabezado azul.
- [ ] Estados de carga con esqueleto gris claro, estados vacíos con frase y acción, y error con botón de reintento en `/panel`, `/barrios` y `/mi-hogar`.
- [ ] Revisar que los badges de nivel `alto` y `bajo` usen al menos 14 px Bold (contraste del texto blanco; sección 3 de la skill).
- [ ] Pasar la checklist de la sección 10 de la skill en cada pantalla antes del merge final.

## Fuera de alcance
Edición de datos de inmuebles, recuperar contraseña, modo oscuro.
