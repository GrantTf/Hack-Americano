"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Zona } from "@territorio/shared";
import { ETIQUETA_AMENAZA } from "@/lib/formatos";
import { VerificarCorreo } from "@/components/VerificarCorreo";

export function RegistroForm({ zonas }: { zonas: Zona[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [correoListo, setCorreoListo] = useState(false);
  const [tokenVerificacion, setTokenVerificacion] = useState<string | undefined>();
  const [password, setPassword] = useState("");
  const [mostrarClave, setMostrarClave] = useState(false);
  const [zonasSeleccionadas, setZonasSeleccionadas] = useState<string[]>(
    zonas[0] ? [zonas[0].id_zona] : []
  );
  // Ley 1581: casilla de consentimiento SIN marcar por defecto
  const [aceptaNotificaciones, setAceptaNotificaciones] = useState(false);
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
          token_verificacion: tokenVerificacion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          setError("Demasiados intentos. Espera un minuto y vuelve a intentar.");
        } else {
          setError(data.error ?? "Revisa los datos ingresados e intenta nuevamente.");
        }
        return;
      }
      router.push(data.redirectTo ?? "/mi-hogar");
      router.refresh();
    } catch {
      setError("No fue posible conectar con el servidor. Intenta de nuevo en unos segundos.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm">
        <div className="border-b-4 border-marca-amarillo bg-marca-azul px-8 py-6 text-marca-blanco">
          <h1 className="text-3xl font-black text-marca-blanco">Registro ciudadano</h1>
          <p className="mt-1.5 text-base text-marca-blanco/90">
            Crea tu cuenta para recibir alertas preventivas de tus zonas de interés y consultar la
            ficha de tu hogar una vez sea vinculada por la alcaldía.
          </p>
        </div>

        <div className="p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-md border border-riesgo-critico bg-riesgo-critico/10 px-4 py-3 text-sm font-semibold text-riesgo-critico"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {!correoListo ? (
            <VerificarCorreo
              proposito="registro"
              onVerificado={(correo, token) => {
                setEmail(correo);
                setTokenVerificacion(token);
                setCorreoListo(true);
              }}
            />
          ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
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
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-gris focus:border-marca-azul"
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
                  readOnly
                  placeholder="correo@ejemplo.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-gris focus:border-marca-azul"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-bold text-marca-azul">
                  Contraseña
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={mostrarClave ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="min-h-[44px] w-full rounded-md border border-marca-grisClaro py-2.5 pl-3.5 pr-20 text-base text-marca-gris focus:border-marca-azul"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarClave((v) => !v)}
                    aria-label={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm px-2 py-1 text-xs font-bold text-marca-azul hover:bg-marca-grisClaro/30"
                  >
                    {mostrarClave ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-sm font-bold text-marca-azul">
                Zonas de interés para alertas
              </span>
              <p className="mt-0.5 text-sm text-marca-gris">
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

            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-marca-grisClaro bg-marca-grisClaro/20 p-4 text-sm text-marca-gris">
              <input
                type="checkbox"
                checked={aceptaNotificaciones}
                onChange={(e) => setAceptaNotificaciones(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-marca-azul"
              />
              <span>
                <strong className="text-marca-azul">
                  Consentimiento de tratamiento de datos (Ley 1581 de 2012):
                </strong>{" "}
                Autorizo de forma libre y voluntaria el tratamiento de mis datos de contacto para
                recibir alertas preventivas sobre mi hogar y las zonas seleccionadas. Entiendo que
                mis datos no se compartirán públicamente ni con terceros, y que puedo revocar esta
                autorización en cualquier momento desde la sección Mi hogar.
              </span>
            </label>

            <button
              type="submit"
              disabled={cargando}
              className="min-h-[44px] w-full rounded-md bg-marca-azul px-4 py-2.5 text-base font-semibold text-marca-blanco transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {cargando ? "Creando cuenta..." : "Crear cuenta ciudadana"}
            </button>
          </form>
          )}

          <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm">
            <p className="text-marca-gris">
              ¿Ya tienes cuenta?{" "}
              <Link href="/login" className="font-bold text-marca-azul underline">
                Inicia sesión
              </Link>
            </p>
            <Link href="/" className="font-semibold text-marca-gris hover:text-marca-azul hover:underline">
              Seguir sin cuenta (vista pública)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
