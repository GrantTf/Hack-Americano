import { NextResponse } from "next/server";
import type { PropositoCodigo } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";

/** Pide a la API que envíe el código de 6 números al correo. */
export async function POST(request: Request) {
  try {
    const { email, proposito } = (await request.json()) as { email?: string; proposito?: PropositoCodigo };
    if (!email || (proposito !== "registro" && proposito !== "recuperar")) {
      return NextResponse.json({ error: "Escribe tu correo." }, { status: 400 });
    }
    return NextResponse.json(await obtenerApi().pedirCodigo(email, proposito));
  } catch (err) {
    const status = (err as { status?: number }).status ?? 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No pudimos enviar el código." },
      { status: status >= 400 && status < 600 ? status : 400 }
    );
  }
}
