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
        setError(data.error ?? "No fue posible iniciar sesión.");
        return;
      }
      const destino = nextParam && nextParam.startsWith("/") ? nextParam : data.redirectTo ?? "/";
      router.push(destino);
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión.");
    } finally {
      setCargando(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void enviar(email, password);
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-lg border border-t-4 border-marca-grisClaro border-t-marca-amarillo bg-marca-blanco p-8 shadow-sm">
        <h1 className="text-3xl font-black text-marca-azul">Iniciar sesión</h1>
        <p className="mt-2 text-base text-marca-gris">
          Accede con tu cuenta de ciudadano, funcionario o administrador de Territorio Previene.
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-azul focus:border-marca-azul focus:outline-none focus:ring-2 focus:ring-marca-azul/25"
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-md bg-marca-azul px-4 py-3 text-base font-semibold text-marca-blanco hover:opacity-95 disabled:opacity-60"
          >
            {cargando ? "Ingresando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-marca-gris">
          ¿Eres ciudadano y aún no tienes cuenta?{" "}
          <Link href="/registro" className="font-bold text-marca-azul underline">
            Regístrate aquí
          </Link>
        </p>

        {USAR_MOCK && (
          <div className="mt-8 border-t border-marca-grisClaro pt-6">
            <p className="text-sm font-bold text-marca-azul">
              Accesos rápidos de demostración (modo mock)
            </p>
            <p className="mt-1 text-xs text-marca-gris">
              Selecciona un perfil semilla para probar las vistas y permisos de cada rol.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CUENTAS_DEMO.map((cuenta) => (
                <button
                  key={cuenta.email}
                  type="button"
                  disabled={cargando}
                  onClick={() => void enviar(cuenta.email, "demo1234")}
                  className="rounded-md border border-marca-grisClaro bg-marca-grisClaro/25 px-3 py-2 text-left text-sm font-semibold text-marca-azul hover:border-marca-azul hover:bg-marca-grisClaro/45"
                >
                  <div>{cuenta.label}</div>
                  <div className="truncate text-xs font-normal text-marca-gris">{cuenta.email}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
