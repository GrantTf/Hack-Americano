import Link from "next/link";
import { notFound } from "next/navigation";
import { puede, type Rol } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";
import { ETIQUETA_AMENAZA } from "@/lib/formatos";
import { BadgeNivel } from "@/components/BadgeNivel";
import { PlanZonaCliente } from "./PlanZonaCliente";

interface PlanZonaPageProps {
  params: Promise<{ id: string }>;
}

export default async function PlanZonaPage({ params }: PlanZonaPageProps) {
  const { id } = await params;
  const [token, sesion] = await Promise.all([obtenerTokenServidor(), obtenerSesionServidor()]);
  const rol: Rol = sesion?.rol ?? "anonimo";

  let plan;
  try {
    plan = await obtenerApi(token).plan(decodeURIComponent(id));
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        href={`/panel?zona=${encodeURIComponent(plan.zona.id_zona)}`}
        className="no-print inline-block text-sm font-bold text-marca-azul hover:underline"
      >
        ← Ver inmuebles de {plan.zona.id_zona} en el panel
      </Link>

      <div className="hidden print:flex print:items-center print:justify-between print:border-b-2 print:border-marca-azul print:pb-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-ungrd.png" alt="UNGRD" width={28} height={42} className="h-10 w-auto" />
          <div>
            <p className="text-base font-black text-marca-azul">
              GeoVigía · Plan de Prevención por Zona
            </p>
            <p className="text-xs text-marca-gris">
              Proyecto UNGRD · Unidad Nacional para la Gestión del Riesgo de Desastres · Ley 1523 de 2012
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-marca-azul">{plan.zona.id_zona}</span>
      </div>

      <header className="flex flex-col justify-between gap-4 rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-sm font-bold uppercase tracking-wider text-marca-gris">
            Plan de prevención · {plan.zona.id_zona} · {ETIQUETA_AMENAZA[plan.zona.tipo_amenaza]}
          </span>
          <h1 className="mt-1 text-3xl font-black text-marca-azul">{plan.zona.nombre_zona}</h1>
          <p className="mt-1 text-base text-marca-gris">
            {plan.zona.inmuebles} inmuebles evaluados · Puntaje promedio{" "}
            <strong className="text-marca-azul">{plan.zona.puntaje_promedio}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BadgeNivel nivel="critico" tamano="sm" />
          <span className="text-sm font-bold text-marca-azul">{plan.zona.por_nivel.critico}</span>
          <BadgeNivel nivel="alto" tamano="sm" />
          <span className="text-sm font-bold text-marca-azul">{plan.zona.por_nivel.alto}</span>
          <BadgeNivel nivel="medio" tamano="sm" />
          <span className="text-sm font-bold text-marca-azul">{plan.zona.por_nivel.medio}</span>
          <BadgeNivel nivel="bajo" tamano="sm" />
          <span className="text-sm font-bold text-marca-azul">{plan.zona.por_nivel.bajo}</span>
        </div>
      </header>

      <PlanZonaCliente
        planInicial={plan}
        puedeEditarPlan={puede(rol, "planes:editar")}
        puedeEnviarAlerta={puede(rol, "notificaciones:enviar")}
      />
    </div>
  );
}
