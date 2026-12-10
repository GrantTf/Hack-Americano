"use client";

import { useState } from "react";
import type { Accion, AccionPlan, PlanZona } from "@territorio/shared";
import {
  guardarPlanAction,
  notificarZonaAction,
  sugerirPlanAction,
} from "@/app/actions";
import { ETIQUETA_ACCION, formatearCop } from "@/lib/formatos";

const LINEA_UNGRD: Record<Accion, string> = {
  mitigar: "Reducción · Intervención correctiva",
  reubicar: "Reducción · Reasentamiento",
  vigilar: "Conocimiento · Monitoreo (SAT)",
  comunicar: "Manejo · Preparación comunitaria",
};

interface PlanZonaClienteProps {
  planInicial: PlanZona;
  puedeEditarPlan: boolean;
  puedeEnviarAlerta: boolean;
}

export function PlanZonaCliente({
  planInicial,
  puedeEditarPlan,
  puedeEnviarAlerta,
}: PlanZonaClienteProps) {
  const [plan, setPlan] = useState<PlanZona>(planInicial);

  const [mostrarAlerta, setMostrarAlerta] = useState(false);
  const [tituloAlerta, setTituloAlerta] = useState(
    `Aviso preventivo para ${planInicial.zona.nombre_zona}`
  );
  const [mensajeAlerta, setMensajeAlerta] = useState(
    "Mantenga despejados los desagües y siga las indicaciones de Gestión del Riesgo."
  );
  const [enviandoAlerta, setEnviandoAlerta] = useState(false);
  const [confirmacionAlerta, setConfirmacionAlerta] = useState<string | null>(null);

  const [editando, setEditando] = useState(false);
  const [borradorAcciones, setBorradorAcciones] = useState<AccionPlan[]>(planInicial.acciones);
  const [guardandoPlan, setGuardandoPlan] = useState(false);
  const [mensajePlan, setMensajePlan] = useState<string | null>(null);
  const [sugiriendo, setSugiriendo] = useState(false);
  const [sugerencia, setSugerencia] = useState<{ origen: string; justificacion: string; aviso: string } | null>(null);

  async function handleSugerirPlan() {
    setSugiriendo(true);
    setMensajePlan(null);
    try {
      const s = await sugerirPlanAction(plan.zona.id_zona);
      setBorradorAcciones(s.acciones);
      setSugerencia({ origen: s.origen, justificacion: s.justificacion, aviso: s.aviso });
      setEditando(true);
    } catch (err) {
      setMensajePlan(err instanceof Error ? err.message : "No se pudo generar el borrador.");
    } finally {
      setSugiriendo(false);
    }
  }

  async function handleEnviarAlerta(e: React.FormEvent) {
    e.preventDefault();
    setEnviandoAlerta(true);
    setConfirmacionAlerta(null);
    try {
      await notificarZonaAction({
        id_zona: plan.zona.id_zona,
        titulo: tituloAlerta,
        mensaje: mensajeAlerta,
      });
      setConfirmacionAlerta(
        `Alerta enviada al topic zona-${plan.zona.id_zona} y registrada en el historial.`
      );
      setMostrarAlerta(false);
    } catch (err) {
      setConfirmacionAlerta(
        err instanceof Error ? err.message : "No fue posible enviar la alerta."
      );
    } finally {
      setEnviandoAlerta(false);
    }
  }

  function agregarAccion() {
    setBorradorAcciones([
      ...borradorAcciones,
      {
        id_plan: Date.now(),
        accion: "mitigar",
        descripcion: "Nueva intervención preventiva en la zona",
        orden_prioridad: borradorAcciones.length + 1,
        intervencion: "Intervención por definir",
        cantidad: 1,
        costo_estimado_cop: 25_000_000,
        inmuebles_objetivo: 10,
        meta_reduccion_pct: 10,
        indicador: "Avance de ejecución (%)",
      },
    ]);
  }

  async function handleGuardarPlan() {
    setGuardandoPlan(true);
    setMensajePlan(null);
    try {
      const ordenadas = borradorAcciones.map((a, idx) => ({
        ...a,
        orden_prioridad: idx + 1,
      }));
      const actualizado = await guardarPlanAction(plan.zona.id_zona, ordenadas);
      setPlan(actualizado);
      setBorradorAcciones(actualizado.acciones);
      setEditando(false);
      setSugerencia(null);
      setMensajePlan("Plan de prevención actualizado correctamente.");
    } catch (err) {
      setMensajePlan(err instanceof Error ? err.message : "Error al guardar el plan.");
    } finally {
      setGuardandoPlan(false);
    }
  }

  const maxComparacion = Math.max(
    1,
    plan.comparacion.mitigar_cop,
    plan.comparacion.reubicar_cop
  );
  const pctMitigar = Math.round((plan.comparacion.mitigar_cop / maxComparacion) * 100);
  const pctReubicar = Math.round((plan.comparacion.reubicar_cop / maxComparacion) * 100);
  const ahorro = plan.comparacion.reubicar_cop - plan.comparacion.mitigar_cop;

  return (
    <div className="space-y-8">
      <section className="no-print rounded-lg border border-marca-grisClaro bg-marca-azul p-5 text-marca-blanco shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-extrabold text-marca-blanco">
              Acciones operativas en {plan.zona.id_zona}
            </h2>
            <p className="text-sm text-marca-blanco/85">
              {plan.zona.umbral_lluvia_mm_h
                ? `Umbral de lluvia configurado: ${plan.zona.umbral_lluvia_mm_h} mm/h · Marco Estratégico UNGRD`
                : "Marco Estratégico UNGRD · Ley 1523 de 2012"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-md bg-marca-blanco px-4 py-2 text-sm font-bold text-marca-azul hover:opacity-95"
            >
              Descargar plan en PDF
            </button>

            {puedeEnviarAlerta && (
              <button
                type="button"
                onClick={() => setMostrarAlerta((v) => !v)}
                className="rounded-md border border-marca-blanco/40 px-4 py-2 text-sm font-semibold text-marca-blanco hover:bg-marca-blanco/10"
              >
                Enviar alerta push a zona
              </button>
            )}

            {puedeEditarPlan && (
              <button
                type="button"
                disabled={sugiriendo}
                onClick={() => void handleSugerirPlan()}
                className="rounded-md bg-marca-amarillo px-4 py-2 text-sm font-bold text-marca-azul hover:opacity-95 disabled:opacity-60"
              >
                {sugiriendo ? "Preparando borrador..." : "Borrador con QVAC"}
              </button>
            )}

            {puedeEditarPlan && (
              <button
                type="button"
                onClick={() => {
                  setBorradorAcciones(plan.acciones);
                  setSugerencia(null);
                  setEditando((v) => !v);
                }}
                className="rounded-md border border-marca-blanco/40 px-4 py-2 text-sm font-semibold text-marca-blanco hover:bg-marca-blanco/10"
              >
                {editando ? "Cancelar edición" : "Editar plan"}
              </button>
            )}
          </div>
        </div>

        {confirmacionAlerta && (
          <div className="mt-4 rounded-md bg-marca-blanco px-4 py-2.5 text-sm font-bold text-marca-azul">
            {confirmacionAlerta}
          </div>
        )}

        {mostrarAlerta && puedeEnviarAlerta && (
          <form
            onSubmit={handleEnviarAlerta}
            className="mt-4 space-y-3 rounded-md bg-marca-blanco p-4 text-marca-azul"
          >
            <h3 className="font-extrabold">Emitir alerta general para {plan.zona.id_zona}</h3>
            <input
              type="text"
              required
              value={tituloAlerta}
              onChange={(e) => setTituloAlerta(e.target.value)}
              className="w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              required
              value={mensajeAlerta}
              onChange={(e) => setMensajeAlerta(e.target.value)}
              className="w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={enviandoAlerta}
              className="rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco"
            >
              {enviandoAlerta ? "Enviando..." : "Publicar y enviar push a la zona"}
            </button>
          </form>
        )}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-marca-gris">
            Costo total del plan
          </span>
          <p className="mt-2 text-3xl font-extrabold text-marca-azul">
            {formatearCop(plan.costo_total_cop)}
          </p>
          <p className="mt-1 text-sm text-marca-gris">
            {plan.acciones.length} acciones priorizadas para {plan.zona.inmuebles} inmuebles
          </p>
        </div>

        <div className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-marca-azul">
                Comparación financiera: Mitigar vs. Reubicar
              </h2>
              <p className="text-xs font-semibold text-marca-gris">
                Reducción · Protección financiera (Marco Estratégico UNGRD · Ley 1523)
              </p>
            </div>
            {ahorro > 0 && (
              <span className="rounded-sm bg-riesgo-bajo px-2.5 py-0.5 text-xs font-bold text-marca-blanco">
                Ahorro estimado al mitigar: {formatearCop(ahorro)}
              </span>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex justify-between text-sm font-bold text-marca-azul">
                <span>Mitigar</span>
                <span>{formatearCop(plan.comparacion.mitigar_cop)}</span>
              </div>
              <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-marca-grisClaro/60">
                <div
                  className="h-full rounded-full bg-riesgo-bajo"
                  style={{ width: `${pctMitigar}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm font-bold text-marca-azul">
                <span>Reubicar</span>
                <span>{formatearCop(plan.comparacion.reubicar_cop)}</span>
              </div>
              <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-marca-grisClaro/60">
                <div
                  className="h-full rounded-full bg-marca-azul"
                  style={{ width: `${pctReubicar}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {mensajePlan && (
        <div className="rounded-md border border-riesgo-bajo bg-riesgo-bajo/10 px-4 py-3 text-sm font-bold text-riesgo-bajo">
          {mensajePlan}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-extrabold text-marca-azul">
            Acciones priorizadas de la zona
          </h2>
          {editando && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={agregarAccion}
                className="rounded-md border border-marca-azul px-3 py-1.5 text-sm font-bold text-marca-azul"
              >
                + Agregar acción
              </button>
              <button
                type="button"
                disabled={guardandoPlan}
                onClick={() => void handleGuardarPlan()}
                className="rounded-md bg-marca-azul px-4 py-1.5 text-sm font-semibold text-marca-blanco"
              >
                {guardandoPlan ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          )}
        </div>

        {editando && sugerencia && (
          <div className="rounded-md border border-marca-amarillo bg-marca-amarillo/10 px-4 py-3 text-sm text-marca-azul">
            <p className="font-bold">
              {sugerencia.origen === "qvac"
                ? "Borrador propuesto por QVAC (IA local)"
                : "Borrador por reglas (QVAC no respondió)"}
            </p>
            {sugerencia.justificacion && <p className="mt-1">{sugerencia.justificacion}</p>}
            <p className="mt-1 text-marca-gris">{sugerencia.aviso}</p>
          </div>
        )}

        <div className="space-y-3">
          {(editando ? borradorAcciones : plan.acciones).map((accion, index) => (
            <article
              key={accion.id_plan}
              className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-5 shadow-sm"
            >
              {editando ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-marca-grisClaro/60 pb-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marca-azul text-sm font-extrabold text-marca-blanco">
                        {index + 1}
                      </span>
                      <label className="text-xs font-bold uppercase tracking-wide text-marca-gris">
                        Tipo de medida
                        <select
                          value={accion.accion}
                          onChange={(e) => {
                            const copia = [...borradorAcciones];
                            copia[index] = { ...copia[index], accion: e.target.value as Accion };
                            setBorradorAcciones(copia);
                          }}
                          className="ml-2 rounded-md border border-marca-grisClaro bg-marca-blanco px-2.5 py-1.5 text-sm font-bold text-marca-azul"
                        >
                          {(["mitigar", "reubicar", "vigilar", "comunicar"] as Accion[]).map((a) => (
                            <option key={a} value={a}>
                              {ETIQUETA_ACCION[a]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <span className="rounded-sm bg-marca-grisClaro/40 px-2 py-0.5 text-xs font-semibold text-marca-azul">
                        {LINEA_UNGRD[accion.accion]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBorradorAcciones(borradorAcciones.filter((_, i) => i !== index))
                      }
                      className="rounded-md border border-riesgo-critico/40 px-2.5 py-1 text-xs font-bold text-riesgo-critico hover:bg-riesgo-critico/10"
                    >
                      Quitar acción
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wide text-marca-azul">
                      Descripción de la acción
                    </label>
                    <textarea
                      rows={2}
                      value={accion.descripcion}
                      onChange={(e) => {
                        const copia = [...borradorAcciones];
                        copia[index] = { ...copia[index], descripcion: e.target.value };
                        setBorradorAcciones(copia);
                      }}
                      placeholder="Explica qué intervención se realizará y qué sectores o familias protege..."
                      className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-marca-azul">
                        Costo estimado (COP)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000000}
                        value={accion.costo_estimado_cop ?? 0}
                        onChange={(e) => {
                          const copia = [...borradorAcciones];
                          copia[index] = {
                            ...copia[index],
                            costo_estimado_cop: Number(e.target.value) || 0,
                          };
                          setBorradorAcciones(copia);
                        }}
                        placeholder="Ej. 810000000"
                        className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm font-semibold text-marca-azul"
                      />
                      <span className="mt-1 block text-xs text-marca-gris">
                        Vista previa: <strong>{formatearCop(accion.costo_estimado_cop ?? 0)}</strong>
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-marca-azul">
                        Meta de reducción (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={accion.meta_reduccion_pct ?? 0}
                        onChange={(e) => {
                          const copia = [...borradorAcciones];
                          copia[index] = {
                            ...copia[index],
                            meta_reduccion_pct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                          };
                          setBorradorAcciones(copia);
                        }}
                        placeholder="Ej. 30"
                        className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm font-semibold text-marca-azul"
                      />
                      <span className="mt-1 block text-xs text-marca-gris">
                        Porcentaje esperado de baja de riesgo (0–100 %)
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-marca-azul">
                        Inmuebles objetivo
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={plan.zona.inmuebles}
                        value={accion.inmuebles_objetivo ?? 0}
                        onChange={(e) => {
                          const copia = [...borradorAcciones];
                          copia[index] = {
                            ...copia[index],
                            inmuebles_objetivo: Math.max(0, Number(e.target.value) || 0),
                          };
                          setBorradorAcciones(copia);
                        }}
                        placeholder="Ej. 15"
                        className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm font-semibold text-marca-azul"
                      />
                      <span className="mt-1 block text-xs text-marca-gris">
                        De {plan.zona.inmuebles} inmuebles en la zona
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-marca-azul">
                        Indicador de cumplimiento
                      </label>
                      <input
                        type="text"
                        value={accion.indicador ?? ""}
                        onChange={(e) => {
                          const copia = [...borradorAcciones];
                          copia[index] = { ...copia[index], indicador: e.target.value };
                          setBorradorAcciones(copia);
                        }}
                        placeholder="Ej. 100 % de obra ejecutada"
                        className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
                      />
                      <span className="mt-1 block text-xs text-marca-gris">
                        Cómo se verificará el avance
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marca-azul text-sm font-extrabold text-marca-blanco">
                        {accion.orden_prioridad}
                      </span>
                      <span className="rounded-sm bg-marca-amarillo px-2.5 py-0.5 text-xs font-extrabold uppercase text-marca-azul">
                        {ETIQUETA_ACCION[accion.accion]}
                      </span>
                      <span className="rounded-sm bg-marca-grisClaro/40 px-2 py-0.5 text-xs font-semibold text-marca-azul">
                        {LINEA_UNGRD[accion.accion]}
                      </span>
                      {accion.intervencion && (
                        <span className="text-sm font-semibold text-marca-gris">
                          {accion.intervencion}
                          {accion.cantidad ? ` · Cant. ${accion.cantidad}` : ""}
                        </span>
                      )}
                    </div>
                    <p className="text-base font-bold text-marca-azul">{accion.descripcion}</p>
                    {accion.indicador && (
                      <p className="text-sm text-marca-gris">
                        <strong className="text-marca-azul">Indicador:</strong> {accion.indicador}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 space-y-1 text-left md:text-right">
                    <div className="text-xl font-extrabold text-marca-azul">
                      {formatearCop(accion.costo_estimado_cop)}
                    </div>
                    <div className="text-sm text-marca-gris">
                      Meta reducción:{" "}
                      <strong className="text-riesgo-bajo">
                        {accion.meta_reduccion_pct ?? 0}%
                      </strong>
                    </div>
                    {accion.inmuebles_objetivo && (
                      <div className="text-xs text-marca-gris">
                        {accion.inmuebles_objetivo} inmuebles objetivo
                      </div>
                    )}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
