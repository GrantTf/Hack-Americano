import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermisosGuard } from './permisos.guard.js';

function ctx(user?: object): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('PermisosGuard', () => {
  const reflector = new Reflector();
  const guard = new PermisosGuard(reflector);
  const exigir = (...p: string[]) => vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(p);

  it('sin @Permisos deja pasar', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(ctx())).toBe(true);
  });
  it('anónimo sin token a inmuebles:leer da 401', () => {
    exigir('inmuebles:leer');
    expect(() => guard.canActivate(ctx())).toThrow(UnauthorizedException);
  });
  it('ciudadano a inmuebles:leer da 403', () => {
    exigir('inmuebles:leer');
    expect(() => guard.canActivate(ctx({ sub: 5, rol: 'ciudadano' }))).toThrow(ForbiddenException);
  });
  it('funcionario a inmuebles:leer pasa', () => {
    exigir('inmuebles:leer');
    expect(guard.canActivate(ctx({ sub: 2, rol: 'funcionario' }))).toBe(true);
  });
  it('solo admin tiene usuarios:gestionar', () => {
    exigir('usuarios:gestionar');
    expect(() => guard.canActivate(ctx({ sub: 2, rol: 'funcionario' }))).toThrow(ForbiddenException);
    expect(guard.canActivate(ctx({ sub: 1, rol: 'admin' }))).toBe(true);
  });
});
