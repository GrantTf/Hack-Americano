export default function Loading() {
  return (
    <div
      className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6"
      aria-busy="true"
      aria-label="Cargando información territorial"
    >
      <div className="h-44 w-full animate-pulse rounded-lg bg-marca-grisClaro/45" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-md border border-marca-grisClaro bg-marca-grisClaro/35"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="h-[460px] animate-pulse rounded-lg bg-marca-grisClaro/45 lg:col-span-2" />
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-md border border-marca-grisClaro bg-marca-grisClaro/35"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
