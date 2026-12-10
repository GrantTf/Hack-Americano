// Mocks con la misma forma que la API real (docs/sdd/contracts/api.md).
// Datos sintéticos del reto; puntajes inventados (marcados "MOCK"). Sin teléfonos.
import type {
  Alerta, InmuebleDetalle, InmuebleResumen, MiHogar, Notificacion, Pagina, Perfil, PlanZona,
  ImpactoPlan, PublicoBarrios, PublicoResumen, RespuestaLogin, UsuarioAdmin, Zona,
} from '../src/tipos.js';
import inmueblesJson from './inmuebles.json' with { type: 'json' };
import inmuebleDetalleJson from './inmueble-detalle.json' with { type: 'json' };
import zonasJson from './zonas.json' with { type: 'json' };
import planZI04Json from './plan-ZI-04.json' with { type: 'json' };
import publicoResumenJson from './publico-resumen.json' with { type: 'json' };
import publicoImpactoJson from './publico-impacto.json' with { type: 'json' };
import publicoBarriosJson from './publico-barrios.json' with { type: 'json' };
import alertasJson from './alertas.json' with { type: 'json' };
import loginJson from './login.json' with { type: 'json' };
import yoJson from './yo.json' with { type: 'json' };
import miHogarJson from './mi-hogar.json' with { type: 'json' };
import usuariosJson from './usuarios.json' with { type: 'json' };
import notificacionesJson from './notificaciones.json' with { type: 'json' };

export { mapaZonas, mapaInmuebles, mapaEstaciones, mapaPublico, mapaHexagonos } from './geojson.js';

export const inmuebles = inmueblesJson as Pagina<InmuebleResumen>;
export const inmuebleDetalle = inmuebleDetalleJson as InmuebleDetalle;
export const zonas = zonasJson as Zona[];
export const planZI04 = planZI04Json as PlanZona;
export const publicoResumen = publicoResumenJson as PublicoResumen;
export const publicoImpacto = publicoImpactoJson as ImpactoPlan;
export const publicoBarrios = publicoBarriosJson as PublicoBarrios;
export const alertas = alertasJson as Alerta[];
export const login = loginJson as RespuestaLogin;
export const yo = yoJson as Perfil;
export const miHogar = miHogarJson as MiHogar;
export const usuarios = usuariosJson as Pagina<UsuarioAdmin>;
export const notificaciones = notificacionesJson as Notificacion[];
