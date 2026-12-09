# Contrato · API REST (NestJS)

Base: `https://<proyecto>.vercel.app/api` · Swagger en `/api/docs` · JSON · fechas ISO 8601.
Los tipos viven en `packages/shared/src/tipos.ts` (dueño: Gianca) y web y app los importan de ahí.
Cada grupo de rutas es un módulo NestJS en su propia carpeta y tiene un solo dueño.

| Prefijo | Módulo (carpeta) | Dueño |
| --- | --- | --- |
| `/auth`, `/yo`, `/usuarios`, `/inmuebles`, `/planes`, `/publico` | `auth/`, `usuarios/`, `inmuebles/`, `planes/`, `publico/` | Gianca |
| `/dispositivos`, `/notificaciones`, `/alertas` | `notificaciones/`, `alertas/` | Gianca |
| `/mapa`, `/zonas` | `mapa/` | Sergio |

Para usar la base, cada módulo inyecta `PrismaService` (creado por Gianca en la hora 0) y usa
`$queryRaw` para PostGIS. Nadie edita `schema.prisma`.

## Roles y permisos

Cuatro roles (`anonimo`, `ciudadano`, `funcionario`, `admin`) con la matriz de permisos de
`contracts/roles-permisos.md`, que también define los endpoints `/auth/registro`, `/yo`, `/yo/hogar` y
`/usuarios` y los usuarios semilla. Los endpoints se protegen por permiso con `@Permisos(...)` +
`PermisosGuard` (en `auth/`); donde esta tabla dice "funcionario" léase "requiere el permiso
correspondiente".
Errores: `{ "error": "texto", "codigo": "NO_AUTORIZADO" | "NO_ENCONTRADO" | "INVALIDO" }`.

## Tipos compartidos

```ts
export type Nivel = 'bajo' | 'medio' | 'alto' | 'critico';
export type TipoAmenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal';
export type Accion = 'mitigar' | 'reubicar' | 'vigilar' | 'comunicar';

export interface Factor { variable: string; valor: string | number | null; puntos: number; max: number; imputado?: boolean }
export interface Explicacion { amenaza: number; fisica: number; social: number; detalle: Factor[]; texto: string }

export interface InmuebleResumen {
  id_inmueble: string; barrio: string; id_zona: string; tipo_amenaza: TipoAmenaza;
  lat: number; lon: number; puntaje: number; nivel: Nivel;
  num_personas: number; alerta_construccion_nueva: boolean;
}
export interface InmuebleDetalle extends InmuebleResumen {
  direccion_aprox: string; material_predominante: string | null; estado_estructural: string | null;
  tipo_ocupacion: string; anio_construccion_aprox: number; explicacion: Explicacion;
  hogares: { id_hogar: string; num_personas: number; acepta_notificaciones: boolean; canal_contacto_preferido: string }[];
}
export interface Zona {
  id_zona: string; nombre_zona: string; tipo_amenaza: TipoAmenaza; umbral_lluvia_mm_h: number | null;
  inmuebles: number; puntaje_promedio: number; por_nivel: Record<Nivel, number>;
}
export interface AccionPlan {
  id_plan: number; accion: Accion; descripcion: string; orden_prioridad: number;
  intervencion: string | null; cantidad: number | null; costo_estimado_cop: number | null;
  inmuebles_objetivo: number | null; meta_reduccion_pct: number | null; indicador: string | null;
}
export interface PlanZona {
  zona: Zona; acciones: AccionPlan[]; costo_total_cop: number;
  comparacion: { mitigar_cop: number; reubicar_cop: number };
}
export interface Alerta { id_notificacion: number; id_zona: string; titulo: string; mensaje: string; creado_en: string }
export interface Pagina<T> { datos: T[]; total: number; pagina: number; por_pagina: number }
```

## Gianca · `/auth`, `/inmuebles`, `/planes`, `/publico`

| Método y ruta | Rol | Respuesta |
| --- | --- | --- |
| `GET /salud` | publico | `{ ok: true }` |
| `POST /auth/login` | publico | body `{ email, password }` → `{ token, usuario: { id, nombre, rol } }`. JWT de 8 h |
| `GET /inmuebles` | funcionario | `Pagina<InmuebleResumen>`. Filtros: `zona`, `barrio`, `tipo_amenaza`, `nivel` (varios con coma), `puntaje_min`, `construccion_nueva=true`, `pagina`, `por_pagina` (máx. 200). Orden: `puntaje` descendente |
| `GET /inmuebles/:id` | funcionario | `InmuebleDetalle` |
| `GET /planes/:id_zona` | funcionario | `PlanZona` |
| `PUT /planes/:id_zona` | funcionario | body `AccionPlan[]` → reemplaza las acciones |
| `GET /publico/resumen` | publico | `{ inmuebles, personas_expuestas, por_nivel: Record<Nivel, number>, por_zona: { id_zona, nombre_zona, inmuebles, por_nivel }[] }` |
| `GET /publico/barrios` | publico | lo mismo por barrio. Grupos con menos de 5 inmuebles van en "otros" |
| `GET /publico/alertas` | publico | `Alerta[]`, últimas 20 de tipo zona |

## Gianca · `/dispositivos`, `/notificaciones`, `/alertas`

