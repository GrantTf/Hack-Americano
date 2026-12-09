import { agrupar } from './publico.service.js';

const f = (grupo: string, nivel: 'bajo' | 'medio' | 'alto' | 'critico', n: number) =>
  ({ grupo, nombre: grupo, nivel, inmuebles: BigInt(n), personas: BigInt(n * 3) });

describe('agrupar (regla de 5)', () => {
  it('fusiona en "otros" los grupos de menos de 5', () => {
    const r = agrupar([f('A', 'alto', 6), f('B', 'bajo', 2), f('C', 'medio', 3)]);
    expect(r.grupos.map((g) => [g.clave, g.inmuebles])).toEqual([['A', 6], ['otros', 5]]);
    expect(r.inmuebles).toBe(11);
    expect(r.personas).toBe(33);
  });
  it('si "otros" queda con menos de 5 no se muestra, pero cuenta en el total', () => {
    const r = agrupar([f('A', 'alto', 6), f('B', 'bajo', 2)]);
    expect(r.grupos.map((g) => g.clave)).toEqual(['A']);
    expect(r.inmuebles).toBe(8);
  });
  it('nunca hay un grupo visible con menos de 5', () => {
    const r = agrupar([f('A', 'alto', 1), f('A', 'bajo', 4), f('B', 'bajo', 4)]);
    expect(r.grupos.every((g) => g.inmuebles >= 5)).toBe(true);
  });
});
