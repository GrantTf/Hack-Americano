// Lo que importan los demás módulos (Sergio en mapa/): guards y decorador.
export { JwtAuthGuard } from './jwt-auth.guard.js';
export { JwtOpcionalGuard } from './jwt-opcional.guard.js';
export { PermisosGuard } from './permisos.guard.js';
export { Permisos, PERMISOS_KEY } from './permisos.decorator.js';
export type { UsuarioJwt } from './usuario-jwt.js';
export { UsuarioActual } from './usuario.decorator.js';
export { LimiteReporte } from './limite-intentos.guard.js';
