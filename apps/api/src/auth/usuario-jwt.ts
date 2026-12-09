import type { Rol } from '@territorio/shared';

/** Payload del JWT (roles-permisos.md): { sub: id_usuario, rol, id_hogar? }, 8 h. */
export interface UsuarioJwt {
  sub: number;
  rol: Exclude<Rol, 'anonimo'>;
  id_hogar?: string;
}
