import { describe, expect, it } from 'vitest';
import { armarImpacto } from './impacto.js';

const fila = (id: string, inmuebles: number, extra: Partial<Record<string, number>> = {}) => ({
  id_zona: id, nombre_zona: `Zona ${id}`, tipo_amenaza: 'inundacion',
  inmuebles: BigInt(inmuebles), personas: BigInt(inmuebles * 5),
  puntaje_antes: 60, puntaje_despues: 40,
  criticos_antes: 2n, criticos_despues: 0n, altos_antes: 4n, altos_despues: 1n,
  reubicados: 2n, personas_reubicadas: 10n, inmuebles_bajan_nivel: 5n, personas_bajan_nivel: 25n,
  personas_critico_alto_antes: 30n, personas_critico_alto_despues: 5n, costo_cop: '1000000',
  ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, v])),
});

describe('armarImpacto', () => {
  it('suma totales, pondera promedios y calcula costo por persona que baja de nivel', () => {
    const r = armarImpacto([fila('A', 10), fila('B', 20, { puntaje_antes: 30, puntaje_despues: 20 })] as never);
    expect(r.por_zona).toHaveLength(2);
    expect(r.total.inmuebles).toBe(30);
    expect(r.total.criticos_antes).toBe(4);
    expect(r.total.personas_bajan_nivel).toBe(50);
    expect(r.total.costo_cop).toBe(2_000_000);
    expect(r.total.costo_por_persona_protegida_cop).toBe(40_000);
    // antes: (60·10 + 30·20) / 30 = 40; después: (40·8 + 20·18) / 26 ≈ 26.2
    expect(r.total.puntaje_antes).toBe(40);
    expect(r.total.puntaje_despues).toBe(26.2);
    expect(r.metodo).toMatch(/estimación/);
  });

  it('no publica zonas con menos de 5 inmuebles (Ley 1581)', () => {
    const r = armarImpacto([fila('A', 10), fila('B', 4)] as never);
    expect(r.por_zona.map((z) => z.id_zona)).toEqual(['A']);
    expect(r.total.inmuebles).toBe(10);
  });

  it('sin personas que bajen de nivel no divide por cero', () => {
    const r = armarImpacto([fila('A', 10, { personas_bajan_nivel: 0 })] as never);
    expect(r.total.costo_por_persona_protegida_cop).toBeNull();
  });
});
