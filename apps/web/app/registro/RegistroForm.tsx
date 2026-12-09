"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Zona } from "@territorio/shared";
import { ETIQUETA_AMENAZA } from "@/lib/formatos";

export function RegistroForm({ zonas }: { zonas: Zona[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [zonasSeleccionadas, setZonasSeleccionadas] = useState<string[]>(
    zonas[0] ? [zonas[0].id_zona] : []
  );
  const [aceptaNotificaciones, setAceptaNotificaciones] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  function toggleZona(idZona: string) {
    setZonasSeleccionadas((prev) =>
      prev.includes(idZona) ? prev.filter((z) => z !== idZona) : [...prev, idZona]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const res = await fetch("/api/auth/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          email,
          password,
          zonas: zonasSeleccionadas,
          acepta_notificaciones: aceptaNotificaciones,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No fue posible crear la cuenta.");
        return;
      }
      router.push(data.redirectTo ?? "/mi-hogar");
      router.refresh();
    } catch {
      setError("Error de conexión al registrar la cuenta.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-lg border border-t-4 border-marca-grisClaro border-t-marca-amarillo bg-marca-blanco p-8 shadow-sm">
        <h1 className="text-3xl font-black text-marca-azul">Registro ciudadano</h1>
        <p className="mt-2 text-base text-marca-gris">
          Crea tu cuenta para recibir alertas preventivas de tus zonas de interés y consultar la
          ficha de tu hogar una vez sea vinculada por la alcaldía.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-riesgo-critico bg-riesgo-critico/10 px-4 py-3 text-sm font-semibold text-riesgo-critico"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="nombre" className="block text-sm font-bold text-marca-azul">
              Nombre completo
            </label>
            <input
              id="nombre"
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Ana María Torres"
              className="mt-1.5 w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/25"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-sm font-bold text-marca-azul">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="mt-1.5 w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/25"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-bold text-marca-azul">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="mt-1.5 w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/25"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-bold text-marca-azul">
              Zonas de interés para alertas
            </span>
            <p className="mt-0.5 text-xs text-marca-gris">
              Selecciona una o más zonas donde vives o transitas habitualmente.
            </p>
            <div className="mt-2.5 grid max-h-56 grid-cols-1 gap-2 overflow-y-auto rounded-md border border-marca-grisClaro p-3 sm:grid-cols-2">
              {zonas.map((z) => {
                const activa = zonasSeleccionadas.includes(z.id_zona);
                return (
                  <label
                    key={z.id_zona}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-sm border p-2.5 text-sm ${
                      activa
                        ? "border-marca-azul bg-marca-azul/5 font-semibold text-marca-azul"
                        : "border-marca-grisClaro text-marca-gris hover:border-marca-azul/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={activa}
                      onChange={() => toggleZona(z.id_zona)}
                      className="mt-1 h-4 w-4 accent-marca-azul"
                    />
                    <span>
                      <span className="block font-bold text-marca-azul">
                        {z.id_zona} · {z.nombre_zona}
                      </span>
                      <span className="text-xs text-marca-gris">
                        {ETIQUETA_AMENAZA[z.tipo_amenaza]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-md border border-marca-grisClaro bg-marca-grisClaro/20 p-4 text-sm text-marca-gris">
            <input
              type="checkbox"
              checked={aceptaNotificaciones}
              onChange={(e) => setAceptaNotificaciones(e.target.checked)}
              className="mt-1 h-4 w-4 accent-marca-azul"
            />
            <span>
              <strong className="text-marca-azul">Consentimiento (Ley 1581 de 2012):</strong>{" "}
              Autorizo el tratamiento de mis datos para recibir alertas preventivas de riesgo en las
              zonas seleccionadas. Puedo revocar este consentimiento en cualquier momento desde Mi
              hogar.
            </span>
          </label>

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-md bg-marca-azul px-4 py-3 text-base font-semibold text-marca-blanco hover:opacity-95 disabled:opacity-60"
          >
            {cargando ? "Creando cuenta..." : "Crear cuenta ciudadana"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-marca-gris">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-bold text-marca-azul underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
