"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { VerificarCorreo } from "@/components/VerificarCorreo";

export function RecuperarForm() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [sinCorreo, setSinCorreo] = useState(false);
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const res = await fetch("/api/auth/restablecer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token_verificacion: token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos cambiar la contraseña.");
        return;
      }
      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("No fue posible conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm">
        <div className="border-b-4 border-marca-amarillo bg-marca-azul px-8 py-6 text-marca-blanco">
          <h1 className="text-2xl font-black text-marca-blanco">Cambiar contraseña</h1>
          <p className="mt-1.5 text-sm text-marca-blanco/90">
            Te enviamos un código a tu correo y con él creas una contraseña nueva.
          </p>
        </div>
        <div className="p-8">
          {sinCorreo ? (
            <p className="text-sm text-marca-gris">
              El envío de correos todavía no está activo. Pide a un administrador que te ayude.
            </p>
          ) : !token ? (
            <VerificarCorreo
              proposito="recuperar"
              onVerificado={(_correo, t) => (t ? setToken(t) : setSinCorreo(true))}
            />
          ) : (
            <form onSubmit={guardar} className="space-y-5">
              {error && (
                <div role="alert" className="rounded-md border border-riesgo-critico bg-riesgo-critico/10 px-4 py-3 text-sm font-semibold text-riesgo-critico">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="nueva" className="block text-sm font-bold text-marca-azul">
                  Contraseña nueva
                </label>
                <input
                  id="nueva"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-marca-grisClaro px-3.5 py-2.5 text-base text-marca-gris focus:border-marca-azul"
                />
              </div>
              <button
                type="submit"
                disabled={cargando}
                className="min-h-[44px] w-full rounded-md bg-marca-azul px-4 py-2.5 text-base font-semibold text-marca-blanco hover:opacity-90 disabled:opacity-60"
              >
                {cargando ? "Guardando..." : "Guardar y entrar"}
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="font-bold text-marca-azul underline">
              Volver a iniciar sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
