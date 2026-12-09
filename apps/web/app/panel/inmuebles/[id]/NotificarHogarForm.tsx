"use client";

import { useState } from "react";
import { notificarHogarAction } from "@/app/actions";

interface NotificarHogarFormProps {
  idHogar: string;
  aceptaNotificaciones: boolean;
  canalPreferido: string;
}

export function NotificarHogarForm({
  idHogar,
  aceptaNotificaciones,
  canalPreferido,
}: NotificarHogarFormProps) {
  const [abierto, setAbierto] = useState(false);
  const [titulo, setTitulo] = useState("Aviso preventivo de Gestión del Riesgo");
  const [mensaje, setMensaje] = useState(
    "Por favor revise las recomendaciones de su ficha familiar y mantenga despejadas las salidas."
  );
  const [estado, setEstado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!aceptaNotificaciones) {
    return (
      <span className="inline-block rounded-sm border border-marca-grisClaro bg-marca-grisClaro/30 px-2.5 py-1 text-xs font-semibold text-marca-gris">
        Sin consentimiento de notificación (Ley 1581)
      </span>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setEstado(null);
    try {
      const res = await notificarHogarAction({
        id_hogar: idHogar,
        titulo,
        mensaje,
      });
      setEstado(`Notificación registrada (${res.estado}) vía ${canalPreferido}.`);
      setAbierto(false);
    } catch (err) {
      setEstado(err instanceof Error ? err.message : "No fue posible enviar la notificación.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-2">
      {!abierto ? (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="rounded-md bg-marca-azul px-3 py-1.5 text-xs font-semibold text-marca-blanco hover:opacity-95"
        >
          Enviar aviso ({canalPreferido})
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 rounded-md border border-marca-grisClaro bg-marca-grisClaro/15 p-3"
        >
          <input
            type="text"
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="w-full rounded-sm border border-marca-grisClaro px-2.5 py-1.5 text-sm text-marca-azul"
          />
          <textarea
            rows={2}
            required
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            className="w-full rounded-sm border border-marca-grisClaro px-2.5 py-1.5 text-sm text-marca-azul"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={enviando}
              className="rounded-sm bg-marca-azul px-3 py-1 text-xs font-semibold text-marca-blanco"
            >
              {enviando ? "Enviando..." : "Confirmar envío"}
            </button>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="rounded-sm border border-marca-grisClaro px-3 py-1 text-xs font-semibold text-marca-gris"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      {estado && <p className="text-xs font-semibold text-riesgo-bajo">{estado}</p>}
    </div>
  );
}
