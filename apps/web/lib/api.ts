import { crearCliente } from "@territorio/shared";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";
export const USAR_MOCK = process.env.NEXT_PUBLIC_USAR_MOCK !== "0";

/**
 * Instancia única de crearCliente() desde @territorio/shared.
 * No se escriben llamadas fetch propias hacia la API del backend.
 */
export function obtenerApi(token?: string | null) {
  return crearCliente({
    baseUrl: BASE_URL,
    usarMock: USAR_MOCK,
    obtenerToken: () => token ?? null,
  });
}

export const api = obtenerApi();
