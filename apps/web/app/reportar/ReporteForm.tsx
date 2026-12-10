"use client";

import { useState } from "react";
import type { Nivel, TipoAmenaza } from "@territorio/shared";
import { BadgeNivel } from "@/components/BadgeNivel";

interface ReporteCreado {
  id_reporte: number;
  tipo_evento: TipoAmenaza;
  descripcion: string;
  lat: number;
  lon: number;
  precision_gps_m: number | null;
  id_zona: string | null;
  nombre_zona: string | null;
  celda_h3: string | null;
  severidad_ia: Nivel | null;
  analisis_ia: string | null;
  creado_en: string;
}

const OPCIONES_EVENTO: { valor: TipoAmenaza; titulo: string; detalle: string }[] = [
  {
    valor: "inundacion",
    titulo: "Inundación / Arroyo",
    detalle: "Desbordamiento, empozamiento grave o arroyo peligroso",
  },
  {
    valor: "deslizamiento",
    titulo: "Deslizamiento",
    detalle: "Remoción en masa, grietas en ladera o caída de tierra",
  },
  {
    valor: "incendio_forestal",
    titulo: "Incendio forestal",
    detalle: "Fuego en vegetación, humo denso o conato en ladera",
  },
];

async function comprimirImagen(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la foto seleccionada."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("El archivo no es una imagen válida."));
      img.onload = () => {
        const maxAncho = 640;
        const escala = img.width > maxAncho ? maxAncho / img.width : 1;
        const w = Math.round(img.width * escala);
        const h = Math.round(img.height * escala);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("No se pudo procesar la imagen."));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ReporteForm({ nombreUsuario }: { nombreUsuario?: string | null }) {
  const [tipoEvento, setTipoEvento] = useState<TipoAmenaza>("inundacion");
  const [descripcion, setDescripcion] = useState("");
  const [reportadoPor, setReportadoPor] = useState(nombreUsuario ?? "");
  const [lat, setLat] = useState<string>("");
  const [lon, setLon] = useState<string>("");
  const [precisionGps, setPrecisionGps] = useState<number | null>(null);
  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);
  const [fotoCapturadaEn, setFotoCapturadaEn] = useState<string | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [mensajeGps, setMensajeGps] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ReporteCreado | null>(null);

  function capturarGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMensajeGps("Tu navegador no soporta GPS; puedes ingresar las coordenadas manualmente.");
      return;
    }

    setBuscandoGps(true);
    setMensajeGps("Obteniendo coordenadas GPS de alta precisión...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLon(pos.coords.longitude.toFixed(6));
        setPrecisionGps(Math.round(pos.coords.accuracy));
        setFotoCapturadaEn(new Date().toISOString());
        setMensajeGps(
          `GPS capturado: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)} (±${Math.round(pos.coords.accuracy)} m)`,
        );
        setBuscandoGps(false);
      },
      (geoErr) => {
        setMensajeGps(
          `No se pudo leer el GPS automáticamente (${geoErr.message}). Activa el permiso o ingresa las coordenadas de referencia.`,
        );
        setBuscandoGps(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }

  async function onSeleccionarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const comprimida = await comprimirImagen(file);
      setFotoDataUrl(comprimida);
      setFotoCapturadaEn(new Date().toISOString());
      // Captura automática de GPS al tomar la foto del reporte
      capturarGps();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const latNum = Number(lat);
    const lonNum = Number(lon);
    if (!Number.isFinite(latNum) || !Number.isFinite(lonNum) || lat.trim() === "" || lon.trim() === "") {
      setError("Debes capturar o ingresar las coordenadas GPS donde se tomó la foto del reporte.");
      return;
    }

    if (descripcion.trim().length < 5) {
      setError("Describe brevemente el accidente o evento (mínimo 5 caracteres).");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo_evento: tipoEvento,
          descripcion: descripcion.trim(),
          lat: latNum,
          lon: lonNum,
          precision_gps_m: precisionGps ?? undefined,
          foto_data_url: fotoDataUrl ?? undefined,
          foto_capturada_en: fotoCapturadaEn ?? new Date().toISOString(),
          reportado_por: reportadoPor.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el reporte.");
      }

      setResultado(data as ReporteCreado);
      setDescripcion("");
      setFotoDataUrl(null);
    } catch (err) {
      setError((err as Error).message || "Error al enviar el reporte.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-6">
      {resultado ? (
        <div className="rounded-xl border-2 border-marca-azul bg-marca-blanco p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-marca-azul">
              Reporte #{resultado.id_reporte} almacenado para análisis
            </h2>
            {resultado.severidad_ia ? <BadgeNivel nivel={resultado.severidad_ia} /> : null}
          </div>

          <p className="mt-2 text-sm text-marca-gris">
            Coordenadas GPS base:{" "}
            <strong className="text-marca-azul">
              {resultado.lat.toFixed(5)}, {resultado.lon.toFixed(5)}
            </strong>{" "}
            {resultado.id_zona ? `· Zona detectada: ${resultado.id_zona} (${resultado.nombre_zona ?? ""})` : "· Fuera de zona priorizada"}{" "}
            {resultado.celda_h3 ? `· Celda H3: ${resultado.celda_h3}` : ""}
          </p>

          {resultado.analisis_ia ? (
            <div className="mt-4 rounded-lg border border-marca-grisClaro bg-marca-grisClaro/25 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-marca-azul">
                Triaje inicial · IA local QVAC
              </div>
              <p className="mt-1 text-sm leading-relaxed text-marca-gris">{resultado.analisis_ia}</p>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setResultado(null)}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco hover:opacity-95"
          >
            Enviar otro reporte
          </button>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-6 rounded-xl border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm">
        <div>
          <span className="block text-sm font-bold text-marca-azul">1. Tipo de evento o accidente</span>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {OPCIONES_EVENTO.map((op) => {
              const activo = tipoEvento === op.valor;
              return (
                <button
                  key={op.valor}
                  type="button"
                  onClick={() => setTipoEvento(op.valor)}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    activo
                      ? "border-2 border-marca-azul bg-marca-azul text-marca-blanco"
                      : "border-marca-grisClaro bg-marca-blanco text-marca-azul hover:border-marca-azul"
                  }`}
                >
                  <div className="text-sm font-extrabold">{op.titulo}</div>
                  <div className={`mt-1 text-xs ${activo ? "text-marca-blanco/90" : "text-marca-gris"}`}>
                    {op.detalle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="foto-reporte" className="block text-sm font-bold text-marca-azul">
              2. Foto del evento (activa captura de GPS)
            </label>
            <input
              id="foto-reporte"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onSeleccionarFoto}
              className="mt-2 block w-full cursor-pointer rounded-lg border border-marca-grisClaro p-2.5 text-sm text-marca-gris file:mr-3 file:rounded-md file:border-0 file:bg-marca-azul file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-marca-blanco"
            />
            {fotoDataUrl ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-marca-grisClaro">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotoDataUrl}
                  alt="Vista previa del reporte ciudadano"
                  className="max-h-56 w-full object-cover"
                />
              </div>
            ) : null}
          </div>

          <div>
            <span className="block text-sm font-bold text-marca-azul">
              3. Coordenadas GPS donde se toma la foto
            </span>
            <button
              type="button"
              onClick={capturarGps}
              disabled={buscandoGps}
              className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-marca-amarillo px-4 py-2 text-sm font-bold text-marca-azul hover:opacity-95 disabled:opacity-60"
            >
              {buscandoGps ? "Obteniendo GPS..." : "Capturar ubicación GPS actual"}
            </button>

            {mensajeGps ? (
              <p className="mt-2 text-xs font-semibold text-marca-azul">{mensajeGps}</p>
            ) : null}

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lat-gps" className="block text-xs font-bold text-marca-gris">
                  Latitud
                </label>
                <input
                  id="lat-gps"
                  type="number"
                  step="any"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="10.987800"
                  className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
                />
              </div>
              <div>
                <label htmlFor="lon-gps" className="block text-xs font-bold text-marca-gris">
                  Longitud
                </label>
                <input
                  id="lon-gps"
                  type="number"
                  step="any"
                  required
                  value={lon}
                  onChange={(e) => setLon(e.target.value)}
                  placeholder="-74.788900"
                  className="mt-1 w-full rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="descripcion-reporte" className="block text-sm font-bold text-marca-azul">
            4. Descripción de lo ocurrido
          </label>
          <textarea
            id="descripcion-reporte"
            rows={3}
            required
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Describe la situación (nivel del agua, vías bloqueadas, presencia de humo o grietas). No incluyas nombres ni teléfonos de terceros (Ley 1581)."
            className="mt-2 w-full rounded-lg border border-marca-grisClaro px-3 py-2.5 text-sm text-marca-azul"
          />
        </div>

        <div>
          <label htmlFor="reportado-por" className="block text-sm font-bold text-marca-azul">
            Tu nombre (opcional)
          </label>
          <input
            id="reportado-por"
            type="text"
            value={reportadoPor}
            onChange={(e) => setReportadoPor(e.target.value)}
            placeholder="Ciudadano"
            className="mt-1 w-full max-w-md rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
          />
        </div>

        {error ? (
          <div className="rounded-lg border border-riesgo-critico bg-riesgo-critico/10 p-3 text-sm font-semibold text-riesgo-critico">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex min-h-[46px] items-center rounded-md bg-marca-azul px-6 py-2.5 text-sm font-bold text-marca-blanco hover:opacity-95 disabled:opacity-60"
        >
          {enviando ? "Guardando y analizando con QVAC..." : "Enviar reporte con GPS"}
        </button>
      </form>
    </div>
  );
}
