import { NextResponse } from "next/server";
import { obtenerTokenServidor } from "@/lib/sesion";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");

export async function POST() {
  const token = await obtenerTokenServidor();
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const res = await fetch(`${API_BASE}/reportes/analizar-resumen`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await res.json().catch(() => ({ error: "Error ejecutando análisis QVAC" }));
  return NextResponse.json(data, { status: res.status });
}
