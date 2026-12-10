import { redirect } from "next/navigation";
import { puede } from "@territorio/shared";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";
import {
  AdminReportesCliente,
  type ReporteCiudadanoItem,
  type ResumenReportes,
} from "./AdminReportesCliente";

export const metadata = {
  title: "Reportes ciudadanos · Análisis QVAC · Territorio Previene",
};

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api").replace(/\/$/, "");

export default async function AdminReportesPage() {
  const sesion = await obtenerSesionServidor();
  if (!sesion || !puede(sesion.rol, "usuarios:gestionar")) {
    redirect("/login?next=/admin/reportes");
  }

  const token = await obtenerTokenServidor();
  let reportes: ReporteCiudadanoItem[] = [];
  let resumen: ResumenReportes = {
    total: 0,
    pendientes: 0,
    en_revision: 0,
    verificados: 0,
    criticos_altos: 0,
  };
  let errorCarga: string | null = null;

  try {
    const res = await fetch(`${API_BASE}/reportes`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        reportes: ReporteCiudadanoItem[];
        resumen: ResumenReportes;
      };
      reportes = data.reportes ?? [];
      resumen = data.resumen ?? resumen;
    } else {
      errorCarga = `No se pudieron cargar los reportes desde la API (HTTP ${res.status}).`;
    }
  } catch {
    errorCarga = "No se pudo conectar con la API de reportes.";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-marca-azul sm:text-3xl">
          Análisis de reportes ciudadanos (QVAC)
        </h1>
        <p className="mt-1 text-sm text-marca-gris sm:text-base">
          Revisión administrativa de deslizamientos, inundaciones e incendios reportados con foto y
          coordenadas GPS, enriquecidos con zona PostGIS, celda H3 y triaje QVAC.
        </p>
      </div>

      {errorCarga ? (
        <div className="mb-4 rounded-lg border border-riesgo-critico bg-riesgo-critico/10 p-4 text-sm font-semibold text-riesgo-critico">
          {errorCarga}
        </div>
      ) : null}

      <AdminReportesCliente reportesIniciales={reportes} resumenInicial={resumen} />
    </main>
  );
}
