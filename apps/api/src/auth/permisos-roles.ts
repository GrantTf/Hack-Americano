import type { Permiso, Rol } from '@territorio/shared';

/**
 * Copia en tiempo de ejecución de PERMISOS_POR_ROL de @territorio/shared.
 * La función de Vercel no incluye el paquete del workspace, así que la API no lo importa al ejecutarse
 * (solo sus tipos). permisos-roles.spec.ts falla si esta tabla se separa de la de shared.
 */
export const PERMISOS_POR_ROL_API: Record<Rol, readonly Permiso[]> = {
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

export const puedeApi = (rol: Rol, permiso: Permiso) => PERMISOS_POR_ROL_API[rol].includes(permiso);
