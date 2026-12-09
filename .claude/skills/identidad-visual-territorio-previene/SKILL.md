---
name: identidad-visual-territorio-previene
description: Aplica la identidad visual UNGRD 2024 (colores, Nunito Sans, reglas de logo) a la web Next.js y la app Expo del monorepo Territorio Previene. Úsala al crear o estilizar cualquier pantalla o componente.
---

# Identidad visual · Territorio Previene

Basada en el Manual de Identidad Visual UNGRD 2024 (Unidad Nacional para la Gestión del Riesgo de Desastres). Aplica a todo lo visual del monorepo: `apps/web` (Next.js), `apps/mobile` (Expo) y piezas del pitch.

## 1. Dónde viven los tokens (monorepo)

- **Fuente única:** `packages/shared/src/tema.ts`. Dueño: Gianca (archivo caliente, se crea en la hora 0). Nadie copia valores de color o tipografía a mano en otra carpeta.
- **Web (Isa):** `apps/web/tailwind.config.ts` importa `tema` de `@territorio/shared` y lo expone como clases (`bg-marca-azul`, `text-riesgo-critico`, etc.).
- **App (Sergio):** `apps/mobile/src/tema.ts` solo re-exporta `tema` de `@territorio/shared` y lo usa en `StyleSheet`.
- Si falta un token, se pide en `docs/sdd/cambios/`, no se inventa en la app.

Contenido de `packages/shared/src/tema.ts`:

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

## 2. Color

- **Azul `#213362`** es el color dominante: encabezados, barra de navegación, títulos, botones primarios, cifras grandes.
- **Amarillo `#FFCD00`** es el acento: subrayados, botón destacado sobre fondo azul, franja inferior de pantallas y slides (como las páginas del manual), íconos sobre azul.
- **Fondos:** blanco, o `#DADADA` muy suave para separar secciones. Texto de cuerpo en `#575756` o azul.
- **Contraste (obligatorio):** nunca texto amarillo sobre fondo blanco (contraste ≈ 1.4:1, ilegible). El amarillo va detrás de texto azul (≈ 9:1) o como texto sobre azul. Texto blanco sobre azul es válido.
- **Riesgo vs. marca:** en mapas, leyendas, badges y gráficas de riesgo se usan solo los colores `riesgo.*`. El amarillo de marca nunca rellena datos, para que no se confunda con el nivel medio. Todo color de riesgo va acompañado de su texto (Bajo, Medio, Alto, Crítico) por accesibilidad.
- Escala de grises: el manual permite versiones en grises; úsala solo en impresión (ficha imprimible) cuando no haya color.

## 3. Tipografía

- **Nunito Sans** en todas las interfaces y piezas.
  - Web: `next/font/google` con `Nunito_Sans`, pesos 300 a 900, `display: 'swap'`, en `apps/web/app/layout.tsx`.
  - Expo: `@expo-google-fonts/nunito-sans` cargada con `useFonts` antes de ocultar el splash.
- Jerarquía (inspirada en las piezas digitales del manual):
  - Título de pantalla: Black o ExtraBold, azul (o amarillo solo sobre azul o sobre foto oscura).
  - Subtítulo: Bold, azul.
  - Cuerpo: Regular, `#575756`, 16 px web / 15-16 pt app.
  - Cifra destacada (por ejemplo "59 %" o "87/100"): ExtraBold grande en azul, con una línea de explicación debajo en Regular.
- **Verdana** solo para documentos de oficina editables (doc de integración en Word, comunicados). Nunca en la interfaz.

## 4. Logo y nombre

- La aplicación se llama **Territorio Previene**. Ese es el nombre que va en la barra, el ícono de la app y el título de la web.
- **No usar el logosímbolo de la UNGRD ni el bloque "Gobierno de Colombia" por defecto.** Es un prototipo de hackatón, no un producto oficial, y usarlos haría pensar que la entidad lo respalda. Solo se incluyen si los organizadores lo autorizan por escrito.
- Si se autoriza:
  - El archivo original va en `packages/shared/assets/marca/` y nunca se redibuja, recolorea, deforma, reordena ni se le agregan textos (ver usos incorrectos del manual).
  - Tamaño mínimo: horizontal 150 px de ancho, vertical 250 px.
  - Área de reserva: alrededor del logo, libre de cualquier elemento, una distancia igual a la altura de la letra N del logosímbolo.
  - Sobre fondo azul se usa la versión en negativo; en una tinta, la versión monocromática.
  - En co-branding, cada logo en su propio espacio, separados y alineados, sin fusionarlos.
- Cumplir la Ley 2345 de 2023 ("Chao Marcas"): nada de logos de campaña ni marcas de gobierno de turno.

## 5. Composición

- Mucho espacio en blanco, bloques limpios, alineación a la izquierda en web y centrada en tarjetas de la app.
- Fotos de territorio y comunidad (sin rostros identificables de personas reales en datos del reto) con título azul o amarillo superpuesto, como en las piezas digitales del manual.
- Franja amarilla delgada (4-8 px) al pie de la web, de las slides del pitch y de la ficha imprimible, como en las páginas del manual.
- Bordes redondeados suaves (`radio.md`), sombras sutiles, nada de gradientes.
- Íconos de línea simples, en azul o en blanco sobre azul.

## 6. Componentes clave

- **Barra superior (web y app):** fondo azul, nombre "Territorio Previene" en blanco Bold, acento amarillo en el elemento activo.
- **Botón primario:** fondo azul, texto blanco SemiBold. **Botón destacado** (ej. "Simular lluvia"): fondo amarillo, texto azul Bold.
- **Badge de nivel:** fondo `riesgo.<nivel>`, texto blanco Bold con la palabra del nivel (para `medio` usar texto azul `#213362`).
- **Tarjeta de cifra:** número ExtraBold azul, etiqueta Regular gris debajo.
- **Mapa:** mapa base claro (Positron u OpenFreeMap claro), zonas con relleno `riesgo.*` al 35 % de opacidad y borde al 100 %, cauces en azul marca.
- **Ficha imprimible:** blanco, título azul, badge de nivel grande, franja amarilla al pie, sin datos de otros hogares.

## 7. Checklist antes de dar por terminada una pantalla

- [ ] Todos los colores vienen de `tema` (nada de hex sueltos).
- [ ] Nunito Sans cargada; ningún texto en la fuente del sistema.
- [ ] Ningún texto amarillo sobre blanco.
- [ ] Niveles de riesgo con color y palabra.
- [ ] Sin logo de la UNGRD salvo autorización; el nombre visible es "Territorio Previene".
- [ ] Se lee bien proyectada (cuerpo ≥ 16 px en web).
