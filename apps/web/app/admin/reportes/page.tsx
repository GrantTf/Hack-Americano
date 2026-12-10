import { redirect } from "next/navigation";
import { puede } from "@territorio/shared";
import type { AlertaPropuesta } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { AlertasPorAprobar } from "./AlertasPorAprobar";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";
import {
  AdminReportesCliente,
  type ReporteCiudadanoItem,
  type ResumenReportes,
} from "./AdminReportesCliente";

export const metadata = {
  title: "Reportes ciudadanos · Análisis QVAC · GeoVigía",
};

export default async function AdminReportesPage() {
  const sesion = await obtenerSesionServidor();
  if (!sesion || !puede(sesion.rol, "notificaciones:enviar")) {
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
  let zonas: { id_zona: string; nombre_zona: string }[] = [];
  let propuestas: AlertaPropuesta[] = [];

  try {
    const cliente = obtenerApi(token);
    const [data, listaZonas, pendientes] = await Promise.all([
      cliente.reportes(),
      cliente.zonas().catch(() => []),
      cliente.alertasPropuestas().catch(() => [] as AlertaPropuesta[]),
    ]);
    propuestas = pendientes;
    zonas = listaZonas.map((z) => ({ id_zona: z.id_zona, nombre_zona: z.nombre_zona }));
    reportes = data.reportes ?? [];
    resumen = data.resumen ?? resumen;
  } catch (err) {
    errorCarga = err instanceof Error ? `No se pudieron cargar los reportes: ${err.message}` : "No se pudo conectar con la API de reportes.";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-marca-azul sm:text-3xl">
          Análisis de reportes ciudadanos (QVAC)
        </h1>
        <p className="mt-1 text-sm text-marca-gris sm:text-base">
          Revisión por administradores y funcionarios de deslizamientos, inundaciones e incendios
          reportados con foto y coordenadas GPS, enriquecidos con zona PostGIS, celda H3 y triaje
          QVAC. Tú decides si amerita emitir una alerta push.
        </p>
      </div>

      {errorCarga ? (
        <div className="mb-4 rounded-lg border border-riesgo-critico bg-riesgo-critico/10 p-4 text-sm font-semibold text-riesgo-critico">
          {errorCarga}
        </div>
      ) : null}

      {puede(sesion.rol, "notificaciones:enviar") && <AlertasPorAprobar iniciales={propuestas} />}
      <AdminReportesCliente
        reportesIniciales={reportes}
        resumenInicial={resumen}
        zonas={zonas}
        puedeAlertar={puede(sesion.rol, "notificaciones:enviar")}
      />
    </main>
  );
}
