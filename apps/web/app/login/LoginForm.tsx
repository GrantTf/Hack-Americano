"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { USAR_MOCK } from "@/lib/api";

const CUENTAS_DEMO = [
  { label: "Funcionario · Riesgo", email: "riesgo@territorio.demo" },
  { label: "Administrador", email: "admin@territorio.demo" },
  { label: "Ciudadana vinculada (ZI-01)", email: "ciudadana.esperanza@territorio.demo" },
  { label: "Vecino sin hogar vinculado", email: "vecino@territorio.demo" },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarClave, setMostrarClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(correo: string, clave: string) {
    setError(null);
    setCargando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: correo, password: clave }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          setError("Demasiados intentos. Espera un minuto y vuelve a intentar.");
        } else {
          setError(data.error ?? "Correo o contraseña incorrectos.");
        }
        return;
      }
      const destino = nextParam && nextParam.startsWith("/") ? nextParam : data.redirectTo ?? "/";
      router.push(destino);
      router.refresh();
    } catch {
      setError("No fue posible conectar con el servidor. Verifica tu conexión e intenta de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void enviar(email, password);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
      <div className="grid overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm md:grid-cols-12">
        {/* Columna izquierda (40 % en desktop, encabezado azul arriba en móvil) */}
        <section className="flex flex-col justify-between bg-marca-azul text-marca-blanco md:col-span-5">
          <div className="space-y-6 p-8 md:p-10">
            <div className="space-y-3">
              <span className="inline-flex rounded-md bg-marca-blanco p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-ungrd.png" alt="UNGRD" width={42} height={64} className="h-16 w-auto" />
              </span>
              <br />
              <span className="inline-block rounded-sm bg-marca-amarillo px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-marca-azul">
                Gestión preventiva del riesgo
              </span>
              <h2 className="text-3xl font-black tracking-tight text-marca-blanco md:text-[40px] md:leading-tight">
                Territorio Previene
              </h2>
              <p className="text-base text-marca-blanco/90">
                Conoce el riesgo de tu territorio y qué hacer antes de que ocurra una emergencia.
              </p>
            </div>

            <div className="border-t border-marca-blanco/20 pt-6">
              <p className="text-5xl font-extrabold text-marca-amarillo">910</p>
              <p className="mt-1 text-base text-marca-blanco">
                inmuebles analizados en 14 zonas priorizadas con mapas de amenaza, hexágonos H3 y
                planes de prevención.
              </p>
            </div>
          </div>

          <div className="h-2 w-full bg-marca-amarillo" aria-hidden="true" />
        </section>

        {/* Columna derecha (60 % en desktop, formulario centrado máx. 420 px) */}
        <section className="flex items-center justify-center p-6 sm:p-10 md:col-span-7">
          <div className="w-full max-w-[420px]">
            <h1 className="text-3xl font-black text-marca-azul">Iniciar sesión</h1>
            <p className="mt-1.5 text-base text-marca-gris">
              Ingresa con tu cuenta de ciudadano, funcionario o administrador.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-md border border-riesgo-critico bg-riesgo-critico/10 px-4 py-3 text-sm font-semibold text-riesgo-critico"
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

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-bold text-marca-azul">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@territorio.demo"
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
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="min-h-[44px] w-full rounded-md border border-marca-grisClaro py-2.5 pl-3.5 pr-24 text-base text-marca-gris focus:border-marca-azul"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarClave((v) => !v)}
                    aria-label={mostrarClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm px-2.5 py-1 text-xs font-bold text-marca-azul hover:bg-marca-grisClaro/30"
                  >
                    {mostrarClave ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="min-h-[44px] w-full rounded-md bg-marca-azul px-4 py-2.5 text-base font-semibold text-marca-blanco transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {cargando ? "Ingresando..." : "Iniciar sesión"}
              </button>
            </form>

            <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm">
              <Link href="/registro" className="font-bold text-marca-azul underline">
                Crear cuenta de ciudadano
              </Link>
              <Link href="/recuperar" className="font-semibold text-marca-azul hover:underline">
                Olvidé mi contraseña
              </Link>
              <Link href="/" className="font-semibold text-marca-gris hover:text-marca-azul hover:underline">
                Seguir sin cuenta (vista pública)
              </Link>
            </div>

            {USAR_MOCK && (
              <div className="mt-8 border-t border-marca-grisClaro pt-6">
                <p className="text-sm font-bold text-marca-azul">
                  Accesos rápidos de demostración (modo mock)
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CUENTAS_DEMO.map((cuenta) => (
                    <button
                      key={cuenta.email}
                      type="button"
                      disabled={cargando}
                      onClick={() => void enviar(cuenta.email, "demo1234")}
                      className="min-h-[44px] rounded-md border border-marca-grisClaro bg-marca-grisClaro/25 px-3 py-2 text-left text-sm font-semibold text-marca-azul hover:border-marca-azul hover:bg-marca-grisClaro/45"
                    >
                      <div>{cuenta.label}</div>
                      <div className="truncate text-xs font-normal text-marca-gris">
                        {cuenta.email}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
