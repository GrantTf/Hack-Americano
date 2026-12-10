import { NextResponse } from "next/server";
import { ErrorCliente, type Rol } from "@territorio/shared";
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
        { error: "Revisa el correo y la contraseña antes de continuar." },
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

    const token =
      USAR_MOCK && !respuesta.token.includes(".")
        ? `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(
            JSON.stringify({
              sub: usuario.id,
              rol: usuario.rol,
              exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
            })
          ).toString("base64url")}.mock`
        : respuesta.token;

    res.cookies.set(COOKIE_TOKEN, token, cookieOpts);
    res.cookies.set(COOKIE_USER, JSON.stringify(usuario), cookieOpts);

    return res;
  } catch (err) {
    if (err instanceof ErrorCliente && err.status === 429) {
      return NextResponse.json(
        { error: "Demasiados intentos. Espera un minuto y vuelve a intentar." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Correo o contraseña incorrectos." },
      { status: 401 }
    );
  }
}
