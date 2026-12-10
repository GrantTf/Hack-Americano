import { type Nivel, type TipoAmenaza, tema } from '@territorio/shared';

export { tema };

export const FUENTES = {
  light: 'NunitoSans_300Light',
  regular: 'NunitoSans_400Regular',
  semibold: 'NunitoSans_600SemiBold',
  bold: 'NunitoSans_700Bold',
  extrabold: 'NunitoSans_800ExtraBold',
  black: 'NunitoSans_900Black',
} as const;

export const ETIQUETA_NIVEL: Record<Nivel, string> = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
  critico: 'Crítico',
};

export function colorTextoNivel(nivel: Nivel): string {
  return nivel === 'medio' ? tema.marca.azul : tema.marca.blanco;
}

export function colorConOpacidad(hex: string, opacidad: number): string {
  const limpio = hex.replace('#', '');
  const r = parseInt(limpio.slice(0, 2), 16);
  const g = parseInt(limpio.slice(2, 4), 16);
  const b = parseInt(limpio.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacidad})`;
}

export function colorDeNivelAmenaza(nivelAmenaza: string | null | undefined): string {
  const normalizado = (nivelAmenaza ?? '').toLowerCase();
  if (normalizado === 'critico' || normalizado === 'crítico') return tema.riesgo.critico;
  if (normalizado === 'alta' || normalizado === 'alto') return tema.riesgo.alto;
  if (normalizado === 'media' || normalizado === 'medio') return tema.riesgo.medio;
  return tema.riesgo.bajo;
}

export const ETIQUETA_AMENAZA: Record<TipoAmenaza, string> = {
  inundacion: 'Inundación',
  deslizamiento: 'Deslizamiento',
  incendio_forestal: 'Incendio forestal',
};

/** Ancho máximo del contenido (como el max-w de la web), para tablets y celulares en horizontal. */
export const ANCHO_MAXIMO = 960;

/** Estilo para el contentContainerStyle de cada ScrollView: centra y limita el ancho. */
export const CONTENEDOR = {
  width: '100%',
  maxWidth: ANCHO_MAXIMO,
  alignSelf: 'center',
  padding: 16,
  paddingBottom: 28,
} as const;

/** Nivel con más inmuebles. Si no hay ninguno devuelve 'bajo' (no 'critico'). */
export function nivelPredominante(
  porNivel: Partial<Record<Nivel, number>> | null | undefined,
): Nivel {
  const orden: Nivel[] = ['critico', 'alto', 'medio', 'bajo'];
  let mejor: Nivel = 'bajo';
  let max = 0;
  for (const n of orden) {
    const cantidad = porNivel?.[n] ?? 0;
    if (cantidad > max) {
      max = cantidad;
      mejor = n;
    }
  }
  return mejor;
}

const fmtNumero = new Intl.NumberFormat('es-CO');
export function formatearNumero(n: number): string {
  return fmtNumero.format(n);
}

const fmtCop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});
export function formatearCop(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return 'Sin estimar';
  return fmtCop.format(valor);
}
