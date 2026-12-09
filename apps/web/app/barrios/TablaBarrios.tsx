"use client";

import { useMemo, useState } from "react";
import type { ResumenPorBarrio } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";
import { formatearNumero, nivelPredominante } from "@/lib/formatos";

export function TablaBarrios({ barrios }: { barrios: ResumenPorBarrio[] }) {
  const [busqueda, setBusqueda] = useState("");

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = q ? barrios.filter((b) => b.barrio.toLowerCase().includes(q)) : barrios;
    return [...lista].sort(
      (a, b) =>
        b.por_nivel.critico * 1000 +
        b.por_nivel.alto * 10 -
        (a.por_nivel.critico * 1000 + a.por_nivel.alto * 10)
    );
  }, [barrios, busqueda]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-marca-azul">
            Distribución de riesgo por barrio
          </h2>
          <p className="text-sm text-marca-gris">
            Mostrando {filtrados.length} de {barrios.length} grupos (mínimo 5 inmuebles por grupo,
            Ley 1581).
          </p>
        </div>
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar barrio..."
          aria-label="Buscar barrio"
          className="w-full rounded-md border border-marca-grisClaro px-3.5 py-2 text-base text-marca-azul focus:border-marca-azul focus:outline-none sm:w-72"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm">
        <table className="min-w-full divide-y divide-marca-grisClaro text-left text-sm sm:text-base">
          <thead className="bg-marca-azul text-marca-blanco">
            <tr>
              <th className="px-4 py-3 font-bold">Barrio</th>
              <th className="px-4 py-3 font-bold">Nivel predominante</th>
              <th className="px-4 py-3 text-right font-bold">Inmuebles</th>
              <th className="px-4 py-3 text-right font-bold">Crítico</th>
              <th className="px-4 py-3 text-right font-bold">Alto</th>
              <th className="px-4 py-3 text-right font-bold">Medio</th>
              <th className="px-4 py-3 text-right font-bold">Bajo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-marca-grisClaro/70">
            {filtrados.map((b) => (
              <tr key={b.barrio} className="hover:bg-marca-grisClaro/20">
                <td className="px-4 py-3 font-bold text-marca-azul">{b.barrio}</td>
                <td className="px-4 py-3">
                  <BadgeNivel nivel={nivelPredominante(b.por_nivel)} tamano="sm" />
                </td>
                <td className="px-4 py-3 text-right font-extrabold text-marca-azul">
                  {formatearNumero(b.inmuebles)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-riesgo-critico">
                  {b.por_nivel.critico}
                </td>
                <td className="px-4 py-3 text-right font-bold text-riesgo-alto">
                  {b.por_nivel.alto}
                </td>
                <td className="px-4 py-3 text-right text-marca-gris">{b.por_nivel.medio}</td>
                <td className="px-4 py-3 text-right text-marca-gris">{b.por_nivel.bajo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
