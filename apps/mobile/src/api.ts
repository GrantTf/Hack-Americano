import {
  crearCliente,
  type FeatureCollection,
  type NuevoReporteCiudadano,
  type ReporteCiudadano,
} from '@territorio/shared';

let tokenEnMemoria: string | null = null;

export function establecerTokenMemoria(token: string | null): void {
  tokenEnMemoria = token;
}

const baseUrl =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3000/api';

const usarMock = process.env.EXPO_PUBLIC_USAR_MOCK === '1';

/**
 * Cliente HTTP compartido de `@territorio/shared`.
 */
export const api = crearCliente({
  baseUrl,
  usarMock,
  obtenerToken: () => tokenEnMemoria,
});

export const estaUsandoMock = usarMock;

/** Base de la API, para enlaces que se abren fuera de la app (p. ej. descargar CSV). */
export const URL_API = baseUrl;

/** Hexágonos H3 desde el cliente compartido (res 8 público, res 9 funcionario). */
export function obtenerMapaHexagonos(res: 8 | 9 = 8): Promise<FeatureCollection> {
  return api.mapaHexagonos(res) as unknown as Promise<FeatureCollection>;
}

/** Crea un reporte ciudadano (requiere sesión) con el cliente compartido. */
export function enviarReporteCiudadano(datos: NuevoReporteCiudadano): Promise<ReporteCiudadano> {
  return api.crearReporte(datos);
}
