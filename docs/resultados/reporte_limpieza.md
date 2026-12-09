# Reporte de limpieza de datos · Territorio Previene

**Origen:** `data/raw/inmuebles.csv` (sin modificar)  
**Destino:** `data/out/inmuebles_limpios.csv`

## Resumen de ejecución

- **Filas crudas leídas:** 915
- **Filas únicas limpias:** 910

## Problemas detectados y tratamiento

| Problema | Filas afectadas | Qué se hizo | Resultado |
| --- | ---: | --- | --- |
| Filas duplicadas (`id_inmueble`) | 5 | Se eliminaron duplicados conservando el primer registro (`INM-00210, INM-00122, INM-00739, INM-00033, INM-00307`). | 910 inmuebles únicos |
| Coordenadas `latitud`/`longitud` invertidas | 3 | Se intercambiaron `latitud` y `longitud` en `INM-00067, INM-00142, INM-00259`. | Rango lat `[10.9218, 11.0516]`, lon `[-74.8642, -74.7676]` |
| Barrios en MAYÚSCULAS | 6 | Se normalizaron a formato título consistente (`LA ESPERANZA`, `VILLA DEL SOL`, `VILLA PARAÍSO`, `ALTO BONITO`, `LOMA VERDE`). | 21 barrios únicos |
| Vacíos en `estado_estructural` | 22 | Se conservan como `NULL` en el CSV/BD para que `modelo.py` los impute y marque `imputado: true`. | Trazabilidad preservada |
| Vacíos en `material_predominante` | 15 | Se conservan como `NULL` en el CSV/BD para que `modelo.py` los impute y marque `imputado: true`. | Trazabilidad preservada |
