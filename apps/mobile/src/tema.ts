import { type Nivel, tema } from '@territorio/shared';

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
