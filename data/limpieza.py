"""Limpieza de datos crudos para Territorio Previene.

Lee `data/raw/inmuebles.csv` (solo lectura) y genera:
- `data/out/inmuebles_limpios.csv` (910 filas únicas)
- `data/out/reporte_limpieza.md` (trazabilidad de cada regla aplicada)
"""

from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
RAW_DIR = BASE_DIR / "raw"
OUT_DIR = BASE_DIR / "out"

MAPA_BARRIOS = {
    "LA ESPERANZA": "La Esperanza",
    "VILLA DEL SOL": "Villa del Sol",
    "VILLA PARAÍSO": "Villa Paraíso",
    "ALTO BONITO": "Alto Bonito",
    "LOMA VERDE": "Loma Verde",
}


def limpiar_inmuebles(df_raw: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Aplica las reglas de limpieza sobre `inmuebles.csv` y devuelve (df_limpio, metricas)."""
    metricas = {"filas_crudas": len(df_raw)}

    # 1. Eliminar duplicados por llave primaria
    dups_mask = df_raw.duplicated(subset=["id_inmueble"], keep="first")
    metricas["duplicados_eliminados"] = int(dups_mask.sum())
    metricas["ids_duplicados"] = df_raw.loc[dups_mask, "id_inmueble"].tolist()
    df = df_raw.loc[~dups_mask].copy()

    # 2. Corregir coordenadas lat/lon invertidas (en el área: lat ~ 10.9-11.05, lon ~ -74.86 a -74.76)
    inv_mask = (df["latitud"] < 0) & (df["longitud"] > 0)
    metricas["coords_invertidas"] = int(inv_mask.sum())
    metricas["ids_coords_invertidas"] = df.loc[inv_mask, "id_inmueble"].tolist()
    df.loc[inv_mask, ["latitud", "longitud"]] = df.loc[inv_mask, ["longitud", "latitud"]].values

    # 3. Normalizar barrios en MAYÚSCULAS
    upper_mask = df["barrio"].str.isupper().fillna(False)
    metricas["barrios_mayusculas"] = int(upper_mask.sum())
    df["barrio"] = df["barrio"].astype(str).str.strip().replace(MAPA_BARRIOS)
    metricas["barrios_unicos"] = int(df["barrio"].nunique())

    # 4. Contabilizar vacíos que se conservan nulos para imputación en el modelo
    metricas["nulos_estado_estructural"] = int(df["estado_estructural"].isna().sum())
    metricas["nulos_material_predominante"] = int(df["material_predominante"].isna().sum())
    metricas["filas_limpias"] = len(df)
    metricas["lat_min"] = float(df["latitud"].min())
    metricas["lat_max"] = float(df["latitud"].max())
    metricas["lon_min"] = float(df["longitud"].min())
    metricas["lon_max"] = float(df["longitud"].max())

    return df, metricas


def generar_reporte(metricas: dict) -> str:
    """Construye el contenido markdown de `reporte_limpieza.md`."""
    return f"""# Reporte de limpieza de datos · Territorio Previene

**Origen:** `data/raw/inmuebles.csv` (sin modificar)  
**Destino:** `data/out/inmuebles_limpios.csv`

## Resumen de ejecución

- **Filas crudas leídas:** {metricas["filas_crudas"]}
- **Filas únicas limpias:** {metricas["filas_limpias"]}

## Problemas detectados y tratamiento

| Problema | Filas afectadas | Qué se hizo | Resultado |
| --- | ---: | --- | --- |
| Filas duplicadas (`id_inmueble`) | {metricas["duplicados_eliminados"]} | Se eliminaron duplicados conservando el primer registro (`{", ".join(metricas["ids_duplicados"])}`). | {metricas["filas_limpias"]} inmuebles únicos |
| Coordenadas `latitud`/`longitud` invertidas | {metricas["coords_invertidas"]} | Se intercambiaron `latitud` y `longitud` en `{", ".join(metricas["ids_coords_invertidas"])}`. | Rango lat `[{metricas["lat_min"]:.4f}, {metricas["lat_max"]:.4f}]`, lon `[{metricas["lon_min"]:.4f}, {metricas["lon_max"]:.4f}]` |
| Barrios en MAYÚSCULAS | {metricas["barrios_mayusculas"]} | Se normalizaron a formato título consistente (`LA ESPERANZA`, `VILLA DEL SOL`, `VILLA PARAÍSO`, `ALTO BONITO`, `LOMA VERDE`). | {metricas["barrios_unicos"]} barrios únicos |
| Vacíos en `estado_estructural` | {metricas["nulos_estado_estructural"]} | Se conservan como `NULL` en el CSV/BD para que `modelo.py` los impute y marque `imputado: true`. | Trazabilidad preservada |
| Vacíos en `material_predominante` | {metricas["nulos_material_predominante"]} | Se conservan como `NULL` en el CSV/BD para que `modelo.py` los impute y marque `imputado: true`. | Trazabilidad preservada |
"""


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    df_raw = pd.read_csv(RAW_DIR / "inmuebles.csv")
    df_limpio, metricas = limpiar_inmuebles(df_raw)

    out_csv = OUT_DIR / "inmuebles_limpios.csv"
    out_md = OUT_DIR / "reporte_limpieza.md"

    df_limpio.to_csv(out_csv, index=False, encoding="utf-8")
    out_md.write_text(generar_reporte(metricas), encoding="utf-8")

    print(f"OK: {out_csv} ({len(df_limpio)} filas)")
    print(f"OK: {out_md}")


if __name__ == "__main__":
    main()
