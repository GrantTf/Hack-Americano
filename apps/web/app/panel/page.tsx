import type { FeatureCollection, FiltrosInmuebles, Nivel, TipoAmenaza } from "@territorio/shared";
import { obtenerApi, USAR_MOCK } from "@/lib/api";
import { obtenerTokenServidor } from "@/lib/sesion";
import { PanelCliente } from "./PanelCliente";

const NIVELES_VALIDOS = new Set<Nivel>(["bajo", "medio", "alto", "critico"]);
const AMENAZAS_VALIDAS = new Set<TipoAmenaza>([
  "inundacion",
  "deslizamiento",
  "incendio_forestal",
]);

interface PanelPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PanelPage({ searchParams }: PanelPageProps) {
  const sp = await searchParams;
  const token = await obtenerTokenServidor();
  const api = obtenerApi(token);

  const zona = typeof sp.zona === "string" ? sp.zona : "";
  const barrio = typeof sp.barrio === "string" ? sp.barrio : "";
  const tipoAmenazaRaw = typeof sp.tipo_amenaza === "string" ? sp.tipo_amenaza : "";
  const tipo_amenaza = AMENAZAS_VALIDAS.has(tipoAmenazaRaw as TipoAmenaza)
    ? (tipoAmenazaRaw as TipoAmenaza)
    : undefined;

  const nivelRaw = typeof sp.nivel === "string" ? sp.nivel : "";
  const niveles = nivelRaw
    .split(",")
    .map((n) => n.trim())
    .filter((n): n is Nivel => NIVELES_VALIDOS.has(n as Nivel));

  const construccion_nueva = sp.construccion_nueva === "true";
  const pagina = Math.max(1, Number(typeof sp.pagina === "string" ? sp.pagina : "1") || 1);
  const porPagina = 50;

  const filtros: FiltrosInmuebles = {
    zona: zona || undefined,
    barrio: barrio || undefined,
    tipo_amenaza,
    nivel: niveles.length ? niveles : undefined,
    construccion_nueva: construccion_nueva || undefined,
    pagina,
    por_pagina: porPagina,
  };

  const [zonas, paginaInmueblesRaw, mapaZonas, mapaInmueblesRaw, mapaHexagonos] =
    await Promise.all([
      api.zonas(),
      api.inmuebles(filtros),
      api.mapaZonas(),
      api.mapaInmuebles({ ...filtros, pagina: undefined, por_pagina: undefined }),
      api.mapaHexagonos(9),
    ]);

  // En modo mock, sincronizamos filtros localmente sobre los mocks devueltos por @territorio/shared
  let inmuebles = paginaInmueblesRaw.datos;
  let totalInmuebles = paginaInmueblesRaw.total;
  let mapaInmuebles: FeatureCollection = mapaInmueblesRaw;

  if (USAR_MOCK) {
    const nivelSet = niveles.length ? new Set(niveles) : null;
    const barrioQ = barrio.toLowerCase();

    inmuebles = inmuebles.filter((i) => {
      if (zona && i.id_zona !== zona) return false;
      if (barrioQ && !i.barrio.toLowerCase().includes(barrioQ)) return false;
      if (tipo_amenaza && i.tipo_amenaza !== tipo_amenaza) return false;
      if (nivelSet && !nivelSet.has(i.nivel)) return false;
      if (construccion_nueva && !i.alerta_construccion_nueva) return false;
      return true;
    });
    totalInmuebles = inmuebles.length;

    mapaInmuebles = {
      type: "FeatureCollection",
      features: mapaInmueblesRaw.features.filter((f) => {
        const p = f.properties;
        if (zona && p.id_zona !== zona) return false;
        if (tipo_amenaza && p.tipo_amenaza !== tipo_amenaza) return false;
        if (nivelSet && !nivelSet.has(p.nivel as Nivel)) return false;
        if (construccion_nueva && !p.alerta_construccion_nueva) return false;
        return true;
      }),
    };
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-black text-marca-azul">
          Panel de priorización de riesgo territorial
        </h1>
        <p className="text-base text-marca-gris">
          Identifica dónde se concentra el riesgo, filtra por zona o amenaza y abre cualquier
          inmueble para ver la explicación de su puntaje.
        </p>
      </header>

      <PanelCliente
        zonas={zonas}
        inmuebles={inmuebles}
        totalInmuebles={totalInmuebles}
        pagina={paginaInmueblesRaw.pagina}
        porPagina={paginaInmueblesRaw.por_pagina}
        mapaZonas={mapaZonas}
        mapaInmuebles={mapaInmuebles}
        mapaHexagonos={mapaHexagonos}
        filtrosIniciales={{
          zona,
          barrio,
          tipo_amenaza: tipo_amenaza ?? "",
          niveles,
          construccion_nueva,
        }}
      />
    </div>
  );
}
