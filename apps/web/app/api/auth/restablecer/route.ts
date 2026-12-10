import { NextResponse } from "next/server";
import { obtenerApi } from "@/lib/api";
import { COOKIE_TOKEN, COOKIE_USER, rutaInicioPorRol, type SesionGuardada } from "@/lib/sesion";

/** Cambia la contraseña con el permiso del código y deja la sesión iniciada. */
export async function POST(request: Request) {
  try {
    const { token_verificacion, password } = (await request.json()) as {
      token_verificacion?: string; password?: string;
    };
    if (!token_verificacion || !password) {
      return NextResponse.json({ error: "Falta la nueva contraseña." }, { status: 400 });
    }
    const respuesta = await obtenerApi().restablecer(token_verificacion, password);
    const usuario: SesionGuardada = {
      id: respuesta.usuario.id,
      nombre: respuesta.usuario.nombre,
      rol: respuesta.usuario.rol,
      id_hogar: null,
    };
    const res = NextResponse.json({ usuario, redirectTo: rutaInicioPorRol(usuario.rol) });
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No pudimos cambiar la contraseña." },
      { status: 400 }
    );
  }
}
