import { NextResponse } from "next/server";
import { obtenerTokenServidor } from "@/lib/sesion";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const token = await obtenerTokenServidor();
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const res = await fetch(`${API_BASE}/reportes/${encodeURIComponent(id)}/estado`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({ error: "Error actualizando estado" }));
  return NextResponse.json(data, { status: res.status });
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const token = await obtenerTokenServidor();
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { id } = await context.params;

  const res = await fetch(`${API_BASE}/reportes/${encodeURIComponent(id)}/analizar`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await res.json().catch(() => ({ error: "Error ejecutando análisis QVAC" }));
  return NextResponse.json(data, { status: res.status });
}
