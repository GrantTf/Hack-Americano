---
name: identidad-visual-territorio-previene
description: Aplica la identidad visual basada en el Manual UNGRD 2024 (paleta, Nunito Sans, contraste WCAG AA, mapas H3, modo claro/oscuro opcional, impresión y reglas de marca) a apps/web (Next.js), apps/mobile (Expo) y piezas del pitch de Territorio Previene. Úsala al crear o estilizar cualquier pantalla, componente, mapa o slide.
---

# Identidad visual · Territorio Previene

Basada en el **Manual de Identidad Visual UNGRD 2024** (Unidad Nacional para la Gestión del Riesgo de Desastres, 45 páginas, Ley 2345 de 2023 «Chao Marcas»). Aplica a todo lo visual del monorepo: `apps/web` (Next.js), `apps/mobile` (Expo), la ficha familiar imprimible, las presentaciones 16:9 del pitch y las piezas digitales.

El manual regula piezas oficiales de la UNGRD y del SNGRD. Este proyecto adopta su sistema cromático, su tipografía y su lenguaje compositivo, pero **no** usa los logosímbolos oficiales sin autorización escrita (sección 6) y corrige dos combinaciones de color del manual que no cumplen contraste WCAG AA en pantalla (sección 3).

---

## 1. Fuente única de tokens (monorepo)

- **Fuente única:** `packages/shared/src/tema.ts` (dueño: Gianca). Nadie copia valores hex o tipografías a mano en componentes.
- **Web (Isa):** `apps/web/app/layout.tsx` inyecta los tokens de `tema` como variables CSS (`--tp-*`) y `apps/web/app/globals.css` los expone en Tailwind v4 (`@theme inline`) como `bg-marca-azul`, `text-marca-gris`, `bg-riesgo-critico`, etc.
- **App (Sergio):** `apps/mobile/src/tema.ts` re-exporta `tema` de `@territorio/shared` y mapea los pesos de `@expo-google-fonts/nunito-sans`. No se dejan colores de la plantilla por defecto de Expo.
- **Cambios de tokens:** si falta un token (como la paleta oscura opcional), se solicita creando un archivo en `docs/sdd/cambios/`; nunca se inventan hex sueltos dentro de componentes.

```ts
export const tema = {
  marca: {
    azul: '#213362',      // Azul institucional · CMYK 100 90 30 25 (pág. 12 y 43)
    amarillo: '#FFCD00',  // Amarillo institucional · CMYK 0 17 100 0 (pág. 12 y 43)
    gris: '#575756',      // Gris oscuro (Negro 80 %) · RGB 87 87 86 · CMYK 0 0 0 80
    grisClaro: '#DADADA', // Gris claro (Negro 20 %) · RGB 218 218 218 · CMYK 0 0 0 20
    blanco: '#FFFFFF',
  },
  // Colores semánticos de riesgo (NO son colores de marca)
  riesgo: {
    bajo: '#2E8B57',
    medio: '#E8A202',
    alto: '#E4572E',
    critico: '#B0122B',
  },
  fuente: {
    familia: 'Nunito Sans',
    pesos: { light: 300, regular: 400, semibold: 600, bold: 700, extrabold: 800, black: 900 },
  },
  radio: { sm: 6, md: 10, lg: 16 },
} as const;
```

> **Nota técnica del manual (pág. 12 y 43):** el manual imprime `RGB 34, 45, 93` junto a `#213362` (realmente `33, 51, 98`) y `RGB 255, 209, 0` junto a `#FFCD00` (realmente `255, 205, 0`). En pantallas **siempre manda el HEX**.

---

## 2. Sistema de color (claro por defecto + modo oscuro opcional en web)

