import { ErrorCliente, type MiHogar } from "@territorio/shared";
import { obtenerApi, USAR_MOCK } from "@/lib/api";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";
import { BadgeNivel } from "@/components/BadgeNivel";
import { ETIQUETA_AMENAZA, formatearFechaHora } from "@/lib/formatos";
import { MiHogarPerfilForm } from "./MiHogarPerfilForm";

export default async function MiHogarPage() {
  const [token, sesion] = await Promise.all([obtenerTokenServidor(), obtenerSesionServidor()]);
  const api = obtenerApi(token);

  const sinHogarEnMock = USAR_MOCK && sesion?.id_hogar === null;

  const [perfil, hogar, zonas, alertas] = await Promise.all([
    api.yo().catch(() => null),
    sinHogarEnMock
      ? Promise.resolve(null as MiHogar | null)
      : api.miHogar().catch((err) => {
          if (err instanceof ErrorCliente && err.status === 404) return null;
          return null;
        }),
    api.zonas(),
    api.publicoAlertas(),
  ]);

  const zonasUsuario = perfil?.zonas ?? [];
  const idHogarVisible = sesion?.id_hogar ?? perfil?.id_hogar ?? null;
  const alertasRelevantes =
    zonasUsuario.length > 0 ? alertas.filter((a) => zonasUsuario.includes(a.id_zona)) : alertas;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-black text-marca-azul">Mi hogar</h1>
        <p className="text-base text-marca-gris">
          Hola,{" "}
          <strong className="text-marca-azul">
            {sesion?.nombre ?? perfil?.nombre ?? "ciudadano"}
          </strong>
          . Aquí puedes consultar la información preventiva de tu propio hogar y las alertas de tus
          zonas de interés.
        </p>
      </header>

      {hogar ? (
        <section className="space-y-6 rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-marca-grisClaro pb-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              {idHogarVisible && (
                <div className="text-sm font-bold uppercase text-marca-gris">
                  Hogar vinculado: {idHogarVisible}
                </div>
              )}
              <h2 className="text-2xl font-extrabold text-marca-azul">
                {hogar.zona.nombre_zona} ({hogar.zona.id_zona})
              </h2>
              <p className="text-sm text-marca-gris">
                Amenaza principal:{" "}
                <strong className="text-marca-azul">
                  {ETIQUETA_AMENAZA[hogar.zona.tipo_amenaza]}
                </strong>
                {hogar.zona.umbral_lluvia_mm_h
                  ? ` · Umbral de lluvia: ${hogar.zona.umbral_lluvia_mm_h} mm/h`
                  : ""}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <BadgeNivel nivel={hogar.nivel} tamano="lg" />
              <div className="text-3xl font-extrabold text-marca-azul">
                {hogar.puntaje.toFixed(1)}
                <span className="text-base font-normal text-marca-gris"> / 100</span>
              </div>
            </div>
          </div>

          <div className="rounded-md border-l-4 border-marca-azul bg-marca-grisClaro/20 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-marca-azul">
              Explicación de tu nivel de riesgo
            </h3>
            <p className="mt-1 text-base font-bold text-marca-azul">{hogar.explicacion.texto}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-marca-grisClaro p-4">
              <div className="text-xs font-bold uppercase text-marca-gris">Amenaza</div>
              <div className="mt-1 text-2xl font-extrabold text-marca-azul">
                {hogar.explicacion.amenaza.toFixed(1)} / 40
              </div>
            </div>
            <div className="rounded-md border border-marca-grisClaro p-4">
              <div className="text-xs font-bold uppercase text-marca-gris">
                Vulnerabilidad física
              </div>
              <div className="mt-1 text-2xl font-extrabold text-marca-azul">
                {hogar.explicacion.fisica.toFixed(1)} / 35
              </div>
            </div>
            <div className="rounded-md border border-marca-grisClaro p-4">
              <div className="text-xs font-bold uppercase text-marca-gris">
                Vulnerabilidad social
              </div>
              <div className="mt-1 text-2xl font-extrabold text-marca-azul">
                {hogar.explicacion.social.toFixed(1)} / 25
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-extrabold text-marca-azul">Qué hacer en tu hogar</h3>
            <ul className="list-disc space-y-2 pl-5 text-base text-marca-gris">
              {hogar.que_hacer.map((paso) => (
                <li key={paso}>{paso}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-marca-azul/30 bg-marca-grisClaro/20 p-5">
          <h2 className="text-lg font-extrabold text-marca-azul">
            Tu cuenta aún no está vinculada a un hogar específico
          </h2>
          <p className="mt-1 text-sm text-marca-gris">
            Para proteger tu privacidad (Ley 1581 de 2012), un administrador de la alcaldía debe
            verificar tu identidad y vincular tu cuenta con tu código de hogar. Mientras tanto,
            puedes consultar las alertas de tus zonas de interés.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-2xl font-extrabold text-marca-azul">
          Alertas de tus zonas de interés
        </h2>

        {alertasRelevantes.length === 0 ? (
          <div className="rounded-md border border-marca-grisClaro p-5 text-sm text-marca-gris">
            No hay alertas recientes para tus zonas seleccionadas.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {alertasRelevantes.map((alerta) => (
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
      </section>

      <MiHogarPerfilForm
        zonasDisponibles={zonas}
        zonasIniciales={zonasUsuario}
        aceptaInicial={Boolean(perfil?.acepta_notificaciones)}
      />
    </div>
  );
}
