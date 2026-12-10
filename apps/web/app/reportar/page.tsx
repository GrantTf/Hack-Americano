import { obtenerSesionServidor } from "@/lib/sesion";
import { ReporteForm } from "./ReporteForm";

export const metadata = {
  title: "Reportar evento · Territorio Previene",
};

export default async function ReportarPage() {
  const sesion = await obtenerSesionServidor();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-xl bg-marca-azul p-6 text-marca-blanco">
        <h1 className="text-2xl font-black sm:text-3xl">Reportar accidente o evento</h1>
        <p className="mt-2 text-sm text-marca-blanco/90 sm:text-base">
          Informa deslizamientos, inundaciones o incendios forestales adjuntando una foto. Las
          coordenadas GPS del lugar se almacenan automáticamente junto con la celda H3 para que el
          administrador municipal y la IA local <strong>QVAC</strong> prioricen la atención.
        </p>
      </div>

      <ReporteForm nombreUsuario={sesion?.nombre} />
    </main>
  );
}