### Tema claro (por defecto en web, obligatorio en app e impresión)
- **Azul `#213362`** es el dominante: barra superior, encabezados, títulos, botones primarios, cifras destacadas, cauces en el mapa y bordes de foco.
- **Amarillo `#FFCD00`** es el acento institucional: franja inferior (4–8 px), indicador del elemento activo en navegación, botón destacado único por pantalla (ej. «Simular lluvia»), íconos sobre fondo azul y bandas de separación en slides.
- **Fondos:** blanco `#FFFFFF`. `#DADADA` solo para bordes, divisores, esqueletos de carga y superficies sutiles.
- **Sin gradientes de color:** el manual solo emplea transiciones suaves de fotografía hacia blanco (pág. 21).
- **Riesgo vs. marca:** mapas, hexágonos H3, leyendas, badges y barras de riesgo usan exclusivamente `riesgo.*`. El amarillo de marca `#FFCD00` nunca rellena datos de riesgo para evitar confusión con el nivel `medio` (`#E8A202`). Todo color de riesgo va acompañado de su etiqueta textual (`Bajo`, `Medio`, `Alto`, `Crítico`).
- **Escala de grises (pág. 10–11):** reservada para impresión monocromática o en blanco y negro de la ficha familiar; allí el nivel siempre se identifica por su texto.

### Modo oscuro opcional en `apps/web` (activado únicamente por el usuario)
- El tema inicial es **siempre claro** (`light`); no se activa automáticamente por `prefers-color-scheme`.
- El usuario puede alternar manualmente desde la barra superior (`html[data-theme="dark"]`, persistido en `localStorage`, solicitado en `docs/sdd/cambios/2026-12-09-1840-isa-modo-oscuro.md`):
  - **Fondo de página:** `#0B1222` · **Tarjetas / superficies (`.bg-marca-blanco`):** `#121E38` · **Bordes:** `#2D406B`.
  - **Títulos y cifras:** `#EDF2FF` · **Cuerpo:** `#D4DEEC` · **Inputs:** fondo `#0F172A`, texto `#F1F5F9`, borde `#3A5082`.
  - **Regla crítica de blanco:** `--tp-marca-blanco` permanece en `#FFFFFF` incluso en modo oscuro para que `text-marca-blanco/90`, `text-marca-blanco/85`, `border-marca-blanco/50` y `hover:bg-marca-blanco/10` sobre fondos azules mantengan contraste pleno.
  - **Regla crítica de amarillo y riesgo medio:** los botones `.bg-marca-amarillo` y los badges `.bg-riesgo-medio` conservan siempre texto azul institucional `#213362`.
  - **Textos semánticos sobre tarjetas oscuras:** cuando `text-riesgo-critico`, `text-riesgo-alto` o `text-riesgo-bajo` se usan como texto (no como fondo de badge), se aclaran (`#FF6B81`, `#FF8F6B`, `#5EE09A`) para mantener contraste ≥ 4.5:1.
  - **Impresión (`@media print`):** fuerza **siempre** tema claro (`#FFFFFF` de fondo, tinta oscura), incluso si el usuario tiene activado el modo oscuro.
- En **Expo (`apps/mobile`)** se mantiene tema claro forzado (`"userInterfaceStyle": "light"`).

---

## 3. Contraste y accesibilidad (WCAG AA obligatorio)

### Combinaciones verificadas (modo claro)

| Texto sobre fondo | Contraste | Regla |
| --- | --- | --- |
| `#213362` sobre `#FFFFFF` | 12.3:1 | ✅ Cualquier texto |
| `#FFFFFF` sobre `#213362` | 12.3:1 | ✅ Barra superior, hero, botón primario, encabezados de tabla |
| `#213362` sobre `#FFCD00` | 8.2:1 | ✅ Botón destacado, pastillas, slide de sección |
| `#575756` sobre `#FFFFFF` | 7.2:1 | ✅ Texto de cuerpo |
| `#575756` sobre `#DADADA` | 5.2:1 | ✅ Texto secundario en superficies suaves |
| `#FFFFFF` sobre `riesgo.critico` (`#B0122B`) | 7.1:1 | ✅ Badge crítico |
| `#213362` sobre `riesgo.medio` (`#E8A202`) | 5.6:1 | ✅ Badge medio (nunca blanco: 2.2:1) |
| `#FFFFFF` sobre `riesgo.bajo` (`#2E8B57`) | 4.3:1 | ⚠️ Solo ≥ 14 px Bold (si se ajusta en `tema.ts`: `#237A4B`, 5.3:1) |
| `#FFFFFF` sobre `riesgo.alto` (`#E4572E`) | 3.7:1 | ⚠️ Solo ≥ 14 px Bold (si se ajusta en `tema.ts`: `#C2410C`, 5.2:1) |
| `#FFCD00` sobre `#FFFFFF` | **1.5:1** | ❌ Prohibido |
| `#FFFFFF` sobre `#FFCD00` | **1.5:1** | ❌ Prohibido |

