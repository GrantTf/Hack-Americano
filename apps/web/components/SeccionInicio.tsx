import { formatearNumero } from "@/lib/formatos";

interface SeccionInicioProps {
  inmuebles: number;
  personas: number;
  zonas: number;
}

const PARA_QUE = [
  {
    titulo: "Ver dónde está el riesgo",
    texto:
      "Ubica en el mapa los inmuebles que están en zonas de inundación, deslizamiento o incendio forestal.",
  },
  {
    titulo: "Entender por qué",
    texto:
      "Cada inmueble tiene un puntaje de 0 a 100 que explica qué lo pone en riesgo: la amenaza, la construcción y las personas que viven ahí.",
  },
  {
    titulo: "Decidir qué hacer primero",
    texto:
      "Cada zona tiene un plan de prevención con orden de prioridad: mitigar, reubicar, vigilar y comunicar, con costos y metas.",
  },
  {
    titulo: "Avisar a tiempo",
    texto:
      "Los funcionarios revisan reportes ciudadanos y lluvias, y deciden cuándo enviar una alerta a las personas de cada zona.",
  },
];

const IMPACTO = [
  {
    titulo: "Familias en zonas de amenaza",
    texto:
      "Con prioridad para hogares con niños menores de 5 años, adultos mayores y personas con discapacidad.",
  },
  {
    titulo: "Equipos de gestión del riesgo",
    texto:
      "Funcionarios de la alcaldía que necesitan priorizar visitas, obras y reubicaciones con datos claros.",
  },
  {
    titulo: "Toda la comunidad",
    texto:
      "Cualquier persona puede consultar el riesgo de su barrio y registrarse para recibir alertas de su zona.",
  },
];

/** Sección "Inicio" del sitio público: propósito, para qué sirve y a quiénes busca impactar. */
export function SeccionInicio({ inmuebles, personas, zonas }: SeccionInicioProps) {
  return (
    <section id="inicio" aria-labelledby="titulo-inicio" className="scroll-mt-24 space-y-6">
      <div className="max-w-3xl">
        <h2 id="titulo-inicio" className="text-2xl font-extrabold text-marca-azul">
          Inicio
        </h2>
        <div className="mt-1 h-1 w-16 rounded-sm bg-marca-amarillo" aria-hidden="true" />
        <p className="mt-3 text-base text-marca-gris sm:text-lg">
          <strong className="text-marca-azul">GeoVigía</strong> es un proyecto de la UNGRD para
          prevenir desastres en Barranquilla. Reúne en un solo lugar el mapa de amenazas, el riesgo
          de cada vivienda y el plan de acción por zona, para actuar antes de que ocurra una
          emergencia y no después. Hoy acompaña a {formatearNumero(inmuebles)} inmuebles y{" "}
          {formatearNumero(personas)} personas en {formatearNumero(zonas)} zonas de amenaza.
        </p>
      </div>

      <div>
        <h3 className="text-lg font-bold text-marca-azul">¿Para qué sirve?</h3>
        <ul className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARA_QUE.map((item, i) => (
            <li
              key={item.titulo}
              className="rounded-md border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-marca-azul text-sm font-extrabold text-marca-amarillo"
              >
                {i + 1}
              </span>
              <p className="mt-3 text-base font-bold text-marca-azul">{item.titulo}</p>
              <p className="mt-1 text-sm text-marca-gris">{item.texto}</p>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="text-lg font-bold text-marca-azul">¿A quiénes busca impactar?</h3>
        <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
          {IMPACTO.map((item) => (
            <li
              key={item.titulo}
              className="rounded-md border-l-4 border-marca-amarillo bg-marca-grisClaro/20 p-5"
            >
              <p className="text-base font-bold text-marca-azul">{item.titulo}</p>
              <p className="mt-1 text-sm text-marca-gris">{item.texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
