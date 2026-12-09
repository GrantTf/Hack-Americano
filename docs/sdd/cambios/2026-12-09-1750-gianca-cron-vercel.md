# Cambio · Cron de lluvia en Vercel

- **Dueño:** Gianca · **Afecta a:** Gianca (`alertas/`), contrato `api.md`
- **Estado:** propuesto en la hora 0, pendiente de aplicar en `api.md`

## Qué encontramos

1. **Plan Hobby de Vercel:** los cron solo pueden correr **una vez al día**; una expresión horaria (`0 * * * *`)
   hace fallar el deploy. Cada hora requiere plan Pro. Fuente: https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing
2. **Método y cabecera:** Vercel Cron llama la ruta con **GET** y manda `Authorization: Bearer <CRON_SECRET>`,
   no `POST` con `x-cron-secret` como dice `api.md`.
3. **Ubicación:** con la API desplegada como proyecto de Vercel con raíz `apps/api`, el `vercel.json` va en
   `apps/api/vercel.json` (no en la raíz del repo). Sigue siendo archivo caliente de Gianca.

## Propuesta

- `apps/api/vercel.json` queda con `0 12 * * *` (diario) para que el deploy en Hobby no falle.
  Si el equipo pasa a Pro, cambiar a `0 * * * *`.
- `alertas/` acepta `GET /alertas/revisar-lluvia` con `Authorization: Bearer <CRON_SECRET>` (para Vercel)
  y mantiene `POST` con `x-cron-secret` (para pruebas manuales).
- La demo del pitch no depende del cron: usa `POST /alertas/simular`.
