---
name: identidad-visual-territorio-previene
description: Aplica la identidad visual UNGRD 2024 (colores, Nunito Sans, reglas de logo) a la web Next.js y la app Expo del monorepo Territorio Previene. Úsala al crear o estilizar cualquier pantalla o componente.
---

# Identidad visual · Territorio Previene

Basada en el Manual de Identidad Visual UNGRD 2024 (Unidad Nacional para la Gestión del Riesgo de Desastres, 45 páginas). Aplica a todo lo visual del monorepo: `apps/web` (Next.js), `apps/mobile` (Expo), la ficha imprimible, las slides del pitch y las piezas para redes.

El manual es para piezas de la entidad. Este proyecto toma su paleta, su tipografía y su composición, pero **no** su logo (ver sección 5) y corrige dos usos del manual que no cumplen contraste en pantalla (sección 3).

## 1. Dónde viven los tokens (monorepo)

- **Fuente única:** `packages/shared/src/tema.ts`. Dueño: Gianca. Nadie copia valores de color o tipografía a mano en otra carpeta.
- **Web (Isa):** Tailwind expone `tema` como clases (`bg-marca-azul`, `text-marca-gris`, `bg-riesgo-critico`, etc.). Los únicos hex permitidos fuera de `tema` son `#fff`/`#000` dentro de `@media print`.
- **App (Sergio):** `apps/mobile/src/tema.ts` re-exporta `tema` de `@territorio/shared` y define los nombres de fuente de `@expo-google-fonts/nunito-sans`. Lo que queda de la plantilla de Expo (`constants/theme.ts`, `themed-text`, `themed-view`, colores negros/grises del modo oscuro) se reemplaza por `tema`.
- Si falta un token, se pide en `docs/sdd/cambios/`; no se inventa en la app.

```ts
export const tema = {
  marca: {
    azul: '#213362',      // azul institucional (CMYK 100 90 30 25)
    amarillo: '#FFCD00',  // amarillo institucional (CMYK 0 17 100 0)
    gris: '#575756',      // gris oscuro (negro 80 %)
    grisClaro: '#DADADA', // gris claro (negro 20 %)
    blanco: '#FFFFFF',
  },
  // Colores de nivel de riesgo: semánticos, NO son colores de marca.
  riesgo: { bajo: '#2E8B57', medio: '#E8A202', alto: '#E4572E', critico: '#B0122B' },
  fuente: {
    familia: 'Nunito Sans',
    pesos: { light: 300, regular: 400, semibold: 600, bold: 700, extrabold: 800, black: 900 },
  },
  radio: { sm: 6, md: 10, lg: 16 },
} as const;
```

> El manual da para el azul "RGB 34, 45, 93", que no coincide con su propio HEX `#213362`. Manda el HEX.

## 2. Color

- **Azul `#213362`** domina: barra superior, títulos, botones primarios, cifras grandes, bordes de foco.
- **Amarillo `#FFCD00`** es acento: franja al pie, subrayado del elemento activo, botón destacado, íconos sobre azul, fondo de slides de sección.
- **Fondos:** blanco. `#DADADA` solo en bordes, separadores o fondos muy suaves. Nada de gradientes de color; la única transición permitida es el desvanecido de foto a blanco (sección 6).
- **Sin modo oscuro.** La app fuerza tema claro (`"userInterfaceStyle": "light"` en `app.json`) y la web no usa `prefers-color-scheme`.
- **Riesgo vs. marca:** mapas, leyendas, badges y gráficas de riesgo usan solo `riesgo.*`. El amarillo de marca nunca rellena datos (se confundiría con `medio`). Todo color de riesgo va con su palabra (Bajo, Medio, Alto, Crítico).
- **Escala de grises:** el manual la permite. Úsala solo en la ficha impresa en blanco y negro; ahí el nivel se lee por la palabra, no por el color.

## 3. Contraste (obligatorio, WCAG AA)

Medido con los tokens actuales:

| Texto sobre fondo | Contraste | Uso |
| --- | --- | --- |
| azul / blanco | 12.3:1 | ✅ cualquier texto |
| blanco / azul | 12.3:1 | ✅ barra, botón primario |
| azul / amarillo | 8.2:1 | ✅ botón destacado, slide de sección |
| gris / blanco | 7.2:1 | ✅ cuerpo |
| gris / grisClaro | 5.2:1 | ✅ texto secundario sobre fondo gris |
| blanco / riesgo.critico | 7.1:1 | ✅ badge |
| azul / riesgo.medio | 5.6:1 | ✅ badge medio (nunca blanco: 2.2:1) |
| blanco / riesgo.bajo | 4.3:1 | ⚠️ solo ≥ 14 px Bold |
| blanco / riesgo.alto | 3.7:1 | ⚠️ solo ≥ 14 px Bold |
| **amarillo / blanco** | **1.5:1** | ❌ prohibido |
| **blanco / amarillo** | **1.5:1** | ❌ prohibido |