### Combinaciones verificadas (modo oscuro web)

| Texto sobre fondo | Contraste | Regla |
| --- | --- | --- |
| `#EDF2FF` sobre `#121E38` | 14.3:1 | ✅ Títulos y cifras |
| `#D4DEEC` sobre `#121E38` | 11.7:1 | ✅ Cuerpo y tablas |
| `#FFFFFF` sobre `#213362` | 12.3:1 | ✅ Barra superior, hero y botón primario |
| `#213362` sobre `#FFCD00` | 8.2:1 | ✅ Botón destacado (conserva texto azul) |

### Correcciones al manual oficial y foco
- El manual muestra títulos amarillos sobre blanco en piezas digitales (pág. 21) y texto blanco sobre amarillo en portadillas de presentación (pág. 23). **En Territorio Previene se prohíben:** se sustituyen por azul sobre amarillo o amarillo sobre azul/foto oscura.
- **Foco visible (`:focus-visible`):** `outline: 3px solid` azul `#213362` sobre fondo claro y amarillo `#FFCD00` sobre fondo azul o modo oscuro, con `outline-offset: 2px`. Nunca eliminar el foco sin reemplazo.
- **Áreas táctiles:** botones y controles interactivos principales con alto mínimo `44 px` (`40–44 px` en barra compacta).

---

## 4. Tipografía (pág. 17–18 y 22)

### Principal: **Nunito Sans**
Familia oficial del manual (7 pesos: Extra Light 200, Light 300, Regular 400, SemiBold 600, Bold 700, Extra Bold 800, Black 900). El proyecto carga los pesos **300 a 900**:
- **Web:** `next/font/google` (`Nunito_Sans`, `display: 'swap'`, variable `--font-nunito-sans`) en `apps/web/app/layout.tsx`.
- **Expo:** `@expo-google-fonts/nunito-sans` cargada con `useFonts` antes de ocultar el splash; en React Native el peso va en el nombre de la fuente (`NunitoSans_700Bold`).

| Rol | Peso | Web | App | Color (claro) |
| --- | --- | --- | --- | --- |
| Título de pantalla | Black 900 | 32–40 px | 26–28 pt | `marca.azul` |
| Subtítulo / sección | ExtraBold 800 / Bold 700 | 20–24 px | 18–20 pt | `marca.azul` |
| Cuerpo | Regular 400 | ≥ 16 px | 15–16 pt | `marca.gris` |
| Etiqueta de formulario | Bold 700 | 14 px | 14 pt | `marca.azul` |
| Cifra destacada (pág. 21) | ExtraBold 800 | 36–56 px | 32–40 pt | `marca.azul` |
| Nota / metadato | Regular 400 | 13–14 px | 13 pt | `marca.gris` |

### Complementaria: **Verdana** (pág. 18 y 22)
- Exclusiva para documentos editables de oficina (Word/membretes, comunicados, resoluciones, mailings) en **11 pt** Regular y Bold (y sus variantes Oblique).
- **Prohibida** en interfaces web/app, diagramaciones y diapositivas del pitch (en slides se instala Nunito Sans).

---

## 5. Composición y formatos (pág. 20–24)

- **Franja amarilla al pie** (`4–8 px` en web/app/ficha imprimible; ~1/40 de la altura en slides 16:9): firma visual constante presente en todas las páginas del manual.
- **Espacio en blanco y retícula:** bloques limpios, alineación a la izquierda en web y centrada en tarjetas móviles y portadas. En piezas digitales y afiches, respetar la planimetría de márgenes del manual (`22x` en cuadrado `1400 × 1400 px` y `17x` en vertical `1080 × 1920 px`, pág. 20–21).
- **Patrón foto + dato (pág. 21):** fotografía territorial con desvanecido limpio a blanco (o partición 50/50 foto y blanco), titular en azul Black y cifra destacada grande (`"59 %"`, `"910"`) con explicación breve debajo. Nunca mostrar rostros identificables ni viviendas reales que violen Ley 1581.
- **Geometría de tarjetas:** bordes redondeados `radio.md` (`10 px`), borde sutil `grisClaro`, sombras discretas (`shadow-sm`), íconos de línea simples (azul en claro, blanco/amarillo sobre azul).

