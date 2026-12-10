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

/** Hexágonos H3 desde el cliente compartido (res 8 público, res 9 funcionario). */
export function obtenerMapaHexagonos(res: 8 | 9 = 8): Promise<FeatureCollection> {
  return api.mapaHexagonos(res) as unknown as Promise<FeatureCollection>;
}
