"use client";

import { useState } from "react";
import type { PropositoCodigo } from "@territorio/shared";

interface Props {
  proposito: PropositoCodigo;
  /** token es undefined cuando el servidor todavía no tiene correo configurado (se sigue sin código). */
  onVerificado: (email: string, token: string | undefined) => void;
}

const INPUT =
  "mt-1.5 min-h-[44px] w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-gris focus:border-marca-azul";
const BOTON =
  "min-h-[44px] w-full rounded-md bg-marca-azul px-4 py-2.5 text-base font-semibold text-marca-blanco transition-opacity hover:opacity-90 disabled:opacity-60";

/** Paso 1 y 2: escribir el correo, recibir el código de 6 números y escribirlo. */
export function VerificarCorreo({ proposito, onVerificado }: Props) {
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pedir(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const res = await fetch("/api/auth/codigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, proposito }),
      });
      const data = await res.json();
      if (res.status === 503) {
        onVerificado(email.trim(), undefined);
        return;
      }
      if (!res.ok) {
        setError(res.status === 429 ? "Pediste muchos códigos. Espera un rato." : data.error);
        return;
      }
      setEnviado(true);
    } catch {
      setError("No fue posible conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  async function verificar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const res = await fetch("/api/auth/codigo/verificar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, proposito, codigo: codigo.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "El código no es correcto.");
        return;
      }
      onVerificado(email.trim(), data.token_verificacion);
    } catch {
      setError("No fue posible conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="rounded-md border border-riesgo-critico bg-riesgo-critico/10 px-4 py-3 text-sm font-semibold text-riesgo-critico">
          {error}
        </div>
      )}
      {!enviado ? (
        <form onSubmit={pedir} className="space-y-5">
          <div>
            <label htmlFor="correo-codigo" className="block text-sm font-bold text-marca-azul">
              Tu correo
            </label>
            <input
              id="correo-codigo"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              className={INPUT}
            />
            <p className="mt-1 text-sm text-marca-gris">Te enviamos un código de 6 números. Vence en 10 minutos.</p>
          </div>
          <button type="submit" disabled={cargando} className={BOTON}>
            {cargando ? "Enviando..." : "Enviarme el código"}
          </button>
        </form>
      ) : (
        <form onSubmit={verificar} className="space-y-5">
          <div>
            <label htmlFor="codigo" className="block text-sm font-bold text-marca-azul">
              Código que llegó a {email}
            </label>
            <input
              id="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={`${INPUT} text-center text-2xl font-bold tracking-[0.4em]`}
            />
            <p className="mt-1 text-sm text-marca-gris">
              ¿No llegó? Revisa la carpeta de spam o{" "}
              <button type="button" onClick={() => void pedir()} className="font-bold text-marca-azul underline">
                pide otro
              </button>
              .
            </p>
          </div>
          <button type="submit" disabled={cargando || codigo.length !== 6} className={BOTON}>
            {cargando ? "Revisando..." : "Continuar"}
          </button>
        </form>
      )}
    </div>
  );
}