- El manual pone títulos amarillos sobre blanco en posts y texto blanco sobre amarillo en la slide de título. **Aquí no:** en pantalla y proyectados son ilegibles. Se reemplazan por azul sobre amarillo o amarillo sobre azul/foto oscura.
- Para cumplir AA en texto pequeño, los badges de `alto` y `bajo` pueden pasar a `#C2410C` (5.2:1) y `#237A4B` (5.3:1). Es un cambio de `tema.ts` que decide Gianca; mientras tanto, respeta la regla de ≥ 14 px Bold.
- Foco visible en todo control: `outline: 3px solid` azul sobre fondo claro, amarillo sobre fondo azul, con `outline-offset: 2px`. Nunca `outline: none` sin reemplazo.

## 4. Tipografía

- **Nunito Sans** en toda interfaz, slide y pieza. El manual incluye siete pesos (Extra Light 200 a Black 900); el proyecto usa 300 a 900.
  - Web: `next/font/google` con `Nunito_Sans`, `display: 'swap'`, en `apps/web/app/layout.tsx`.
  - Expo: `@expo-google-fonts/nunito-sans` cargada con `useFonts` antes de ocultar el splash. En React Native el peso va en el nombre de la fuente (`NunitoSans_700Bold`), no en `fontWeight`.
- **Jerarquía:**

| Rol | Peso | Web | App | Color |
| --- | --- | --- | --- | --- |
| Título de pantalla | Black 900 | 32-40 px | 26-28 pt | azul |
| Subtítulo | Bold 700 | 20-24 px | 18-20 pt | azul |
| Cuerpo | Regular 400 | 16 px (mín.) | 15-16 pt | gris |
| Etiqueta de formulario | Bold 700 | 14 px | 14 pt | azul |
| Cifra destacada | ExtraBold 800 | 40-56 px | 32-40 pt | azul |
| Nota / pie | Regular 400 | 14 px | 13 pt | gris |

- Cifra destacada como en las piezas digitales del manual: número grande ("59 %", "87/100") y una línea de explicación debajo en Regular gris.
- **Verdana** solo en documentos de oficina editables (doc de integración en Word, comunicados), 11 pt, Regular y Bold. Nunca en interfaz ni en slides; en slides, si falta Nunito Sans, se instala, no se reemplaza.

## 5. Logo, nombre y símbolos

- El producto se llama **Territorio Previene**: barra, ícono de la app, título de la web, portada del pitch.
- **No usar el logosímbolo de la UNGRD ni el bloque "Gobierno de Colombia" por defecto.** Es un prototipo de hackatón; usarlos haría pensar que la entidad lo respalda. Solo con autorización escrita de los organizadores. Tampoco el logo del SNGRD.
- Si se autoriza:
  - Archivo original en `packages/shared/assets/marca/`, nunca redibujado, recoloreado, deformado, reordenado ni con textos agregados.
  - Tamaño mínimo: horizontal 150 px (1,5 cm), vertical 250 px (2,5 cm).
  - Área de reserva: alrededor del logo, libre, la altura de la letra N del logosímbolo.
  - Sobre azul o foto, versión en negativo; a una tinta, versión monocromática.
  - En co-branding, cada logo en su espacio, separados por una línea o espacio, alineados y del mismo peso visual, sin fusionarlos.
- **Línea tricolor:** el manual pone bajo el logo una línea corta con los colores de la bandera (amarillo 50 %, azul 25 %, rojo 25 %: `#FFC800`, `#003189`, `#D80E25`). No la uses: sin el logo oficial sugiere respaldo del gobierno.
- Ley 2345 de 2023 ("Chao Marcas"): nada de logos de campaña, eslóganes de gobierno de turno ni nombres de funcionarios.

## 6. Composición (tomada de las piezas del manual)

