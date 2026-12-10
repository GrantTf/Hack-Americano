import { NextResponse } from "next/server";
import type { Registro } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { COOKIE_TOKEN, COOKIE_USER, rutaInicioPorRol, type SesionGuardada } from "@/lib/sesion";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Registro>;
    if (!body.email || !body.password || !body.nombre) {
      return NextResponse.json(
        { error: "Nombre, correo y contraseña son obligatorios." },
        { status: 400 }
      );
    }

    const respuesta = await obtenerApi().registro({
      email: body.email,
      password: body.password,
      nombre: body.nombre,
      zonas: Array.isArray(body.zonas) ? body.zonas : [],
      acepta_notificaciones: Boolean(body.acepta_notificaciones),
      token_verificacion: body.token_verificacion,
    });

    const usuario: SesionGuardada = {
      id: respuesta.usuario.id,
      nombre: respuesta.usuario.nombre,
      rol: respuesta.usuario.rol,
      id_hogar: null,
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
    const mensaje = err instanceof Error ? err.message : "No fue posible completar el registro.";
    // 429 (demasiados intentos) se pasa tal cual para que el formulario muestre cuánto esperar.
    const status = (err as { status?: number }).status === 429 ? 429 : 400;
    return NextResponse.json({ error: mensaje }, { status });
  }
}
