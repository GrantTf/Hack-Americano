import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Nunito_Sans } from "next/font/google";
import { tema } from "@territorio/shared";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { BarraNavegacion } from "@/components/BarraNavegacion";
import { PiePagina } from "@/components/PiePagina";
import { obtenerSesionServidor } from "@/lib/sesion";

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-nunito-sans",
});

export const metadata: Metadata = {
  title: "Territorio Previene · Gestión preventiva del riesgo",
  description:
    "Plataforma de priorización del riesgo territorial, alertas tempranas y planes de prevención por zona.",
};

const ESTILOS_TEMA = {
  "--tp-marca-azul": tema.marca.azul,
  "--tp-marca-amarillo": tema.marca.amarillo,
  "--tp-marca-gris": tema.marca.gris,
  "--tp-marca-gris-claro": tema.marca.grisClaro,
  "--tp-marca-blanco": tema.marca.blanco,
  "--tp-riesgo-bajo": tema.riesgo.bajo,
  "--tp-riesgo-medio": tema.riesgo.medio,
  "--tp-riesgo-alto": tema.riesgo.alto,
  "--tp-riesgo-critico": tema.riesgo.critico,
  "--tp-radio-sm": `${tema.radio.sm}px`,
  "--tp-radio-md": `${tema.radio.md}px`,
  "--tp-radio-lg": `${tema.radio.lg}px`,
} as CSSProperties;

const SCRIPT_TEMA_INICIAL = `(function(){try{if(localStorage.getItem('tp-theme')==='dark'){document.documentElement.dataset.theme='dark';document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const usuario = await obtenerSesionServidor();

  return (
    <html
      lang="es"
      className={nunitoSans.variable}
      style={ESTILOS_TEMA}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_INICIAL }} />
      </head>
      <body className="flex min-h-screen flex-col bg-marca-blanco text-marca-gris font-sans antialiased transition-colors duration-200">
        <BarraNavegacion usuario={usuario} />
        <main className="flex-1">{children}</main>
        <PiePagina />
      </body>
    </html>
  );
}
