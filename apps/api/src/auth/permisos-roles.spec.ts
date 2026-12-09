import { PERMISOS_POR_ROL } from '@territorio/shared';
import { PERMISOS_POR_ROL_API } from './permisos-roles.js';

describe('PERMISOS_POR_ROL_API', () => {
  it('es igual a la tabla de @territorio/shared', () => {
    const ordenar = (t: Record<string, readonly string[]>) =>
      Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v].sort()]));
    expect(ordenar(PERMISOS_POR_ROL_API)).toEqual(ordenar(PERMISOS_POR_ROL));
  });
});
