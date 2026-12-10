export function PiePagina() {
  return (
    <footer className="no-print mt-12 border-t border-marca-grisClaro bg-marca-blanco">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-6 text-sm text-marca-gris sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-marca-azul">
            GeoVigía · Proyecto de la UNGRD (Unidad Nacional para la Gestión del Riesgo de Desastres · Ley 1523 de 2012)
          </p>
          <p>
            Datos públicos agregados conforme a la Ley 1581 de 2012 (mínimo 5 inmuebles por grupo).
          </p>
        </div>
        {/* Logo original de la Alcaldía, sin recolorear: fondo blanco fijo para que se vea igual en modo oscuro. */}
        <div className="shrink-0 rounded-md bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-alcaldia-barranquilla.png"
            alt="Alcaldía de Barranquilla, Distrito Especial, Industrial y Portuario"
            width={400}
            height={118}
            className="h-14 w-auto sm:h-16"
          />
        </div>
      </div>
      <div className="h-1.5 w-full bg-marca-amarillo" aria-hidden="true" />
    </footer>
  );
}
