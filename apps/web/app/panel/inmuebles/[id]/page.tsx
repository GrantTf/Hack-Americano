import Link from "next/link";
import { notFound } from "next/navigation";
import { puede, type Nivel, type Rol } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";
import { BadgeNivel } from "@/components/BadgeNivel";
import { ETIQUETA_AMENAZA } from "@/lib/formatos";
import { NotificarHogarForm } from "./NotificarHogarForm";

const BARRA_NIVEL: Record<Nivel, string> = {
  bajo: "bg-riesgo-bajo",
  medio: "bg-riesgo-medio",
  alto: "bg-riesgo-alto",
  critico: "bg-riesgo-critico",
};

interface InmuebleDetallePageProps {
  params: Promise<{ id: string }>;
}

export default async function InmuebleDetallePage({ params }: InmuebleDetallePageProps) {
  const { id } = await params;
  const [token, sesion] = await Promise.all([obtenerTokenServidor(), obtenerSesionServidor()]);
  const rol: Rol = sesion?.rol ?? "anonimo";

  let inmueble;
  try {
    inmueble = await obtenerApi(token).inmueble(decodeURIComponent(id));
  } catch {
    notFound();
  }

  const puedeEnviarNotif = puede(rol, "notificaciones:enviar");
  const { explicacion } = inmueble;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/panel" className="text-sm font-bold text-marca-azul hover:underline">
          ← Volver al panel
        </Link>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/panel/zonas/${encodeURIComponent(inmueble.id_zona)}`}
            className="inline-flex min-h-[44px] items-center rounded-md border-2 border-marca-azul bg-marca-blanco px-4 py-2 text-sm font-bold text-marca-azul hover:bg-marca-grisClaro/20"
          >
            Plan de zona {inmueble.id_zona}
          </Link>
          <Link
            href={`/panel/inmuebles/${encodeURIComponent(inmueble.id_inmueble)}/ficha`}
            className="inline-flex min-h-[44px] items-center rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco hover:opacity-90"
          >
            Ficha imprimible para la familia
          </Link>
        </div>
      </div>

      <section className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold uppercase tracking-wider text-marca-gris">
                {inmueble.id_zona} · {ETIQUETA_AMENAZA[inmueble.tipo_amenaza]}
              </span>
              {inmueble.alerta_construccion_nueva && (
                <span className="rounded-sm bg-marca-amarillo px-2 py-0.5 text-xs font-extrabold text-marca-azul">
                  Construcción nueva (2026)
                </span>
              )}
            </div>
            <h1 className="text-3xl font-black text-marca-azul">{inmueble.id_inmueble}</h1>
            <p className="text-base text-marca-gris">
              {inmueble.direccion_aprox} · Barrio{" "}
              <strong className="text-marca-azul">{inmueble.barrio}</strong>
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <BadgeNivel nivel={inmueble.nivel} tamano="lg" />
            <div className="text-4xl font-extrabold text-marca-azul">
              {inmueble.puntaje.toFixed(1)}
              <span className="text-lg font-normal text-marca-gris"> / 100</span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="h-4 w-full overflow-hidden rounded-full bg-marca-grisClaro/60">
            <div
              className={`h-full rounded-full ${BARRA_NIVEL[inmueble.nivel]}`}
              style={{ width: `${Math.min(100, Math.max(2, inmueble.puntaje))}%` }}
            />
          </div>
        </div>

        <div className="mt-5 rounded-md border-l-4 border-marca-azul bg-marca-grisClaro/25 p-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-marca-azul">
            Por qué tiene este puntaje
          </h2>
          <p className="mt-1 text-lg font-bold text-marca-azul">{explicacion.texto}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { titulo: "Amenaza", valor: explicacion.amenaza, max: 40 },
          { titulo: "Vulnerabilidad física", valor: explicacion.fisica, max: 35 },
          { titulo: "Vulnerabilidad social", valor: explicacion.social, max: 25 },
        ].map((comp) => {
          const pct = Math.min(100, Math.round((comp.valor / comp.max) * 100));
          return (
            <div
              key={comp.titulo}
              className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm"
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-base font-bold text-marca-azul">{comp.titulo}</h3>
                <span className="text-2xl font-extrabold text-marca-azul">
                  {comp.valor.toFixed(1)}
                  <span className="text-sm font-normal text-marca-gris"> / {comp.max}</span>
                </span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-marca-grisClaro/60">
                <div className="h-full rounded-full bg-marca-azul" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-marca-gris">{pct}% del máximo del componente</p>
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm lg:col-span-2">
          <h2 className="text-xl font-extrabold text-marca-azul">Desglose de factores</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-marca-grisClaro text-left text-sm">
              <thead>
                <tr className="text-xs uppercase text-marca-azul">
                  <th className="py-2 pr-4 font-bold">Variable</th>
                  <th className="py-2 pr-4 font-bold">Valor observado</th>
                  <th className="py-2 text-right font-bold">Aporte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-marca-grisClaro/60">
                {explicacion.detalle.map((f) => (
                  <tr key={f.variable}>
                    <td className="py-2.5 pr-4 font-semibold text-marca-azul">{f.variable}</td>
                    <td className="py-2.5 pr-4 text-marca-gris">
                      <span>{f.valor ?? "Sin dato"}</span>
                      {f.imputado && (
                        <span className="ml-2 rounded-sm bg-marca-grisClaro/60 px-1.5 py-0.5 text-xs font-bold text-marca-azul">
                          Imputado
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-extrabold text-marca-azul">
                      {f.puntos} / {f.max}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-4 rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
          <h2 className="text-xl font-extrabold text-marca-azul">Datos del inmueble</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-2 border-b border-marca-grisClaro/50 pb-2">
              <dt className="text-marca-gris">Material predominante</dt>
              <dd className="font-bold text-marca-azul">
                {inmueble.material_predominante ?? "Sin registro"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-marca-grisClaro/50 pb-2">
              <dt className="text-marca-gris">Estado estructural</dt>
              <dd className="font-bold text-marca-azul">
                {inmueble.estado_estructural ?? "Sin registro"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-marca-grisClaro/50 pb-2">
              <dt className="text-marca-gris">Tipo de ocupación</dt>
              <dd className="font-bold text-marca-azul">{inmueble.tipo_ocupacion}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-marca-grisClaro/50 pb-2">
              <dt className="text-marca-gris">Año de construcción aprox.</dt>
              <dd className="font-bold text-marca-azul">{inmueble.anio_construccion_aprox}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-marca-gris">Personas en el inmueble</dt>
              <dd className="font-bold text-marca-azul">{inmueble.num_personas}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
        <h2 className="text-xl font-extrabold text-marca-azul">
          Hogares registrados en el inmueble
        </h2>
        <p className="mt-1 text-xs text-marca-gris">
          Uso exclusivo de funcionarios autorizados (Ley 1581). Los teléfonos completos nunca se
          exponen en esta interfaz.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {inmueble.hogares.map((h) => (
            <div
              key={h.id_hogar}
              className="space-y-3 rounded-md border border-marca-grisClaro p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-marca-azul">{h.id_hogar}</span>
                <span className="text-sm font-semibold text-marca-gris">
                  {h.num_personas} personas
                </span>
              </div>
              <p className="text-sm text-marca-gris">
                Canal preferido:{" "}
                <strong className="text-marca-azul">{h.canal_contacto_preferido}</strong>
              </p>
              {puedeEnviarNotif && (
                <NotificarHogarForm
                  idHogar={h.id_hogar}
                  aceptaNotificaciones={h.acepta_notificaciones}
                  canalPreferido={h.canal_contacto_preferido}
                />
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
