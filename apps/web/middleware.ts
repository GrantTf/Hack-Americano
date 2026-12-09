import { NextResponse, type NextRequest } from "next/server";
import { puede, type Permiso, type Rol } from "@territorio/shared";
import { COOKIE_TOKEN, COOKIE_USER, decodificarRolDesdeJwt } from "@/lib/sesion";

const REGLAS_RUTA: { prefijo: string; permiso: Permiso }[] = [
  { prefijo: "/panel", permiso: "inmuebles:leer" },
  { prefijo: "/mi-hogar", permiso: "mi_hogar:leer" },
  { prefijo: "/admin", permiso: "usuarios:gestionar" },
];

function obtenerRolDeRequest(request: NextRequest): Rol {
  const token = request.cookies.get(COOKIE_TOKEN)?.value;
  if (!token) return "anonimo";

  const rawUser = request.cookies.get(COOKIE_USER)?.value;
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser) as { rol?: Rol };
      if (parsed.rol) return parsed.rol;
    } catch {
      // ignorar
    }
  }

  return decodificarRolDesdeJwt(token) ?? "anonimo";
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const regla = REGLAS_RUTA.find(
    (r) => pathname === r.prefijo || pathname.startsWith(`${r.prefijo}/`)
  );
  if (!regla) return NextResponse.next();

  const rol = obtenerRolDeRequest(request);
  if (puede(rol, regla.permiso)) {
    return NextResponse.next();
  }

  if (rol === "anonimo") {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const destino = rol === "ciudadano" ? "/mi-hogar" : "/panel";
  return NextResponse.redirect(new URL(destino, request.url));
}

export const config = {
  matcher: ["/panel/:path*", "/mi-hogar/:path*", "/admin/:path*"],
};
