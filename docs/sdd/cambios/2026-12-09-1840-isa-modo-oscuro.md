# Cambio · Tokens opcionales de modo oscuro (`packages/shared/src/tema.ts`)

- **Dueño:** Isa (`isa/web`) · **Afecta a:** Gianca (`packages/shared/src/tema.ts`), Isa (`apps/web`)
- **Fecha:** 2026-12-09
- **Estado:** propuesto (implementado en `apps/web` con variables CSS locales en `html[data-theme="dark"]` mientras se incorporan a `tema.ts`)

## Por qué

Se solicitó habilitar un interruptor opcional de **modo oscuro** en `apps/web` manteniendo el tema claro institucional UNGRD 2024 como valor por defecto (sin activar `prefers-color-scheme` automáticamente) y forzando siempre fondo blanco en `@media print` (ficha imprimible).

## Propuesta para `packages/shared/src/tema.ts`

Agregar una sección opcional `oscuro` dentro de `tema` con contraste verificado WCAG AA:

```ts
oscuro: {
  fondo: '#0B1222',
  superficie: '#121E38',
  borde: '#2A3B63',
  textoPrincipal: '#EAF0FF',
  textoSecundario: '#CBD5E1',
  azulSuperficie: '#1C2D59',
}
```

## Notas de accesibilidad y compatibilidad

- Los botones amarillos (`#FFCD00`) y el badge de riesgo `medio` (`#E8A202`) conservan texto azul institucional `#213362` (contraste 8.2:1 y 5.6:1).
- Los colores semánticos `tema.riesgo.*` no cambian.
- La ficha imprimible (`/panel/inmuebles/[id]/ficha`) fuerza siempre fondo blanco y tinta oscura en `@media print`.
