import { obtenerApi } from "@/lib/api";
import { MapaPublico } from "@/components/MapaPublico";
import { formatearNumero } from "@/lib/formatos";
import { TablaBarrios } from "./TablaBarrios";

export default async function BarriosPage() {
  const api = obtenerApi();
  // Vista pública: solo endpoints públicos agregados (Ley 1581)
  const [datosBarrios, mapaPublico, mapaZonas, mapaHexagonos] = await Promise.all([
    api.publicoBarrios(),
    api.mapaPublico(),
    api.mapaZonas(),
    api.mapaHexagonos(8),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-black text-marca-azul">Riesgo por barrio</h1>
        <p className="max-w-3xl text-base text-marca-gris">
          Consolidado de{" "}
          <strong className="text-marca-azul">{formatearNumero(datosBarrios.inmuebles)}</strong>{" "}
          inmuebles y{" "}
          <strong className="text-marca-azul">
            {formatearNumero(datosBarrios.personas_expuestas)}
          </strong>{" "}
          personas expuestas agrupadas por barrio. Los grupos con menos de 5 inmuebles se integran
          en «otros» conforme a la Ley 1581 de 2012.
        </p>
      </header>

      <MapaPublico
        mapaPublico={mapaPublico}
        mapaZonas={mapaZonas}
        mapaHexagonos={mapaHexagonos}
        altura="h-[380px]"
      />

      <TablaBarrios barrios={datosBarrios.por_barrio} />
    </div>
  );
}
