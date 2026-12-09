import type { Nivel, TipoAmenaza } from '@territorio/shared';

const BASE: Record<TipoAmenaza, string[]> = {
  inundacion: [
    'Ten lista una maleta de emergencia con documentos en bolsa plástica, agua, linterna y medicamentos.',
    'Si llueve fuerte, aléjate del cauce y no cruces calles inundadas.',
    'Sube a un lugar alto los objetos de valor y desconecta la energía si el agua entra a la casa.',
  ],
  deslizamiento: [
    'Revisa si aparecen grietas en paredes o pisos, puertas que se traban o árboles inclinados.',
    'No hagas cortes en el talud ni vacíes aguas en la ladera.',
    'Si escuchas ruidos o ves movimiento del terreno, sal de la vivienda y avisa a la línea 123.',
  ],
  incendio_forestal: [
    'Mantén limpio de hojas secas y basura el terreno alrededor de la vivienda.',
    'No hagas quemas ni dejes fogatas encendidas.',
    'Si ves humo en la vegetación cercana, aléjate en sentido contrario al viento y llama al 123.',
  ],
};

const POR_NIVEL: Record<Nivel, string[]> = {
  bajo: ['Tu riesgo es bajo. Mantente atento a las alertas de tu zona.'],
  medio: ['Tu riesgo es medio. Activa las notificaciones y conoce la ruta de evacuación de tu barrio.'],
  alto: [
    'Tu riesgo es alto. Acuerda con tu familia un punto de encuentro y la ruta de evacuación.',
    'Puedes pedir una visita técnica a la oficina de gestión del riesgo de la alcaldía.',
  ],
  critico: [
    'Tu riesgo es crítico. Ante una alerta de tu zona, evacúa sin esperar.',
    'La alcaldía puede contactarte para una visita técnica o un plan de reubicación.',
  ],
};

/** Recomendaciones para el ciudadano según tipo de amenaza y nivel (GET /yo/hogar). */
export function queHacer(tipo: TipoAmenaza, nivel: Nivel): string[] {
  return [...POR_NIVEL[nivel], ...BASE[tipo], 'Línea de emergencias: 123.'];
}
