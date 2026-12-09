// Roles y permisos · copia fiel de docs/sdd/contracts/roles-permisos.md (dueño: Gianca).
// La seguridad real está en la API (@Permisos + PermisosGuard). Web y app usan puede() solo para mostrar u ocultar.

export type Rol = 'anonimo' | 'ciudadano' | 'funcionario' | 'admin';
export type Permiso =
  | 'publico:leer' | 'dispositivos:registrar' | 'mi_hogar:leer' | 'mi_perfil:editar'
  | 'inmuebles:leer' | 'planes:leer' | 'planes:editar' | 'notificaciones:enviar'
  | 'notificaciones:leer' | 'alertas:simular' | 'visitas:registrar'
  | 'usuarios:gestionar' | 'zonas:configurar';

export const ROLES: readonly Rol[] = ['anonimo', 'ciudadano', 'funcionario', 'admin'];

export const PERMISOS: readonly Permiso[] = [
  'publico:leer', 'dispositivos:registrar', 'mi_hogar:leer', 'mi_perfil:editar',
  'inmuebles:leer', 'planes:leer', 'planes:editar', 'notificaciones:enviar',
  'notificaciones:leer', 'alertas:simular', 'visitas:registrar',
  'usuarios:gestionar', 'zonas:configurar',
];

// Tabla tal cual el contrato. Ojo: mi_hogar:leer es solo del ciudadano (funcionario y admin no lo tienen).
export const PERMISOS_POR_ROL: Record<Rol, Permiso[]> = {
  anonimo: ['publico:leer', 'dispositivos:registrar'],
  ciudadano: ['publico:leer', 'dispositivos:registrar', 'mi_hogar:leer', 'mi_perfil:editar'],
  funcionario: [
    'publico:leer', 'dispositivos:registrar', 'mi_perfil:editar',
    'inmuebles:leer', 'planes:leer', 'planes:editar', 'notificaciones:enviar',
    'notificaciones:leer', 'alertas:simular', 'visitas:registrar',
  ],
  admin: [
    'publico:leer', 'dispositivos:registrar', 'mi_perfil:editar',
    'inmuebles:leer', 'planes:leer', 'planes:editar', 'notificaciones:enviar',
    'notificaciones:leer', 'alertas:simular', 'visitas:registrar',
    'usuarios:gestionar', 'zonas:configurar',
  ],
};

export const puede = (rol: Rol, permiso: Permiso) => PERMISOS_POR_ROL[rol].includes(permiso);
