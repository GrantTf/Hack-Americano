"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { puede, type Rol, type UsuarioSesion } from "@territorio/shared";
import { BotonTema } from "@/components/BotonTema";

interface BarraNavegacionProps {
  usuario: UsuarioSesion | null;
}

export function BarraNavegacion({ usuario }: BarraNavegacionProps) {
  const pathname = usePathname();
  const router = useRouter();
  const rol: Rol = usuario?.rol ?? "anonimo";

  const enlaces: { href: string; label: string; visible: boolean }[] = [
    { href: "/", label: "Inicio público", visible: puede(rol, "publico:leer") },
    { href: "/barrios", label: "Barrios", visible: puede(rol, "publico:leer") },
    { href: "/panel", label: "Panel de riesgo", visible: puede(rol, "inmuebles:leer") },
    { href: "/mi-hogar", label: "Mi hogar", visible: puede(rol, "mi_hogar:leer") },
    { href: "/admin/reportes", label: "Reportes IA", visible: puede(rol, "notificaciones:enviar") },
    { href: "/admin/usuarios", label: "Usuarios", visible: puede(rol, "usuarios:gestionar") },
  ];

  async function cerrarSesion() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="no-print sticky top-0 z-40 bg-marca-azul text-marca-blanco shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-marca-blanco p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-ungrd.png" alt="UNGRD" width={26} height={40} className="h-8 w-auto" />
          </span>
          <div className="leading-tight">
            <span className="block text-xl font-extrabold tracking-tight text-marca-blanco">
              GeoVigía
            </span>
            <span className="block text-[11px] font-semibold tracking-wide text-marca-amarillo">
              Proyecto UNGRD · Ley 1523
            </span>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1 sm:gap-2" aria-label="Navegación principal">
          {enlaces
            .filter((e) => e.visible)
            .map((enlace) => {
              const activo =
                enlace.href === "/"
                  ? pathname === "/"
                  : pathname === enlace.href || pathname.startsWith(`${enlace.href}/`);
              return (
                <Link
                  key={enlace.href}
                  href={enlace.href}
                  className={`inline-flex min-h-[44px] items-center border-b-[3px] px-3 py-1.5 text-sm font-bold transition-colors sm:text-base ${
                    activo
                      ? "border-marca-amarillo text-marca-amarillo"
                      : "border-transparent text-marca-blanco/90 hover:border-marca-amarillo/60 hover:text-marca-blanco"
                  }`}
                >
                  {enlace.label}
                </Link>
              );
            })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <BotonTema />
          {usuario ? (
            <>
              <div className="hidden text-right text-sm leading-tight sm:block">
                <div className="font-bold text-marca-blanco">{usuario.nombre}</div>
                <div className="text-xs font-semibold uppercase tracking-wider text-marca-amarillo">
                  {usuario.rol}
                </div>
              </div>
              <button
                type="button"
                onClick={cerrarSesion}
                className="inline-flex min-h-[44px] items-center rounded-md border border-marca-blanco/35 px-3.5 py-2 text-sm font-semibold text-marca-blanco hover:bg-marca-blanco/10"
              >
                Salir
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/registro"
                className="inline-flex min-h-[44px] items-center rounded-md border border-marca-blanco/40 px-3.5 py-2 text-sm font-semibold text-marca-blanco hover:bg-marca-blanco/10"
              >
                Registrarse
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-md bg-marca-amarillo px-4 py-2 text-sm font-bold text-marca-azul hover:opacity-95"
              >
                Iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
