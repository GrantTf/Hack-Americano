import { SetMetadata } from '@nestjs/common';
import type { Permiso } from '@territorio/shared';

export const PERMISOS_KEY = 'permisos';

/** Exige uno o más permisos de roles-permisos.md. Usar con PermisosGuard. */
export const Permisos = (...permisos: Permiso[]) => SetMetadata(PERMISOS_KEY, permisos);
