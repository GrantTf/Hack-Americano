"use client";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco hover:opacity-95"
    >
      Imprimir / Guardar PDF
    </button>
  );
}