---

## 6. Logo, nombre, símbolos oficiales y Ley 2345 (pág. 4–16, 34–44)

- **Nombre visible del producto:** **Territorio Previene** en barra superior, título de pestaña, ícono de la app, ficha imprimible y portada del pitch.
- **No usar los logosímbolos oficiales por defecto:** ni el logosímbolo de la **UNGRD** (pág. 4–14), ni el bloque **Gobierno de Colombia** (pág. 15–16), ni el logosímbolo del **SNGRD** (pág. 39–44). Es un prototipo de hackatón y su uso sin autorización escrita implicaría respaldo oficial inexistente.
- **No usar la línea tricolor** (pág. 13: 50 % amarillo `#FFC800`, 25 % azul `#223A7A`, 25 % rojo `#D80E25`) cuando no haya autorización institucional.
- **Cumplimiento de la Ley 2345 de 2023 («Chao Marcas», pág. 2 y 16):** prohibido incluir marcas de gobierno de turno, eslóganes de campaña o nombres de funcionarios (ej. «Colombia Potencia de la Vida», «Gobierno del Cambio», «El futuro es de todos»).

### Reglas técnicas solo si los organizadores autorizan los logos oficiales por escrito
- **Archivo fuente:** original sin modificar en `packages/shared/assets/marca/`.
- **Versiones UNGRD (pág. 7–11):**
  - Horizontal (`25x × 9x`): **alto mínimo** `1,5 cm` / `150 px`.
  - Vertical (`18x × 18x`): **alto mínimo** `2,5 cm` / `250 px`.
  - **Área de reserva UNGRD:** altura de la letra **N** del logosímbolo libre en los 4 lados.
  - **Variantes válidas:** policromía sobre blanco, fondo policromía (negativo sobre `#213362`), escala de grises (`#575756` / `#DADADA`), una tinta positivo (negro) y una tinta negativo (blanco).
- **Usos prohibidos del logo (pág. 14):** deformar/aplastar proporciones, reubicar el símbolo a la derecha, mover o alargar la bandera, cambiar tipografía o colores, omitir la mano/esfera, mutilar siglas o agregar líneas/textos extra.
- **SNGRD (pág. 41–44):** área de reserva definida por el tamaño de la figura humana del símbolo; mismas 5 variantes cromáticas.
- **Co-branding (pág. 34–36 y 44):** cada logo separado por una línea vertical fina respetando su área de reserva (`N` para UNGRD, figura humana para SNGRD), alineados y con igual peso visual, sin fusionarlos.

---

## 7. Componentes clave (web y app)

- **Barra superior:** fondo azul `#213362`, nombre «Territorio Previene» en blanco ExtraBold, ícono en pastilla amarilla con trazo azul, enlace activo subrayado en amarillo (`border-b-2`/`3 px`), y en web interruptor opcional **Oscuro / Claro**.
- **Botón primario:** fondo azul, texto blanco SemiBold, alto mínimo `44 px`.
- **Botón destacado** (máximo uno por pantalla, ej. «Simular lluvia»): fondo amarillo `#FFCD00`, texto azul `#213362` Bold.
- **Botón secundario:** borde azul `2 px`, texto azul, fondo blanco (o superficie oscura en modo oscuro).
- **Campos de formulario:** etiqueta azul Bold arriba (nunca depender solo del placeholder), borde `grisClaro`, texto `16 px` (evita zoom automático en iOS), foco visible de `3 px`.
- **Mensajes de error:** borde y texto `riesgo.critico`, con texto accionable (nunca solo color).
- **Badges de nivel de riesgo:** fondo `riesgo.<nivel>`, palabra en Bold (`Bajo`, `Medio`, `Alto`, `Crítico`); texto blanco en `critico`/`alto`/`bajo` (≥ 14 px Bold) y texto azul `#213362` en `medio`.
- **Tarjetas de cifra:** número ExtraBold grande + etiqueta breve Regular debajo.
- **Estados:** carga con esqueletos en `grisClaro` (no spinners aislados), vacío con mensaje claro y acción, error con opción de reintento.
- **Mapas (MapLibre GL y Expo):**
  - **Mapa base:** Carto Positron (modo claro) o Carto Dark Matter (modo oscuro en web).
  - **Zonas y hexágonos H3:** relleno `riesgo.*` (`35–48 %` de opacidad) según `nivel_predominante`, borde al `100 %`; cauces en azul marca `#213362`.
  - **Resaltado H3 al hacer clic (`h3_grid_disk`):** celda central (`es_centro: true`) con borde grueso en amarillo `#FFCD00` y celdas vecinas en azul `#213362`; nota aparte obligatoria para `otros` (`"N celdas con pocos inmuebles agrupadas"`, Ley 1581).
  - **Leyenda:** siempre visible con color + nombre de nivel + rango numérico + cauces.
