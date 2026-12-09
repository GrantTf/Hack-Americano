import Link from "next/link";
import { notFound } from "next/navigation";
import type { TipoAmenaza } from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { obtenerTokenServidor } from "@/lib/sesion";
import { BadgeNivel } from "@/components/BadgeNivel";
import { ETIQUETA_AMENAZA } from "@/lib/formatos";
import { BotonImprimir } from "./BotonImprimir";

const RECOMENDACIONES: Record<TipoAmenaza, string[]> = {
  inundacion: [
    "Prepare una maleta de emergencia con documentos de identidad, medicamentos, linterna, radio y agua potable.",
    "Mantenga limpios los canales, rejillas y desagües frente a su vivienda; no arroje basuras a la quebrada.",
    "Si el nivel del agua sube rápidamente, desconecte la energía eléctrica y evacúe hacia la zona alta más cercana.",
    "No cruce corrientes de agua a pie ni en vehículo aunque parezcan poco profundas.",
  ],
  deslizamiento: [
    "Observe periódicamente pisos, paredes y terreno cercano para detectar grietas, hundimientos o humedad inusual.",
    "Revise y repare fugas de agua en tuberías y asegure la descarga adecuada de aguas lluvias.",
    "Defina con su familia una ruta de evacuación despejada y un punto de encuentro seguro fuera de la ladera.",
    "Ante ruidos fuertes en el terreno o caída de piedras, evacúe de inmediato y avise a los vecinos y al 123.",
  ],
  incendio_forestal: [
    "Mantenga una franja libre de maleza seca, hojas y residuos alrededor de la vivienda.",
    "Evite quemas agrícolas, de basura o fogatas, especialmente en días secos y con viento.",
    "Tenga a mano tapabocas o pañuelos húmedos para proteger las vías respiratorias en caso de humo.",
    "Si observa humo o llamas cerca del borde forestal, evacúe en dirección contraria al viento y llame a Bomberos (119).",
  ],
};

interface FichaPageProps {
  params: Promise<{ id: string }>;
}

export default async function FichaImprimiblePage({ params }: FichaPageProps) {
  const { id } = await params;
  const token = await obtenerTokenServidor();

  let inmueble;
  try {
    inmueble = await obtenerApi(token).inmueble(decodeURIComponent(id));
  } catch {
    notFound();
  }

  const recomendaciones = RECOMENDACIONES[inmueble.tipo_amenaza];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/panel/inmuebles/${encodeURIComponent(inmueble.id_inmueble)}`}
          className="text-sm font-bold text-marca-azul hover:underline"
        >
          ← Volver al detalle del inmueble
        </Link>
        <BotonImprimir />
      </div>

      <article className="overflow-hidden rounded-lg border-2 border-marca-azul bg-marca-blanco shadow-sm print:rounded-none print:border print:shadow-none">
        <div className="border-b-4 border-marca-amarillo bg-marca-azul px-6 py-5 text-marca-blanco">
          <p className="text-xs font-extrabold uppercase tracking-widest text-marca-amarillo">
            Territorio Previene · Ficha familiar de prevención
          </p>
          <h1 className="mt-1 text-2xl font-black text-marca-blanco sm:text-3xl">
            Información de riesgo y plan de acción para tu hogar
          </h1>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 rounded-md border border-marca-grisClaro p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase text-marca-gris">Ubicación de referencia</p>
              <p className="text-lg font-extrabold text-marca-azul">{inmueble.direccion_aprox}</p>
              <p className="text-sm text-marca-gris">
                Barrio <strong className="text-marca-azul">{inmueble.barrio}</strong> · Zona{" "}
                <strong className="text-marca-azul">{inmueble.id_zona}</strong> · Amenaza:{" "}
                <strong className="text-marca-azul">
                  {ETIQUETA_AMENAZA[inmueble.tipo_amenaza]}
                </strong>
              </p>
            </div>
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span className="text-xs font-bold uppercase text-marca-gris">Nivel de riesgo</span>
              <BadgeNivel nivel={inmueble.nivel} puntaje={inmueble.puntaje} tamano="lg" />
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-marca-azul">
              ¿Por qué esta vivienda tiene este nivel?
            </h2>
            <p className="rounded-md border-l-4 border-marca-azul bg-marca-grisClaro/20 p-4 text-base font-semibold text-marca-azul">
              {inmueble.explicacion.texto}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-marca-azul">
              Qué hacer para proteger a tu familia
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-base text-marca-gris">
              {recomendaciones.map((paso) => (
                <li key={paso} className="leading-relaxed">
                  {paso}
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-md border border-marca-azul/30 bg-marca-grisClaro/15 p-5">
            <h2 className="text-lg font-extrabold text-marca-azul">
              Líneas de emergencia · A quién llamar
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div className="rounded-sm bg-marca-blanco p-3 text-center">
                <div className="text-2xl font-black text-marca-azul">123</div>
                <div className="font-semibold text-marca-gris">Emergencias</div>
              </div>
              <div className="rounded-sm bg-marca-blanco p-3 text-center">
                <div className="text-2xl font-black text-marca-azul">119</div>
                <div className="font-semibold text-marca-gris">Bomberos</div>
              </div>
              <div className="rounded-sm bg-marca-blanco p-3 text-center">
                <div className="text-2xl font-black text-marca-azul">144</div>
                <div className="font-semibold text-marca-gris">Defensa Civil</div>
              </div>
              <div className="rounded-sm bg-marca-blanco p-3 text-center">
                <div className="text-2xl font-black text-marca-azul">132</div>
                <div className="font-semibold text-marca-gris">Cruz Roja</div>
              </div>
            </div>
          </section>

          <p className="text-xs text-marca-gris">
            Documento informativo individual emitido por Territorio Previene. No contiene datos
            personales de otros hogares (Ley 1581 de 2012). Referencia: {inmueble.id_inmueble}.
          </p>
        </div>

        <div className="h-2 w-full bg-marca-amarillo" aria-hidden="true" />
      </article>
    </div>
  );
}
