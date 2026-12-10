"use server";

import { revalidatePath } from "next/cache";
import {
  puede,
  type AccionPlan,
  type CambioPerfil,
  type EstadoReporte,
  type Permiso,
  type Rol,
} from "@territorio/shared";
import { obtenerApi } from "@/lib/api";
import { obtenerSesionServidor, obtenerTokenServidor } from "@/lib/sesion";

async function requerirPermiso(permiso: Permiso) {
  const [sesion, token] = await Promise.all([
    obtenerSesionServidor(),
    obtenerTokenServidor(),
  ]);
  const rol: Rol = sesion?.rol ?? "anonimo";
  if (!token || !puede(rol, permiso)) {
    throw new Error("No tienes permiso para realizar esta acción.");
  }
  return { api: obtenerApi(token), sesion };
}

export async function simularLluviaAction(idZona: string, lluviaMm: number) {
  const { api } = await requerirPermiso("alertas:simular");
  const res = await api.simularLluvia(idZona, lluviaMm);
  revalidatePath(`/panel/zonas/${idZona}`);
  revalidatePath("/");
  return res;
}

export async function guardarPlanAction(idZona: string, acciones: AccionPlan[]) {
  const { api } = await requerirPermiso("planes:editar");
  const res = await api.guardarPlan(idZona, acciones);
  revalidatePath(`/panel/zonas/${idZona}`);
  return res;
}

export async function sugerirPlanAction(idZona: string) {
  const { api } = await requerirPermiso("planes:editar");
  return api.sugerirPlan(idZona);
}

export async function notificarZonaAction(datos: {
  id_zona: string;
  titulo: string;
  mensaje: string;
}) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  const res = await api.notificarZona(datos);
  revalidatePath(`/panel/zonas/${datos.id_zona}`);
  revalidatePath("/");
  return res;
}

export async function notificarHogarAction(datos: {
  id_hogar: string;
  titulo: string;
  mensaje: string;
}) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  return api.notificarHogar(datos);
}

export async function actualizarPerfilAction(cambios: CambioPerfil) {
  const { api } = await requerirPermiso("mi_perfil:editar");
  const res = await api.actualizarYo(cambios);
  revalidatePath("/mi-hogar");
  return res;
}

export async function crearUsuarioAction(datos: {
  email: string;
  password: string;
  nombre: string;
  rol: "funcionario" | "admin";
}) {
  const { api } = await requerirPermiso("usuarios:gestionar");
  const res = await api.crearUsuario(datos);
  revalidatePath("/admin/usuarios");
  return res;
}

export async function actualizarUsuarioAction(
  id: number,
  cambios: { rol?: Rol; activo?: boolean; id_hogar?: string | null }
) {
  const { api } = await requerirPermiso("usuarios:gestionar");
  const res = await api.actualizarUsuario(id, cambios);
  revalidatePath("/admin/usuarios");
  return res;
}

export async function obtenerVecinosHexagonoPublicoAction(celda: string, k = 1) {
  return obtenerApi().mapaHexagonoVecinos(celda, k);
}

export async function obtenerVecinosHexagonoPanelAction(celda: string, k = 1) {
  const { api } = await requerirPermiso("inmuebles:leer");
  return api.mapaHexagonoVecinos(celda, k);
}

export async function pedirVinculoHogarAction(d: {
  direccion: string;
  barrio?: string;
  codigo_predial?: string;
}) {
  const { api } = await requerirPermiso("mi_hogar:leer");
  const res = await api.pedirVinculoHogar(d);
  revalidatePath("/mi-hogar");
  return res;
}

export async function candidatosHogarAction(idSolicitud: number) {
  const { api } = await requerirPermiso("usuarios:gestionar");
  return api.candidatosHogar(idSolicitud);
}

export async function resolverSolicitudHogarAction(
  idSolicitud: number,
  d: { accion: "aprobar" | "rechazar"; id_hogar?: string; nota?: string }
) {
  const { api } = await requerirPermiso("usuarios:gestionar");
  const res = await api.resolverSolicitudHogar(idSolicitud, d);
  revalidatePath("/admin/usuarios");
  return res;
}

// ---- Reportes ciudadanos (revisión de admin/funcionario; QVAC solo sugiere)
export async function cambiarEstadoReporteAction(id: number, estado: EstadoReporte) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  return api.cambiarEstadoReporte(id, estado);
}

export async function reanalizarReporteAction(id: number) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  return api.reanalizarReporte(id);
}

export async function informeQvacReportesAction() {
  const { api } = await requerirPermiso("notificaciones:enviar");
  return api.informeQvacReportes();
}

// ---- Alertas propuestas por lluvia: la persona decide si salen
export async function enviarAlertaPropuestaAction(id: number, cambios: { titulo?: string; mensaje?: string }) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  const r = await api.enviarAlertaPropuesta(id, cambios);
  revalidatePath("/");
  return r;
}

export async function descartarAlertaPropuestaAction(id: number) {
  const { api } = await requerirPermiso("notificaciones:enviar");
  return api.descartarAlertaPropuesta(id);
}