| Método y ruta | Rol | Qué hace |
| --- | --- | --- |
| `POST /dispositivos` | publico | body `{ token_fcm, plataforma, zonas: string[] }` → guarda y suscribe al topic `zona-<id_zona>` |
| `DELETE /dispositivos/:token` | publico | borra y desuscribe |
| `POST /notificaciones/zona` | funcionario | body `{ id_zona, titulo, mensaje }` → push al topic; guarda en `notificaciones` |
| `POST /notificaciones/hogar` | funcionario | body `{ id_hogar, titulo, mensaje }`. Si `acepta_notificaciones = false`: 409 y fila `bloqueada_sin_consentimiento`. Si acepta: canal según `canal_contacto_preferido`; WhatsApp real solo a `TELEFONOS_PRUEBA`, los demás canales `simulada` |
| `GET /notificaciones` | funcionario | historial; filtros `id_zona`, `tipo`, `estado` |
| `POST /alertas/revisar-lluvia` | cron | cabecera `x-cron-secret`. Alerta cada zona cuya lluvia de la última hora supera `umbral_lluvia_mm_h`, máximo una vez por hora |
| `POST /alertas/simular` | funcionario | body `{ id_zona, lluvia_mm }` → crea una lectura falsa y ejecuta la revisión |

Formato del push: `notification: { title, body }`, `data: { id_zona, tipo: "alerta_lluvia" | "aviso" }`.

## Sergio · `/mapa`, `/zonas`

Todas las respuesta `/mapa/*` son GeoJSON `FeatureCollection` en EPSG:4326.

| Método y ruta | Rol | Respuesta |
| --- | --- | --- |
| `GET /zonas` | publico | `Zona[]` con conteos por nivel (de `puntajes_riesgo`) |
| `GET /zonas/:id` | publico | `Zona` |
| `GET /mapa/zonas` | publico | polígonos y cauces. properties: `id_zona`, `nombre_zona`, `tipo_amenaza`, `elemento` (`zona`/`cauce`), `nivel_amenaza` |
| `GET /mapa/inmuebles` | funcionario | puntos. properties: `id_inmueble`, `puntaje`, `nivel`, `tipo_amenaza`, `id_zona`, `alerta_construccion_nueva`. Mismos filtros que `GET /inmuebles` más `bbox=minLon,minLat,maxLon,maxLat` |
| `GET /mapa/estaciones` | publico | puntos de estaciones con `id_estacion`, `nombre`, `zonas_cubiertas`, `lluvia_ultima_hora_mm` |
| `GET /mapa/publico` | publico | polígonos de zona con properties agregadas: `inmuebles`, `puntaje_promedio`, `nivel_predominante`. Sin puntos de inmuebles |
| `GET /mapa/hexagonos?res=8\|9` | publico (`res=8`) / `inmuebles:leer` (`res=9`) | `HexagonosFeatureCollection`: celdas H3 con `celda`, `resolucion`, `inmuebles`, `puntaje_promedio`, `nivel_predominante`, `personas_expuestas`, `eventos_historicos`. Sin `inmuebles:leer`, `res=9` da 401/403 y las celdas con `< 5` inmuebles se agrupan en `otros` |
| `GET /mapa/hexagonos/:celda/vecinos?k=1` | publico / `inmuebles:leer` | `HexagonosFeatureCollection` del anillo `h3_grid_disk(celda, k)` (`k` entre 1 y 3), con `es_centro: boolean` |

## Cliente compartido (`packages/shared/src/cliente.ts`, dueño: Gianca, hora 0)

```ts
const api = crearCliente({ baseUrl, usarMock, obtenerToken: () => token });
await api.login(email, password);
await api.registro({ email, password, nombre, zonas, acepta_notificaciones });
await api.miHogar();                 // solo ciudadano vinculado
await api.usuarios({ rol: 'funcionario' }); // solo admin
await api.inmuebles({ nivel: ['critico', 'alto'], zona: 'ZI-04' }); // Pagina<InmuebleResumen>
await api.inmueble('INM-00001');      // InmuebleDetalle
await api.plan('ZI-04');              // PlanZona
await api.publicoResumen();
await api.mapaZonas();                // FeatureCollection
await api.mapaInmuebles({ bbox });
await api.mapaHexagonos(8);          // HexagonosFeatureCollection (res 9 solo funcionario/admin)
await api.mapaHexagonoVecinos(celda, 1);
await api.registrarDispositivo({ token_fcm, plataforma, zonas });
await api.simularLluvia('ZI-04', 40);
```

- Usa `fetch`, así funciona igual en Next.js y en Expo. Sin dependencias extra.
- Ya trae todas las funciones desde la hora 0, aunque el endpoint real no exista: con `usarMock` devuelve el mock.
- Web y app no hacen `fetch` directo a la API; si falta una función, se pide en `docs/sdd/cambios/`.
- Opcional en el día 2: regenerar los tipos desde Swagger con `openapi-typescript` para confirmar que el contrato y la API coinciden.

## Mocks (`packages/shared/mocks/`, creados en la hora 0)

`inmuebles.json`, `inmueble-detalle.json`, `zonas.json`, `plan-ZI-04.json`, `publico-resumen.json`,
`publico-barrios.json`, `alertas.json`, `mapa-zonas.geojson` (copia del zip), `mapa-inmuebles.geojson`
(30 puntos), `mapa-estaciones.geojson`, `mapa-publico.geojson`, `mapa-hexagonos.geojson` (8 celdas H3 res 8 y `otros`).
Web y app los leen cuando `NEXT_PUBLIC_USAR_MOCK=1` o `EXPO_PUBLIC_USAR_MOCK=1`.
