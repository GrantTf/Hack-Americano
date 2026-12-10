import { crearCliente, type FeatureCollection, type Nivel, type TipoAmenaza } from '@territorio/shared';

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

/** Hexágonos H3 desde el cliente compartido (res 8 público, res 9 funcionario). */
export function obtenerMapaHexagonos(res: 8 | 9 = 8): Promise<FeatureCollection> {
  return api.mapaHexagonos(res) as unknown as Promise<FeatureCollection>;
}

export interface NuevoReporteCiudadano {
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m?: number;
  foto_data_url?: string;
  foto_capturada_en?: string;
  reportado_por?: string;
}

export interface RespuestaReporteCiudadano {
  id_reporte: number;
  id_zona: string | null;
  celda_h3: string | null;
  severidad_ia: Nivel | null;
  analisis_ia: string | null;
}

export async function enviarReporteCiudadano(
  payload: NuevoReporteCiudadano,
): Promise<RespuestaReporteCiudadano> {
  if (usarMock) {
    return {
      id_reporte: Math.floor(Math.random() * 900) + 100,
      id_zona: 'ZI-01',
      celda_h3: '8866220591fffff',
      severidad_ia: 'alto',
      analisis_ia:
        'Triaje mock QVAC: reporte georreferenciado almacenado para validación del administrador municipal.',
    };
  }

  const res = await fetch(`${baseUrl}/reportes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(tokenEnMemoria ? { Authorization: `Bearer ${tokenEnMemoria}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as RespuestaReporteCiudadano & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
