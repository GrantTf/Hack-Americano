# Contrato · Modelo de riesgo

Dueño: Sebas. Lo consumen: Gianca (API), Sergio (mapa y app), Isa (web).

## Qué produce

Un puntaje de 0 a 100 por inmueble, un nivel y la explicación por factor. Se calcula una vez con
`data/modelo.py` y se guarda en la tabla `puntajes_riesgo`. Si cambian los pesos, se sube
`version_modelo` y se vuelve a correr.

## Pesos propuestos (v1)

> Supuesto: estos pesos son el punto de partida para validar en la Mentoría 1.

Riesgo = Amenaza (40) + Vulnerabilidad física (35) + Vulnerabilidad social y exposición (25)

| Componente | Variable | Puntos máx. | Regla |
| --- | --- | --- | --- |
| Amenaza | `nivel_amenaza` | 18 | alta 18, media 10, baja 3 |
| Amenaza | cercanía | 12 | inundación: `distancia_cauce_m` (0 m = 12, ≥ 300 m = 0); incendio: `distancia_vegetacion_m`; deslizamiento: `pendiente_terreno_pct` (≥ 45 % = 12) |
| Amenaza | eventos de la zona | 10 | eventos históricos de su `id_zona` normalizados de 0 a 10 |
| Física | `estado_estructural` | 10 | Malo 10, Regular 5, Bueno 0, vacío 6 (se marca como imputado) |
| Física | `material_predominante` | 8 | Materiales recuperados 8, Madera 6, Bahareque 6, Mixto 4, Bloque/concreto 1, vacío 5 |
| Física | `tipo_ocupacion` | 5 | Informal 5, Formal 0 |
| Física | protección | 6 | sin alcantarillado +3 (inundación); sin muro de contención +3 (deslizamiento) |
| Física | `eventos_previos` | 6 | 0 = 0, 1 = 3, 2 o más = 6 |
| Social | personas | 8 | `num_personas` normalizado |
| Social | población sensible | 10 | `menores_5` + `adultos_mayores` + `personas_discapacidad`, normalizado |
| Social | `grupo_sisben` (de hogares) | 4 | A 4, B 3, C 1, D 0, Sin encuesta 2 |
| Social | `tenencia` | 3 | Posesión sin título 3, Arriendo 2, Familiar/cedida 1, Propia 0 |

Los datos sociales de varios hogares del mismo inmueble se suman (personas) o se toma el peor caso
(SISBÉN, tenencia).

## Niveles

| Nivel | Rango | Color en mapa |
| --- | --- | --- |
| `bajo` | 0-39 | verde |
| `medio` | 40-59 | amarillo |
| `alto` | 60-79 | naranja |
| `critico` | 80-100 | rojo |

## Forma de `factores` (JSONB)

```json
{
  "amenaza": 31.5,
  "fisica": 24.0,
  "social": 14.0,
  "detalle": [
    { "variable": "nivel_amenaza", "valor": "alta", "puntos": 18, "max": 18 },
    { "variable": "distancia_cauce_m", "valor": 40, "puntos": 10.4, "max": 12 },
    { "variable": "estado_estructural", "valor": null, "puntos": 6, "max": 10, "imputado": true }
  ],
  "texto": "Riesgo crítico: amenaza alta de inundación a 40 m del cauce, estructura en mal estado y 2 adultos mayores."
}
```

`texto` es la frase que la web muestra al funcionario. Se arma con los 3 factores que más suman.

## Construcciones nuevas (bonus)

Los inmuebles con `anio_construccion_aprox = 2026` en zona de amenaza alta o media van con
`alerta_construccion_nueva = true` en `puntajes_riesgo`, para mostrarlos con un filtro propio.