- **Franja amarilla al pie** (4-8 px en web y app, 1/40 de la altura en slides) en todas las pantallas, slides y la ficha imprimible. Es el elemento más reconocible del manual.
- Mucho blanco, bloques limpios, alineación a la izquierda en web; centrado en tarjetas de la app y en piezas verticales.
- **Foto + texto:** foto de territorio que se desvanece a blanco (o media pantalla foto, media texto), título azul Black encima del blanco. Sin rostros identificables ni casas reales del reto.
- Bordes `radio.md`, sombras sutiles (`shadow-sm`), íconos de línea en azul o blanco sobre azul.
- Formatos para redes (si se hacen piezas del pitch): 1400 × 1400 px y 1080 × 1920 px.

## 7. Componentes

- **Barra superior:** fondo azul, "Territorio Previene" en blanco Bold, elemento activo subrayado en amarillo (3 px).
- **Botón primario:** fondo azul, texto blanco SemiBold, alto mínimo 44 px. Hover: azul 90 %.
- **Botón destacado** (una acción por pantalla, ej. "Simular lluvia"): fondo amarillo, texto azul Bold.
- **Botón secundario:** borde azul 2 px, texto azul, fondo blanco.
- **Campo de formulario:** etiqueta azul Bold arriba (nunca solo placeholder), borde `grisClaro`, foco azul 3 px, texto gris 16 px (evita el zoom de iOS).
- **Error:** borde y texto `riesgo.critico`, con ícono y frase que diga cómo arreglarlo ("Revisa el correo y la contraseña"). Nunca solo color.
- **Badge de nivel:** fondo `riesgo.<nivel>`, palabra del nivel en Bold; texto blanco, salvo `medio` con texto azul.
- **Tarjeta de cifra:** número ExtraBold azul, etiqueta Regular gris debajo.
- **Estados:** carga con esqueleto gris claro (no spinners solos), vacío con frase y acción, error con reintento.
- **Mapa:** base clara (Positron u OpenFreeMap claro); zonas y hexágonos con relleno `riesgo.*` al 35 % y borde al 100 %; cauces en azul marca; leyenda siempre visible con color + palabra.
- **Ficha imprimible:** blanco, título azul, badge grande, franja amarilla al pie, sin datos de otros hogares.

## 8. Pantalla de login (web y app)

- **Web (≥ 768 px):** dos columnas.
  - Izquierda (40 %): fondo azul, "Territorio Previene" en blanco Black 40 px, una línea en blanco Regular ("Conoce el riesgo de tu territorio y qué hacer"), y una cifra del reto en amarillo ExtraBold con su explicación en blanco (ej. "910 inmuebles analizados"). Franja amarilla al pie.
  - Derecha (60 %): fondo blanco, tarjeta centrada máx. 420 px: título "Iniciar sesión" azul Black, campos correo y contraseña (con botón mostrar/ocultar), botón primario a lo ancho, enlace "Crear cuenta de ciudadano" en azul subrayado, y enlace "Seguir sin cuenta" a la vista pública.
- **Web móvil y app:** una columna. Encabezado azul con el nombre en blanco y franja amarilla debajo, tarjeta blanca con el mismo formulario.
- Errores: "Correo o contraseña incorrectos" (no decir cuál falla). Si la API responde 429: "Demasiados intentos. Espera un minuto y vuelve a intentar."
- Registro: el consentimiento de la Ley 1581 es una casilla sin marcar por defecto, con el texto completo visible (no en un modal).

## 9. Slides del pitch (16:9)

- **Portada:** fondo blanco, "Territorio Previene" centrado en azul Black, línea del reto en gris, franja amarilla al pie.
- **Sección:** banda amarilla a lo ancho con el título en **azul** Black (el manual usa blanco; aquí no, por contraste).
- **Contenido:** título azul arriba a la izquierda, una idea por slide, cifra destacada grande, franja amarilla al pie.
- **Cierre:** nombre del producto, URL de la demo y equipo. Sin redes ni logos oficiales.

## 10. Checklist antes de dar por terminada una pantalla

- [ ] Todos los colores vienen de `tema` (nada de hex sueltos, salvo `@media print`).
- [ ] Nunito Sans cargada; ningún texto en la fuente del sistema.
- [ ] Ningún texto amarillo sobre blanco ni blanco sobre amarillo.
- [ ] Niveles de riesgo con color **y** palabra; badges `alto`/`bajo` ≥ 14 px Bold.
- [ ] Foco visible en todos los controles; botones de al menos 44 px de alto.
- [ ] Sin logo de la UNGRD, del SNGRD ni línea tricolor; el nombre visible es "Territorio Previene".
- [ ] Franja amarilla al pie.
- [ ] Sin modo oscuro.
- [ ] Se lee bien proyectada (cuerpo ≥ 16 px en web).
