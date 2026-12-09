# Plan de trabajo · 2 días, 4 personas

Los bloques siguen la agenda oficial del reto. Las horas exactas dependen del horario del evento.
Cada fila se puede hacer sin esperar a las demás: lo que falta se toma de `packages/shared/mocks/`.

## Hora 0 (45 minutos)

- **Gianca:** deja el monorepo listo en `main` (ver su spec, sección Hora 0) y crea las 4 ramas.
- **Sergio:** crea el proyecto en Firebase y comparte `google-services.json` y la cuenta de servicio; instala QGIS y EAS CLI.
- **Sebas:** descomprime el zip en una copia local y abre el notebook de análisis exploratorio (no necesita el repo para empezar).
- **Isa:** instala dependencias y revisa los mocks apenas Gianca los suba.
- **Todos:** leen la constitución y los 3 contratos y los aprueban. Desde aquí los contratos solo cambian por `docs/sdd/cambios/`.

## Día 1, mañana · Arranque

| Persona | Entrega al final del bloque |
| --- | --- |
| Gianca | Prisma conectado a Neon, login JWT con 2 roles, `GET /inmuebles` leyendo de mocks o de Neon |
| Sergio | Capas revisadas en QGIS; `GET /mapa/zonas` sirviendo el GeoJSON del zip; app Expo abriendo en Android y iOS; development build de Android lanzado en EAS |
| Isa | Next.js con MapLibre pintando zonas e inmuebles desde los mocks |
| Sebas | Análisis exploratorio con 5 hallazgos; datos limpios y reporte de limpieza; carga a Neon |

**Merge 1** antes del almuerzo. Desde aquí Neon tiene los datos reales.

## Día 1, tarde · Mentoría 1 (validación del modelo)

| Persona | Entrega |
| --- | --- |
| Gianca | `/inmuebles` con filtros y detalle, `/publico/*`, deploy en Vercel |
| Sergio | `/mapa/*` leyendo de Neon con PostGIS; app con pantalla de mapa y registro del token FCM |
| Isa | Panel funcionario: mapa por nivel + lista priorizada + detalle con explicación |
| Sebas | Modelo v1 en `puntajes_riesgo` y `resultados_modelo.csv`; 3 casos explicados para la mentoría |

**Merge 2** al final del día 1. La demo base (mapa + lista + puntaje) debe funcionar en el deploy.

## Día 2, mañana · Mentoría 2 (plan y viabilidad)

| Persona | Entrega |
| --- | --- |
| Gianca | `/planes/:id_zona`, notificaciones FCM, alerta por lluvia con Vercel Cron, Swagger completo |
| Sergio | Pantalla de alertas en la app, push recibido en Android; `docs/integracion.md` (máx. 3 pág.) |
| Isa | Plan por zona, vista pública, ficha imprimible, botón "simular lluvia" |
| Sebas | Ajuste del modelo tras la mentoría; plan por zona con metas y costeo en `planes_zona`; `docs/plan-prevencion.md` |

**Merge 3** antes del mediodía.

## Día 2, mediodía · Código congelado

- Solo arreglos de errores. Gianca hace el merge final y el deploy.
- Entrega: repositorio, `resultados_modelo.csv`, plan de prevención, documento de integración.

## Día 2, tarde · Pitch (5 min + 5 de preguntas)

1. El problema en una frase y una cifra del análisis exploratorio (30 s).
2. Demo: mapa → lista priorizada → por qué este inmueble tiene su puntaje → plan de su zona (2 min).
3. Alerta: "simular lluvia" en una zona y el push llega al celular (45 s).
4. Privacidad y vista pública (30 s).
5. Cómo crece: GeoJSON, API documentada, catastro, SISBÉN y POT (45 s).
6. Cierre (30 s).

> Supuesto: Gianca presenta y cada uno responde preguntas de su parte.

## Quién consume qué (y con qué mock mientras tanto)

| Consumidor | Necesita | De | Mientras tanto |
| --- | --- | --- | --- |
| Isa | `/inmuebles`, `/publico/*`, `/planes/*` | Gianca | `mocks/inmuebles.json`, `mocks/publico-resumen.json`, `mocks/plan-ZI-04.json` |
| Isa | `/mapa/*` | Sergio | `mocks/mapa-zonas.geojson`, `mocks/mapa-inmuebles.geojson` |
| Sergio (app) | `/mapa/*`, `/publico/alertas`, `POST /dispositivos` | Sergio, Gianca | mismos mocks; `POST` falso que solo hace `console.log` |
| Sergio (API) | datos en Neon | Sebas | GeoJSON del zip en `data/raw/` |
| Gianca | `puntajes_riesgo`, `planes_zona` | Sebas | filas de ejemplo que inserta el seed de Gianca |
