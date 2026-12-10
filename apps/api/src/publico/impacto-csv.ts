import type { ImpactoPlan, ImpactoZona } from '@territorio/shared';

// Separador ";" y coma decimal: así Excel en español lo abre en columnas sin configurar nada.
const SEP = ';';
const decimal = (n: number) => n.toFixed(1).replace('.', ',');

const COLUMNAS: [string, (z: FilaCsv) => string | number][] = [
  ['id_zona', (z) => z.id_zona],
  ['nombre_zona', (z) => z.nombre_zona],
  ['tipo_amenaza', (z) => z.tipo_amenaza],
  ['inmuebles', (z) => z.inmuebles],
  ['personas', (z) => z.personas],
  ['puntaje_antes', (z) => decimal(z.puntaje_antes)],
  ['puntaje_despues', (z) => decimal(z.puntaje_despues)],
  ['criticos_antes', (z) => z.criticos_antes],
  ['criticos_despues', (z) => z.criticos_despues],
  ['altos_antes', (z) => z.altos_antes],
  ['altos_despues', (z) => z.altos_despues],
  ['reubicados', (z) => z.reubicados],
  ['personas_reubicadas', (z) => z.personas_reubicadas],
  ['inmuebles_bajan_nivel', (z) => z.inmuebles_bajan_nivel],
  ['personas_bajan_nivel', (z) => z.personas_bajan_nivel],
  ['personas_critico_alto_antes', (z) => z.personas_critico_alto_antes],
  ['personas_critico_alto_despues', (z) => z.personas_critico_alto_despues],
  ['costo_cop', (z) => Math.round(z.costo_cop)],
];

type FilaCsv = Omit<ImpactoZona, 'tipo_amenaza'> & { tipo_amenaza: string };

/** Escapa un campo CSV (RFC 4180) y neutraliza fórmulas al abrirlo en Excel. */
export function campoCsv(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = `'${s}`;
  return /["\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV del impacto del plan: una fila por zona y una fila TOTAL. Solo agregados (Ley 1581). */
export function impactoACsv(impacto: ImpactoPlan): string {
  const filas: FilaCsv[] = [
    ...impacto.por_zona,
    { ...impacto.total, id_zona: 'TOTAL', nombre_zona: 'Todas las zonas', tipo_amenaza: '' },
  ];
  const lineas = [
    COLUMNAS.map(([c]) => c).join(SEP),
    ...filas.map((f) => COLUMNAS.map(([, get]) => campoCsv(get(f))).join(SEP)),
  ];
  // BOM para que Excel lea bien las tildes.
  return '﻿' + lineas.join('\r\n') + '\r\n';
}
