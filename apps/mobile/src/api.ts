import { crearCliente, type FeatureCollection } from '@territorio/shared';

let tokenEnMemoria: string | null = null;

export function establecerTokenMemoria(token: string | null): void {
  tokenEnMemoria = token;
}

const baseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3000/api';

const usarMock = process.env.EXPO_PUBLIC_USAR_MOCK === '1';

/**
 * Cliente HTTP compartido de `@territorio/shared`.
 * La app nunca usa `fetch` directo a la API.
 */
export const api = crearCliente({
  baseUrl,
  usarMock,
  obtenerToken: () => tokenEnMemoria,
});

export const estaUsandoMock = usarMock;

/**
 * Mock local de respaldo para hexágonos H3 res=8 mientras Gianca aplica
 * `docs/sdd/cambios/2026-12-09-1605-sergio-hexagonos-h3.md` en `@territorio/shared`.
 */
const MOCK_HEXAGONOS_H3: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-74.812, 10.996],
            [-74.807, 10.999],
            [-74.802, 10.996],
            [-74.802, 10.99],
            [-74.807, 10.987],
            [-74.812, 10.99],
            [-74.812, 10.996],
          ],
        ],
      },
      properties: {
        celda: '8866220591fffff',
        resolucion: 8,
        inmuebles: 24,
        puntaje_promedio: 82.4,
        nivel_predominante: 'critico',
        personas_expuestas: 94,
        eventos_historicos: 4,
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-74.802, 10.996],
            [-74.797, 10.999],
            [-74.792, 10.996],
            [-74.792, 10.99],
            [-74.797, 10.987],
            [-74.802, 10.99],
            [-74.802, 10.996],
          ],
        ],
      },
      properties: {
        celda: '8866220593fffff',
        resolucion: 8,
        inmuebles: 18,
        puntaje_promedio: 67.1,
        nivel_predominante: 'alto',
        personas_expuestas: 63,
        eventos_historicos: 2,
      },
    },
    {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-74.822, 10.996],
            [-74.817, 10.999],
            [-74.812, 10.996],
            [-74.812, 10.99],
            [-74.817, 10.987],
            [-74.822, 10.99],
            [-74.822, 10.996],
          ],
        ],
      },
      properties: {
        celda: '8866220595fffff',
        resolucion: 8,
        inmuebles: 14,
        puntaje_promedio: 49.5,
        nivel_predominante: 'medio',
        personas_expuestas: 41,
        eventos_historicos: 1,
      },
    },
  ],
};

/**
 * Usa `api.mapaHexagonos(res)` cuando esté disponible en `@territorio/shared`;
 * de lo contrario devuelve el mock H3 res=8 sin hacer `fetch` directo.
 */
export async function obtenerMapaHexagonos(res: 8 | 9 = 8): Promise<FeatureCollection> {
  const clienteExt = api as unknown as {
    mapaHexagonos?: (r?: 8 | 9) => Promise<FeatureCollection>;
  };
  if (typeof clienteExt.mapaHexagonos === 'function') {
    return clienteExt.mapaHexagonos(res);
  }
  return MOCK_HEXAGONOS_H3;
}
