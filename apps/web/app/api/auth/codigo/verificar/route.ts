import { NextResponse } from "next/server";
import type { PropositoCodigo } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";

/** Revisa el código. Si es correcto devuelve el permiso temporal para crear o cambiar la contraseña. */
export async function POST(request: Request) {
  try {
    const { email, proposito, codigo } = (await request.json()) as {
      email?: string; proposito?: PropositoCodigo; codigo?: string;
    };
    if (!email || !codigo || (proposito !== "registro" && proposito !== "recuperar")) {
      return NextResponse.json({ error: "Escribe el código de 6 números." }, { status: 400 });
    }
    return NextResponse.json(await obtenerApi().verificarCodigo(email, proposito, codigo));
  } catch (err) {
    const status = (err as { status?: number }).status === 429 ? 429 : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No pudimos revisar el código." },
      { status }
    );
  }
}
