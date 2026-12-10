"use client";

import { useEffect, useState } from "react";

export type ModoTema = "light" | "dark";
export const STORAGE_KEY_TEMA = "tp-theme";
export const EVENTO_TEMA = "tp-theme-change";

export function leerTemaActual(): ModoTema {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function aplicarTema(modo: ModoTema) {
  document.documentElement.dataset.theme = modo;
  document.documentElement.style.colorScheme = modo;
  try {
    localStorage.setItem(STORAGE_KEY_TEMA, modo);
  } catch {
    // ignorar en navegadores con storage bloqueado
  }
  window.dispatchEvent(new CustomEvent<ModoTema>(EVENTO_TEMA, { detail: modo }));
}

export function useModoTema(): { modo: ModoTema; alternar: () => void } {
  const [modo, setModo] = useState<ModoTema>("light");

  useEffect(() => {
    setModo(leerTemaActual());

    const onCambio = (e: Event) => {
      const detail = (e as CustomEvent<ModoTema>).detail;
      setModo(detail === "dark" ? "dark" : leerTemaActual());
    };

    window.addEventListener(EVENTO_TEMA, onCambio);
    return () => window.removeEventListener(EVENTO_TEMA, onCambio);
  }, []);

  function alternar() {
    const siguiente: ModoTema = modo === "dark" ? "light" : "dark";
    setModo(siguiente);
    aplicarTema(siguiente);
  }

  return { modo, alternar };
}

export function BotonTema() {
  const { modo, alternar } = useModoTema();
  const esOscuro = modo === "dark";

  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={esOscuro}
      aria-label={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-marca-blanco/35 px-3 py-2 text-sm font-semibold text-marca-blanco transition-colors hover:bg-marca-blanco/10"
    >
      {esOscuro ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-marca-amarillo"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-marca-amarillo"
          aria-hidden="true"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      <span className="hidden md:inline">{esOscuro ? "Claro" : "Oscuro"}</span>
    </button>
  );
}
