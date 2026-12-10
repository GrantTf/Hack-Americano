import { NextResponse } from "next/server";
import { obtenerTokenServidor } from "@/lib/sesion";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");

export async function GET(request: Request) {
  const token = await obtenerTokenServidor();
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { search } = new URL(request.url);
  const res = await fetch(`${API_BASE}/reportes${search}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({ error: "Error leyendo respuesta de la API" }));
  return NextResponse.json(data, { status: res.status });
}
