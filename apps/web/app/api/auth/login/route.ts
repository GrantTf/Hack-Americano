import { NextResponse } from "next/server";
import type { Rol } from "@territorio/shared";
import { obtenerApi, USAR_MOCK } from "@/lib/api";
import { COOKIE_TOKEN, COOKIE_USER, rutaInicioPorRol, type SesionGuardada } from "@/lib/sesion";

const DEMO_USUARIOS: Record<string, SesionGuardada> = {
  "admin@territorio.demo": { id: 1, nombre: "Admin (demo)", rol: "admin", id_hogar: null },
  "riesgo@territorio.demo": { id: 2, nombre: "Riesgo (demo)", rol: "funcionario", id_hogar: null },
  "planeacion@territorio.demo": { id: 3, nombre: "Planeación (demo)", rol: "funcionario", id_hogar: null },
  "campo@territorio.demo": { id: 4, nombre: "Campo (demo)", rol: "funcionario", id_hogar: null },
  "ciudadana.esperanza@territorio.demo": {
    id: 5,
    nombre: "Ciudadana La Esperanza",
    rol: "ciudadano",
    id_hogar: "HOG-00007",
  },
  "ciudadano.altobonito@territorio.demo": {
    id: 6,
    nombre: "Ciudadano Alto Bonito",
    rol: "ciudadano",
    id_hogar: "HOG-00652",
  },
  "vecino@territorio.demo": {
    id: 8,
    nombre: "Vecino sin hogar vinculado",
    rol: "ciudadano",
    id_hogar: null,
  },
};

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };
    if (!email || !password) {
      return NextResponse.json(
        { error: "Ingresa tu correo electrónico y contraseña." },
        { status: 400 }
      );
    }

    const respuesta = await obtenerApi().login(email, password);
    const correoNorm = email.trim().toLowerCase();
    const usuario: SesionGuardada =
      USAR_MOCK && DEMO_USUARIOS[correoNorm]
        ? DEMO_USUARIOS[correoNorm]
        : {
            id: respuesta.usuario.id,
            nombre: respuesta.usuario.nombre,
            rol: respuesta.usuario.rol as Rol,
          };

    const res = NextResponse.json({
      usuario,
      redirectTo: rutaInicioPorRol(usuario.rol),
    });

    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    };

    res.cookies.set(COOKIE_TOKEN, respuesta.token, cookieOpts);
    res.cookies.set(COOKIE_USER, JSON.stringify(usuario), cookieOpts);

    return res;
  } catch (err) {
    const mensaje = err instanceof Error ? err.message : "Credenciales inválidas.";
    // 429 (demasiados intentos) se pasa tal cual para que el formulario muestre cuánto esperar.
    const status = (err as { status?: number }).status === 429 ? 429 : 401;
    return NextResponse.json({ error: mensaje }, { status });
  }
}
