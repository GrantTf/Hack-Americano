import Link from "next/link";
import { obtenerApi } from "@/lib/api";
import { MapaPublico } from "@/components/MapaPublico";
import { BadgeNivel } from "@/components/BadgeNivel";
import { ImpactoPlan } from "@/components/ImpactoPlan";
import { SeccionInicio } from "@/components/SeccionInicio";
import { formatearFechaHora, formatearNumero } from "@/lib/formatos";

export default async function HomePage() {
  const api = obtenerApi();
  // Vista pública: solo consume endpoints públicos agregados (Ley 1581)
  const [resumen, alertas, mapaPublico, mapaZonas, mapaHexagonos, impacto] = await Promise.all([
    api.publicoResumen(),
    api.publicoAlertas(),
    api.mapaPublico(),
    api.mapaZonas(),
    api.mapaHexagonos(8),
    // Si el endpoint de impacto falla, la página se muestra sin esa sección.
    api.publicoImpacto().catch(() => null),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <section className="rounded-lg bg-marca-azul px-6 py-8 text-marca-blanco sm:px-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block rounded-sm bg-marca-amarillo px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-marca-azul">
            Información territorial pública · Datos agregados
          </span>
          <h1 className="text-3xl font-black tracking-tight text-marca-blanco sm:text-4xl">
            Conoce el riesgo de tu territorio y prepárate a tiempo
          </h1>
          <p className="text-base text-marca-blanco/90 sm:text-lg">
            Consulta el panorama general de inundación, deslizamiento e incendio forestal por zona
            y barrio, sin exponer datos personales de ningún hogar.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/barrios"
              className="inline-flex min-h-[44px] items-center rounded-md bg-marca-amarillo px-5 py-2.5 text-base font-bold text-marca-azul hover:opacity-95"
            >
              Ver riesgo por barrio →
            </Link>
            <Link
              href="/registro"
              className="inline-flex min-h-[44px] items-center rounded-md border-2 border-marca-blanco/50 px-5 py-2.5 text-base font-semibold text-marca-blanco hover:bg-marca-blanco/10"
            >
              Recibir alertas de mi zona
            </Link>
          </div>
        </div>
      </section>

      <SeccionInicio
        inmuebles={resumen.inmuebles}
        personas={resumen.personas_expuestas}
        zonas={resumen.por_zona.length}
      />

      <section aria-label="Cifras principales">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
            <span className="text-sm font-bold uppercase tracking-wide text-marca-azul">
              Inmuebles evaluados
            </span>
            <p className="mt-2 text-4xl font-extrabold text-marca-azul">
              {formatearNumero(resumen.inmuebles)}
            </p>
            <p className="mt-1 text-sm text-marca-gris">
              En {resumen.por_zona.length} zonas de amenaza priorizadas
            </p>
          </div>

          <div className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
            <span className="text-sm font-bold uppercase tracking-wide text-marca-azul">
              Personas expuestas
            </span>
            <p className="mt-2 text-4xl font-extrabold text-marca-azul">
              {formatearNumero(resumen.personas_expuestas)}
            </p>
            <p className="mt-1 text-sm text-marca-gris">
              Estimación agregada del censo territorial
            </p>
          </div>

          <div className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wide text-marca-azul">
                Riesgo crítico
              </span>
              <BadgeNivel nivel="critico" tamano="sm" />
            </div>
            <p className="mt-2 text-4xl font-extrabold text-marca-azul">
              {formatearNumero(resumen.por_nivel.critico)}
            </p>
            <p className="mt-1 text-sm text-marca-gris">Puntaje 80–100 · Atención prioritaria</p>
          </div>

          <div className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wide text-marca-azul">
                Riesgo alto
              </span>
              <BadgeNivel nivel="alto" tamano="sm" />
            </div>
            <p className="mt-2 text-4xl font-extrabold text-marca-azul">
              {formatearNumero(resumen.por_nivel.alto)}
            </p>
            <p className="mt-1 text-sm text-marca-gris">Puntaje 60–79 · Intervención preventiva</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div>
            <h2 className="text-2xl font-extrabold text-marca-azul">
              Mapa público por zona de amenaza
            </h2>
            <p className="text-base text-marca-gris">
              Haz clic sobre cualquier zona para ver el nivel promedio y el total agregado de
              inmuebles evaluados.
            </p>
          </div>
          <MapaPublico
            mapaPublico={mapaPublico}
            mapaZonas={mapaZonas}
            mapaHexagonos={mapaHexagonos}
          />
        </div>

        <aside className="space-y-4">
          <h2 className="text-2xl font-extrabold text-marca-azul">Últimas alertas por zona</h2>

          {alertas.length === 0 ? (
            <div className="rounded-md border border-marca-grisClaro p-5 text-sm text-marca-gris">
              No hay alertas activas en este momento.
            </div>
          ) : (
            <div className="space-y-3">
              {alertas.slice(0, 6).map((alerta) => (
                <article
                  key={alerta.id_notificacion}
                  className="rounded-md border border-marca-grisClaro bg-marca-blanco p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-sm bg-marca-azul px-2 py-0.5 text-xs font-bold text-marca-amarillo">
                      {alerta.id_zona}
                    </span>
                    <time className="text-xs text-marca-gris">
                      {formatearFechaHora(alerta.creado_en)}
                    </time>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-marca-azul">{alerta.titulo}</h3>
                  <p className="mt-1 text-sm text-marca-gris">{alerta.mensaje}</p>
                </article>
              ))}
            </div>
          )}
        </aside>
      </section>

      {impacto && impacto.por_zona.length > 0 && <ImpactoPlan impacto={impacto} />}
    </div>
  );
}
