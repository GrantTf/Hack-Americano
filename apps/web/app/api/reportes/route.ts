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

export async function POST(request: Request) {
  const token = await obtenerTokenServidor();
  const body = await request.json();

  const res = await fetch(`${API_BASE}/reportes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({ error: "Error enviando reporte a la API" }));
  return NextResponse.json(data, { status: res.status });
}
