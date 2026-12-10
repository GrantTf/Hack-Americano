import { describe, expect, it } from 'vitest';
import type { ImpactoPlan } from '@territorio/shared';
import { campoCsv, impactoACsv } from './impacto-csv.js';

const zona = {
  id_zona: 'Z01', nombre_zona: 'Arroyo; "León"', tipo_amenaza: 'inundacion' as const,
  inmuebles: 10, personas: 30, puntaje_antes: 70.25, puntaje_despues: 50, criticos_antes: 3, criticos_despues: 1,
  altos_antes: 4, altos_despues: 2, reubicados: 1, personas_reubicadas: 3, inmuebles_bajan_nivel: 5,
  personas_bajan_nivel: 15, personas_critico_alto_antes: 20, personas_critico_alto_despues: 8, costo_cop: 1234.6,
};
const impacto: ImpactoPlan = {
  metodo: 'x',
  por_zona: [zona],
  total: { ...zona, costo_por_persona_protegida_cop: 82 } as ImpactoPlan['total'],
};

describe('impactoACsv', () => {
  it('genera encabezado, una fila por zona y TOTAL, con ; y coma decimal', () => {
    const csv = impactoACsv(impacto);
    expect(csv.startsWith('﻿id_zona;nombre_zona;')).toBe(true);
    const lineas = csv.trim().split('\r\n');
    expect(lineas).toHaveLength(3);
    expect(lineas[1]).toContain('Z01;"Arroyo; ""León""";inundacion;10;30;70,3;50,0');
    expect(lineas[2].startsWith('TOTAL;Todas las zonas;;')).toBe(true);
    expect(lineas[1].endsWith(';1235')).toBe(true);
  });

  it('neutraliza textos que Excel tomaría como fórmula', () => {
    expect(campoCsv('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(campoCsv(-3)).toBe('-3');
  });
});
