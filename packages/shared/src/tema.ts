// Tokens de identidad visual (manual UNGRD 2024) · fuente única.
// Ver .claude/skills/identidad-visual-territorio-previene/SKILL.md. Dueño: Gianca.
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

export type Tema = typeof tema;

export const ETIQUETA_NIVEL = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto', critico: 'Crítico' } as const;
