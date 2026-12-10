// Cliente HTTP tipado único para web (Next.js) y app (Expo). Ver "Cliente compartido" en api.md.
// Una función por endpoint. Con usarMock = true devuelve los mocks de packages/shared/mocks/.
// Usa solo fetch: sin dependencias extra. Web y app NO hacen fetch directo a la API.
import type {
  Alerta, AccionPlan, CambioPerfil, CandidatoHogar, NuevaSolicitudHogar, SolicitudHogar, FeatureCollection, HexagonosFeatureCollection, InmuebleDetalle, InmuebleResumen, MiHogar, Nivel,
  Notificacion, Pagina, Perfil, PlanZona, PublicoBarrios, PublicoResumen, ImpactoPlan, Registro, RegistroDispositivo,
  PropositoCodigo, RespuestaLogin, AlertaPropuesta, EstadoReporte, InformeQvac, ListaReportes, NuevoReporteCiudadano, ReporteCiudadano, SugerenciaPlan, TipoAmenaza, UsuarioAdmin, Zona, ErrorApi,
} from './tipos.js';
import type { Rol } from './permisos.js';

export interface OpcionesCliente {
  baseUrl: string;                       // ej. https://<proyecto>.vercel.app/api
  usarMock?: boolean;
  obtenerToken?: () => string | null | undefined;
}

export interface FiltrosInmuebles {
  zona?: string; barrio?: string; tipo_amenaza?: TipoAmenaza; nivel?: Nivel[];
  puntaje_min?: number; construccion_nueva?: boolean; pagina?: number; por_pagina?: number;
}
export interface FiltrosMapaInmuebles extends FiltrosInmuebles { bbox?: [number, number, number, number] }
export interface FiltrosNotificaciones { id_zona?: string; tipo?: 'zona' | 'hogar'; estado?: Notificacion['estado'] }

export class ErrorCliente extends Error {
  constructor(public status: number, public cuerpo: ErrorApi | null) {
    super(cuerpo?.error ?? `HTTP ${status}`);
  }
}

type Query = Record<string, string | number | boolean | string[] | number[] | undefined>;

function aQuery(q?: Query): string {
  if (!q) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

const mocks = () => import('../mocks/index.js');
const reporteMock = (): ReporteCiudadano => ({
  id_reporte: 101, tipo_evento: 'inundacion' as TipoAmenaza, descripcion: 'Reporte de ejemplo', lat: 10.98, lon: -74.8,
  precision_gps_m: 12, id_zona: 'ZI-01', nombre_zona: 'Inundación San Isidro - La Esperanza', celda_h3: '8866220591fffff',
  foto_data_url: null, foto_capturada_en: null, reportado_por: 'ciudadano', estado: 'pendiente' as EstadoReporte,
  severidad_ia: 'alto' as Nivel, analisis_ia: 'Sugerencia de ejemplo: verificar en campo.', creado_en: new Date().toISOString(),
});
const demora = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 150));