- **Ficha imprimible (`/panel/inmuebles/[id]/ficha`):** fondo blanco forzado en `@media print`, encabezado azul con borde amarillo, badge grande de nivel, recomendaciones claras, líneas de emergencia (`123`, `119`, `144`, `132`), franja amarilla al pie y cero datos de otros hogares.

---

## 8. Pantallas de autenticación (login y registro)

- **Login web (≥ 768 px):** composición limpia (idealmente 2 columnas: bloque izquierdo `40 %` en azul institucional con marca, propuesta de valor, cifra destacada en amarillo y franja amarilla al pie; bloque derecho `60 %` con tarjeta centrada máx. `420 px`, mostrar/ocultar contraseña, botón primario a lo ancho y enlaces a registro y vista pública). En móvil/app: 1 columna con encabezado azul y franja amarilla.
- **Mensajes de error:** genérico `"Correo o contraseña incorrectos"` (sin revelar cuál falló); ante HTTP 429: `"Demasiados intentos. Espera un minuto y vuelve a intentar."`.
- **Registro ciudadano (Ley 1581):** casilla de consentimiento con texto completo visible (no oculto en modal) y selección explícita de zonas de interés.

---

## 9. Presentación del pitch (16:9, pág. 23–24)

- **Portada:** fondo blanco, «Territorio Previene» centrado en azul Black, subtítulo en gris, franja amarilla al pie.
- **Separadores de sección:** banda horizontal amarilla a lo ancho con título en **azul `#213362`** Black (corrección WCAG AA frente al blanco del manual).
- **Diapositivas de contenido:** título azul arriba a la izquierda, una idea por slide, cifra destacada grande (Nunito Sans ExtraBold), mucho espacio en blanco, franja amarilla al pie.
- **Cierre:** nombre del producto, URL de la demo y nombres del equipo; sin logos ni redes oficiales de la UNGRD.

---

## 10. Checklist antes de dar por terminada una pantalla

- [ ] Todos los colores base provienen de `tema` (sin hex sueltos en componentes; excepciones solo en `@media print` y en `globals.css` para el modo oscuro solicitado en `docs/sdd/cambios/`).
- [ ] **Nunito Sans** cargada y aplicada; ningún texto cae en la fuente del sistema.
- [ ] Ningún texto amarillo sobre blanco ni texto blanco sobre amarillo.
- [ ] Todos los niveles de riesgo muestran **color + palabra**; badges `alto` y `bajo` ≥ 14 px Bold; badge `medio` siempre con texto azul `#213362`.
- [ ] Foco visible (`3 px`) en todos los controles interactivos y altura cómoda (≥ 44 px en botones principales).
- [ ] Sin logo UNGRD, SNGRD, Gobierno de Colombia ni línea tricolor salvo autorización escrita; nombre visible: **Territorio Previene**.
- [ ] Franja amarilla al pie en todas las pantallas y en la ficha imprimible.
- [ ] Modo claro por defecto; si se activa el modo oscuro en web, contraste WCAG AA verificado (incluyendo `text-marca-blanco/90`, inputs, popups y mapa Dark Matter) e impresión forzada a fondo blanco.
- [ ] Legible en proyector (cuerpo ≥ 16 px en web).
