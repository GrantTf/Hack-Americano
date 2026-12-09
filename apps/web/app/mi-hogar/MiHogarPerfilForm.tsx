"use client";

import { useState } from "react";
import type { Zona } from "@territorio/shared";
import { actualizarPerfilAction } from "@/app/actions";

interface MiHogarPerfilFormProps {
  zonasDisponibles: Zona[];
  zonasIniciales: string[];
  aceptaInicial: boolean;
}

export function MiHogarPerfilForm({
  zonasDisponibles,
  zonasIniciales,
  aceptaInicial,
}: MiHogarPerfilFormProps) {
  const [zonas, setZonas] = useState<string[]>(zonasIniciales);
  const [acepta, setAcepta] = useState<boolean>(aceptaInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  function toggleZona(idZona: string) {
    setZonas((prev) =>
      prev.includes(idZona) ? prev.filter((z) => z !== idZona) : [...prev, idZona]
    );
  }

  async function handleGuardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMensaje(null);
    try {
      await actualizarPerfilAction({ zonas, acepta_notificaciones: acepta });
      setMensaje("Preferencias de zonas y notificaciones actualizadas.");
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : "No fue posible guardar tus preferencias.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={handleGuardar}
      className="space-y-4 rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm"
    >
      <h2 className="text-xl font-extrabold text-marca-azul">
        Mis zonas de interés y notificaciones
      </h2>

      <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-marca-grisClaro p-3 sm:grid-cols-2">
        {zonasDisponibles.map((z) => {
          const activa = zonas.includes(z.id_zona);
          return (
            <label
              key={z.id_zona}
              className={`flex cursor-pointer items-center gap-2 rounded-sm border p-2 text-sm ${
                activa
                  ? "border-marca-azul bg-marca-azul/5 font-bold text-marca-azul"
                  : "border-marca-grisClaro text-marca-gris"
              }`}
            >
              <input
                type="checkbox"
                checked={activa}
                onChange={() => toggleZona(z.id_zona)}
                className="h-4 w-4 accent-marca-azul"
              />
              <span>
                {z.id_zona} · {z.nombre_zona}
              </span>
            </label>
          );
        })}
      </div>

      <label className="flex items-start gap-2.5 text-sm text-marca-gris">
        <input
          type="checkbox"
          checked={acepta}
          onChange={(e) => setAcepta(e.target.checked)}
          className="mt-1 h-4 w-4 accent-marca-azul"
        />
        <span>
          Autorizo recibir notificaciones preventivas sobre mi hogar y mis zonas de interés (Ley
          1581 de 2012).
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={guardando}
          className="rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco hover:opacity-95 disabled:opacity-60"
        >
          {guardando ? "Guardando..." : "Guardar preferencias"}
        </button>
        {mensaje && <span className="text-sm font-semibold text-riesgo-bajo">{mensaje}</span>}
      </div>
    </form>
  );
}