export function crearCliente({ baseUrl, usarMock = false, obtenerToken }: OpcionesCliente) {
  async function pedir<T>(metodo: string, ruta: string, opts: { query?: Query; body?: unknown; mock: () => Promise<T> }): Promise<T> {
    if (usarMock) return demora(await opts.mock());
    const token = obtenerToken?.();
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}${ruta}${aQuery(opts.query)}`, {
      method: metodo,
      headers: {
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    if (!res.ok) throw new ErrorCliente(res.status, await res.json().catch(() => null));
    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  return {
    // ---- Gianca · auth y usuarios (roles-permisos.md)
    salud: () => pedir<{ ok: true }>('GET', '/salud', { mock: async () => ({ ok: true as const }) }),
    login: (email: string, password: string) =>
      pedir<RespuestaLogin>('POST', '/auth/login', { body: { email, password }, mock: async () => (await mocks()).login }),
    registro: (datos: Registro) =>
      pedir<RespuestaLogin>('POST', '/auth/registro', {
        body: datos,
        mock: async () => ({ token: 'mock-token', usuario: { id: 99, nombre: datos.nombre, rol: 'ciudadano' as Rol } }),
      }),
    pedirCodigo: (email: string, proposito: PropositoCodigo) =>
      pedir<{ ok: true; vence_en_min: number }>('POST', '/auth/codigo', {
        body: { email, proposito }, mock: async () => ({ ok: true as const, vence_en_min: 10 }),
      }),
    verificarCodigo: (email: string, proposito: PropositoCodigo, codigo: string) =>
      pedir<{ token_verificacion: string }>('POST', '/auth/codigo/verificar', {
        body: { email, proposito, codigo }, mock: async () => ({ token_verificacion: 'mock-verificacion' }),
      }),
    restablecer: (token_verificacion: string, password: string) =>
      pedir<RespuestaLogin>('POST', '/auth/restablecer', {
        body: { token_verificacion, password }, mock: async () => (await mocks()).login,
      }),
    yo: () => pedir<Perfil>('GET', '/yo', { mock: async () => (await mocks()).yo }),
    actualizarYo: (cambios: CambioPerfil) =>
      pedir<Perfil>('PATCH', '/yo', { body: cambios, mock: async () => ({ ...(await mocks()).yo, ...cambios }) }),
    miHogar: () => pedir<MiHogar>('GET', '/yo/hogar', { mock: async () => (await mocks()).miHogar }),
    miSolicitudHogar: () => pedir<SolicitudHogar | null>('GET', '/yo/solicitud-hogar', { mock: async () => null }),
    pedirVinculoHogar: (d: NuevaSolicitudHogar) =>
      pedir<SolicitudHogar>('POST', '/yo/solicitud-hogar', {
        body: d,
        mock: async () => ({
          id_solicitud: 1, id_usuario: 99, email: 'demo@territorio.demo', nombre: 'Demo', direccion: d.direccion,
          barrio: d.barrio ?? null, codigo_predial: d.codigo_predial ?? null, estado: 'pendiente' as const,
          id_hogar: null, nota: null, creado_en: new Date().toISOString(), resuelto_en: null,
        }),
      }),
    solicitudesHogar: (estado?: SolicitudHogar['estado']) =>
      pedir<SolicitudHogar[]>('GET', '/solicitudes-hogar', { query: { estado }, mock: async () => [] }),
    candidatosHogar: (idSolicitud: number) =>
      pedir<CandidatoHogar[]>('GET', `/solicitudes-hogar/${idSolicitud}/candidatos`, { mock: async () => [] }),
    resolverSolicitudHogar: (idSolicitud: number, d: { accion: 'aprobar' | 'rechazar'; id_hogar?: string; nota?: string }) =>
      pedir<SolicitudHogar>('PATCH', `/solicitudes-hogar/${idSolicitud}`, { body: d, mock: async () => { throw new Error('mock'); } }),
    usuarios: (filtros?: { rol?: Rol; pagina?: number; por_pagina?: number }) =>
      pedir<Pagina<UsuarioAdmin>>('GET', '/usuarios', { query: filtros, mock: async () => (await mocks()).usuarios }),
    crearUsuario: (datos: { email: string; password: string; nombre: string; rol: 'funcionario' | 'admin' }) =>
      pedir<UsuarioAdmin>('POST', '/usuarios', { body: datos, mock: async () => (await mocks()).usuarios.datos[1] }),
    actualizarUsuario: (id: number, cambios: { rol?: Rol; activo?: boolean; id_hogar?: string | null }) =>
      pedir<UsuarioAdmin>('PATCH', `/usuarios/${id}`, { body: cambios, mock: async () => (await mocks()).usuarios.datos[1] }),

    // ---- Gianca · inmuebles, planes, público
    inmuebles: (f?: FiltrosInmuebles) =>
      pedir<Pagina<InmuebleResumen>>('GET', '/inmuebles', { query: f as Query, mock: async () => (await mocks()).inmuebles }),
    inmueble: (id: string) =>
      pedir<InmuebleDetalle>('GET', `/inmuebles/${encodeURIComponent(id)}`, { mock: async () => (await mocks()).inmuebleDetalle }),
    plan: (idZona: string) =>
      pedir<PlanZona>('GET', `/planes/${encodeURIComponent(idZona)}`, { mock: async () => (await mocks()).planZI04 }),
    guardarPlan: (idZona: string, acciones: AccionPlan[]) =>
      pedir<PlanZona>('PUT', `/planes/${encodeURIComponent(idZona)}`, {
        body: acciones, mock: async () => ({ ...(await mocks()).planZI04, acciones }),
      }),
    sugerirPlan: (idZona: string) =>
      pedir<SugerenciaPlan>('POST', `/planes/${encodeURIComponent(idZona)}/sugerencia`, {
        mock: async () => ({
          id_zona: idZona, origen: 'reglas' as const, modelo: 'mock', justificacion: 'Borrador de ejemplo.',
          acciones: (await mocks()).planZI04.acciones, aviso: 'Borrador sugerido. Revísalo antes de guardar.',
        }),
      }),
    publicoResumen: () => pedir<PublicoResumen>('GET', '/publico/resumen', { mock: async () => (await mocks()).publicoResumen }),
    publicoBarrios: () => pedir<PublicoBarrios>('GET', '/publico/barrios', { mock: async () => (await mocks()).publicoBarrios }),
    publicoImpacto: () => pedir<ImpactoPlan>('GET', '/publico/impacto', { mock: async () => (await mocks()).publicoImpacto }),
    publicoAlertas: () => pedir<Alerta[]>('GET', '/publico/alertas', { mock: async () => (await mocks()).alertas }),

    // ---- Gianca · dispositivos, notificaciones, alertas
    registrarDispositivo: (d: RegistroDispositivo) =>
      pedir<{ ok: true }>('POST', '/dispositivos', {
        body: d, mock: async () => { console.log('[mock] registrarDispositivo', d); return { ok: true as const }; },
      }),
    borrarDispositivo: (token: string) =>
      pedir<void>('DELETE', `/dispositivos/${encodeURIComponent(token)}`, { mock: async () => undefined }),
    notificarZona: (d: { id_zona: string; titulo: string; mensaje: string }) =>
      pedir<Notificacion>('POST', '/notificaciones/zona', { body: d, mock: async () => (await mocks()).notificaciones[0] }),
    notificarHogar: (d: { id_hogar: string; titulo: string; mensaje: string }) =>
      pedir<Notificacion>('POST', '/notificaciones/hogar', { body: d, mock: async () => (await mocks()).notificaciones[0] }),
    notificaciones: (f?: FiltrosNotificaciones) =>
      pedir<Notificacion[]>('GET', '/notificaciones', { query: f as Query, mock: async () => (await mocks()).notificaciones }),
    simularLluvia: (id_zona: string, lluvia_mm: number) =>
      pedir<{ alertadas: string[]; propuestas?: string[] }>('POST', '/alertas/simular', {
        body: { id_zona, lluvia_mm }, mock: async () => ({ alertadas: [], propuestas: [id_zona] }),
      }),
    // El sistema propone alertas por lluvia; solo salen cuando una persona las aprueba.
    alertasPropuestas: (estado: AlertaPropuesta['estado'] | 'todas' = 'pendiente') =>
      pedir<AlertaPropuesta[]>('GET', '/alertas/propuestas', { query: { estado }, mock: async () => [] }),
    enviarAlertaPropuesta: (id: number, cambios: { titulo?: string; mensaje?: string } = {}) =>
      pedir<AlertaPropuesta>('POST', `/alertas/propuestas/${id}/enviar`, {
        body: cambios, mock: async () => { throw new Error('Sin propuestas en modo mock'); },
      }),
    descartarAlertaPropuesta: (id: number) =>
      pedir<AlertaPropuesta>('POST', `/alertas/propuestas/${id}/descartar`, {
        mock: async () => { throw new Error('Sin propuestas en modo mock'); },
      }),

    // ---- Sergio · reportes ciudadanos (crear: app con sesión; revisar: funcionario/admin)
    crearReporte: (datos: NuevoReporteCiudadano) =>
      pedir<ReporteCiudadano>('POST', '/reportes', { body: datos, mock: async () => ({ ...reporteMock(), ...datos }) as ReporteCiudadano }),
    reportes: (f?: { estado?: EstadoReporte; tipo_evento?: TipoAmenaza }) =>
      pedir<ListaReportes>('GET', '/reportes', {
        query: f as Query,
        mock: async () => ({ reportes: [reporteMock()], resumen: { total: 1, pendientes: 1, en_revision: 0, verificados: 0, criticos_altos: 1 } }),
      }),
    cambiarEstadoReporte: (id: number, estado: EstadoReporte) =>
      pedir<ReporteCiudadano>('PATCH', `/reportes/${id}/estado`, { body: { estado }, mock: async () => ({ ...reporteMock(), id_reporte: id, estado }) }),
    reanalizarReporte: (id: number) =>
      pedir<ReporteCiudadano>('POST', `/reportes/${id}/analizar`, { mock: async () => ({ ...reporteMock(), id_reporte: id }) }),
    informeQvacReportes: () =>
      pedir<InformeQvac>('POST', '/reportes/analizar-resumen', {
        mock: async () => ({ resumen: 'Informe de ejemplo.', modelo: 'mock', total_analizados: 1 }),
      }),

    // ---- Sergio · zonas y mapa (GeoJSON EPSG:4326)
    zonas: () => pedir<Zona[]>('GET', '/zonas', { mock: async () => (await mocks()).zonas }),
    zona: (id: string) =>
      pedir<Zona>('GET', `/zonas/${encodeURIComponent(id)}`, {
        mock: async () => (await mocks()).zonas.find((z) => z.id_zona === id) ?? (await mocks()).zonas[0],
      }),
    mapaZonas: () => pedir<FeatureCollection>('GET', '/mapa/zonas', { mock: async () => (await mocks()).mapaZonas }),
    mapaInmuebles: (f?: FiltrosMapaInmuebles) =>
      pedir<FeatureCollection>('GET', '/mapa/inmuebles', { query: f as Query, mock: async () => (await mocks()).mapaInmuebles }),
    mapaEstaciones: () => pedir<FeatureCollection>('GET', '/mapa/estaciones', { mock: async () => (await mocks()).mapaEstaciones }),
    mapaPublico: () => pedir<FeatureCollection>('GET', '/mapa/publico', { mock: async () => (await mocks()).mapaPublico }),
    // Hexágonos H3. res=8 es público; res=9 pide inmuebles:leer (funcionario o admin).
    mapaHexagonos: (res: 8 | 9 = 8) =>
      pedir<HexagonosFeatureCollection>('GET', '/mapa/hexagonos', {
        query: { res },
        mock: async () => (await mocks()).mapaHexagonos,
      }),
    // Anillo h3_grid_disk(celda, k), k entre 1 y 3. La celda consultada trae es_centro = true.
    mapaHexagonoVecinos: (celda: string, k = 1) =>
      pedir<HexagonosFeatureCollection>('GET', `/mapa/hexagonos/${encodeURIComponent(celda)}/vecinos`, {
        query: { k },
        mock: async () => {
          const fc = (await mocks()).mapaHexagonos;
          return { ...fc, otros: null, features: fc.features.map((f) => ({ ...f, properties: { ...f.properties, es_centro: f.properties.celda === celda } })) };
        },
      }),
  };
}

export type Cliente = ReturnType<typeof crearCliente>;
