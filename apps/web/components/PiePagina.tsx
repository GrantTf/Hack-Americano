export function PiePagina() {
  return (
    <footer className="no-print mt-12 border-t border-marca-grisClaro bg-marca-blanco">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 text-sm text-marca-gris sm:flex-row sm:items-center sm:px-6">
        <p className="font-semibold text-marca-azul">
          GeoVigía · Proyecto de la UNGRD (Unidad Nacional para la Gestión del Riesgo de Desastres · Ley 1523 de 2012)
        </p>
        <p>
          Datos públicos agregados conforme a la Ley 1581 de 2012 (mínimo 5 inmuebles por grupo).
        </p>
      </div>
      <div className="h-1.5 w-full bg-marca-amarillo" aria-hidden="true" />
    </footer>
  );
}
