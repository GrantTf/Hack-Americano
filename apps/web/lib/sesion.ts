import { cookies } from "next/headers";
import type { Rol, UsuarioSesion } from "@territorio/shared";

export const COOKIE_TOKEN = "tp_token";
export const COOKIE_USER = "tp_user";

export interface SesionGuardada extends UsuarioSesion {
  id_hogar?: string | null;
}

export function decodificarRolDesdeJwt(token: string): Rol | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
    const json = atob(base64 + pad);
    const payload = JSON.parse(json) as { rol?: Rol; exp?: number };
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload.rol ?? null;
  } catch {
    return null;
  }
}

export async function obtenerTokenServidor(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_TOKEN)?.value ?? null;
}

export async function obtenerSesionServidor(): Promise<SesionGuardada | null> {
  const store = await cookies();
  const token = store.get(COOKIE_TOKEN)?.value;
  if (!token) return null;

  // El rol sale siempre del JWT (lo firma la API). La cookie tp_user es JSON sin firma:
  // solo aporta datos de pantalla (nombre, id_hogar) y nunca decide permisos.
  const rolJwt = decodificarRolDesdeJwt(token);
  if (!rolJwt) return null;

  const rawUser = store.get(COOKIE_USER)?.value;
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser) as SesionGuardada;
      if (parsed && typeof parsed === "object") return { ...parsed, rol: rolJwt };
    } catch {
      // cookie dañada: seguimos solo con el JWT
    }
  }

  return { id: 0, nombre: "Usuario", rol: rolJwt };
}

export function rutaInicioPorRol(rol: Rol): string {
  if (rol === "admin" || rol === "funcionario") return "/panel";
  if (rol === "ciudadano") return "/mi-hogar";
  return "/";
}
