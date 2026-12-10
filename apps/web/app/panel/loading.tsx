export default function PanelLoading() {
  return (
    <div
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6"
      aria-busy="true"
      aria-label="Cargando panel de riesgo"
    >
      <div className="space-y-2">
        <div className="h-9 w-80 animate-pulse rounded-md bg-marca-grisClaro/50" />
        <div className="h-5 w-96 animate-pulse rounded-md bg-marca-grisClaro/35" />
      </div>

      <div className="h-32 w-full animate-pulse rounded-lg border border-marca-grisClaro bg-marca-grisClaro/35" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-[560px] animate-pulse rounded-lg bg-marca-grisClaro/45 lg:col-span-7" />
        <div className="h-[560px] animate-pulse rounded-lg border border-marca-grisClaro bg-marca-grisClaro/35 lg:col-span-5" />
      </div>
    </div>
  );
}
