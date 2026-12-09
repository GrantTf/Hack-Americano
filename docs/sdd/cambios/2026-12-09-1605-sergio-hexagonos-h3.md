# Cambio · Mapa en hexágonos H3 (`packages/shared` y `contracts/api.md`)

- **Dueño:** Sergio (`sergio/mapa`) · **Afecta a:** Gianca (`packages/shared/**`, `contracts/api.md`), Isa (`apps/web`), Sergio (`apps/api/src/mapa/`, `apps/mobile`)
- **Estado:** propuesto e implementado en `apps/api/src/mapa/` y `apps/mobile/` (con respaldo local mientras se aplica en `packages/shared`)

## Por qué

Según el requerimiento agregado en `docs/sdd/specs/sergio.md`, se incorpora una capa espacial en hexágonos **H3** (`h3_postgis`) para:
- Mostrar riesgo agregado sin sesgo de orientación y cumpliendo Ley 1581 (`res=8` público, celdas con `< 5` inmuebles agrupadas en `otros`; `res=9` exclusivo para `inmuebles:leer`).
- Consultar vecinos inmediatos (`h3_grid_disk(celda, k)`) alrededor de un evento o estación.

## Propuesta para `contracts/api.md`

Agregar en la sección **Sergio · `/mapa`, `/zonas`**:

| Método y ruta | Rol | Respuesta |
| --- | --- | --- |
| `GET /mapa/hexagonos?res=8\|9` | público (`res=8`) / `inmuebles:leer` (`res=9`) | `HexagonosFeatureCollection` en EPSG:4326. Sin `inmuebles:leer`, `res=9` da 401/403 y las celdas con `< 5` inmuebles se agrupan en `otros`. |
| `GET /mapa/hexagonos/:celda/vecinos?k=1` | público / `inmuebles:leer` | `HexagonosFeatureCollection` del anillo `h3_grid_disk(celda, k)` (`k` entre 1 y 3), con `es_centro: boolean`. |

## Propuesta para `packages/shared` (archivo caliente de Gianca)

### 1. `packages/shared/src/tipos.ts`

```ts
export interface HexagonoRiesgo {
  celda: string;
  resolucion: number;
  inmuebles: number;
  puntaje_promedio: number;
  nivel_predominante: Nivel;
  personas_expuestas: number;
  eventos_historicos: number;
  es_centro?: boolean;
}

export interface ResumenOtrosHexagonos {
  celdas: number;
  inmuebles: number;
  puntaje_promedio: number;
  personas_expuestas: number;
  eventos_historicos: number;
  nivel_predominante: Nivel;
}

export interface HexagonosFeatureCollection extends FeatureCollection<HexagonoRiesgo> {
  otros?: ResumenOtrosHexagonos | null;
}
```

### 2. `packages/shared/src/cliente.ts`

```ts
mapaHexagonos: (res: 8 | 9 = 8) =>
  pedir<HexagonosFeatureCollection>('GET', '/mapa/hexagonos', {
    query: { res },
    mock: async () => (await mocks()).mapaHexagonos,
  }),
mapaHexagonoVecinos: (celda: string, k = 1) =>
  pedir<HexagonosFeatureCollection>('GET', `/mapa/hexagonos/${encodeURIComponent(celda)}/vecinos`, {
    query: { k },
    mock: async () => (await mocks()).mapaHexagonos,
  }),
```

### 3. `packages/shared/mocks/mapa-hexagonos.geojson`

Crear mock con 5–8 hexágonos `res=8` sobre Barranquilla (`[-74.84..-74.78, 10.95..11.02]`) con `inmuebles >= 5` y un objeto `otros` agregado, exportado desde `packages/shared/mocks/index.ts` como `mapaHexagonos`.
