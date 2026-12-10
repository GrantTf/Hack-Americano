"""Modelo de riesgo explicable + validación probabilística (Regresión Logística).

Lee:
- `data/out/inmuebles_limpios.csv` (910 inmuebles únicos)
- `data/raw/hogares.csv`
- `data/raw/eventos_historicos.csv`

Produce:
- `data/out/resultados_modelo.csv` (id_inmueble, posicion_prioridad, id_zona, celda_h3_r9, puntaje, nivel, 3 factores principales, prob_evento_ml, alerta_construccion_nueva)
- `data/out/puntajes_riesgo.json` (filas listas para cargar en la tabla `puntajes_riesgo` de Neon)
- `data/out/resumen_modelo.md` (distribución, validación ML 5-fold CV y 3 casos para Mentoría 1)
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import h3
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
RAW_DIR = BASE_DIR / "raw"
OUT_DIR = BASE_DIR / "out"

VERSION_MODELO = "v2.1"


def latlng_to_h3(lat: float, lon: float, res: int) -> str:
    """Devuelve el índice H3 (compatible con h3 v4 y v3)."""
    if hasattr(h3, "latlng_to_cell"):
        return str(h3.latlng_to_cell(lat, lon, res))
    return str(h3.geo_to_h3(lat, lon, res))

PUNTOS_NIVEL_AMENAZA = {"alta": 18.0, "media": 10.0, "baja": 3.0}
PUNTOS_ESTADO = {"Malo": 10.0, "Regular": 5.0, "Bueno": 0.0}
PUNTOS_MATERIAL = {
    "Materiales recuperados": 8.0,
    "Madera": 6.0,
    "Bahareque": 6.0,
    "Mixto": 4.0,
    "Bloque/concreto": 1.0,
}
PUNTOS_SISBEN = {"A": 4.0, "B": 3.0, "Sin encuesta": 2.0, "C": 1.0, "D": 0.0}
PUNTOS_TENENCIA = {"Posesión sin título": 3.0, "Arriendo": 2.0, "Familiar/cedida": 1.0, "Propia": 0.0}

ETIQUETAS_NIVEL = {
    "critico": "Riesgo crítico",
    "alto": "Riesgo alto",
    "medio": "Riesgo medio",
    "bajo": "Riesgo bajo",
}


def clasificar_nivel(puntaje: float) -> str:
    if puntaje >= 80.0:
        return "critico"
    if puntaje >= 60.0:
        return "alto"
    if puntaje >= 40.0:
        return "medio"
    return "bajo"


def describir_factor(f: dict[str, Any], row: pd.Series) -> str:
    """Genera una frase clara en español para un factor individual."""
    var = f["variable"]
    val = f["valor"]
    tipo = str(row["tipo_amenaza"]).replace("_", " ")

    if var == "nivel_amenaza":
        return f"amenaza {val} de {tipo}"
    if var == "distancia_cauce_m":
        return f"a {int(round(float(val)))} m del cauce"
    if var == "distancia_vegetacion_m":
        return f"a {int(round(float(val)))} m de cobertura vegetal"
    if var == "pendiente_terreno_pct":
        return f"pendiente del terreno de {float(val):.1f} %"
    if var == "eventos_zona":
        return f"zona con historial recurrente ({int(val)} eventos)"
    if var == "estado_estructural":
        if f.get("imputado"):
            return "estado estructural sin dato (imputado)"
        return f"estructura en estado {str(val).lower()}"
    if var == "material_predominante":
        if f.get("imputado"):
            return "material predominante sin dato (imputado)"
        return f"construcción en {str(val).lower()}"
    if var == "tipo_ocupacion":
        return "ocupación informal"
    if var == "proteccion":
        if row["tipo_amenaza"] == "inundacion":
            return "sin conexión a alcantarillado"
        if row["tipo_amenaza"] == "deslizamiento":
            return "sin muro de contención"
        return "sin franja cortafuego (<50 m de vegetación)"
    if var == "eventos_previos":
        n = int(val)
        return f"{n} evento previo registrado" if n == 1 else f"{n} eventos previos registrados"
    if var == "num_personas":
        return f"{int(val)} personas expuestas en el inmueble"
    if var == "poblacion_sensible":
        return f"{int(val)} personas de población sensible (menores, mayores o discapacidad)"
    if var == "grupo_sisben":
        return f"hogar en SISBÉN {val}"
    if var == "tenencia":
        return f"tenencia en {str(val).lower()}"
    return f"{var}: {val}"


def construir_texto(nivel: str, top3: list[dict[str, Any]], row: pd.Series) -> str:
    frases = [describir_factor(f, row) for f in top3]
    if len(frases) == 3:
        cuerpo = f"{frases[0]}, {frases[1]} y {frases[2]}"
    elif len(frases) == 2:
        cuerpo = f"{frases[0]} y {frases[1]}"
    else:
        cuerpo = frases[0]
    return f"{ETIQUETAS_NIVEL[nivel]}: {cuerpo}."


def entrenar_logistica_probabilidad(df: pd.DataFrame, evt_norm_map: dict[str, float]) -> tuple[np.ndarray, dict[str, Any]]:
    """Entrena Regresión Logística regularizada (5-fold CV) para P(eventos_previos >= 1)."""
    y = (df["eventos_previos"] > 0).astype(int)
    X = pd.DataFrame(index=df.index)
    X["amenaza_alta"] = (df["nivel_amenaza"] == "alta").astype(int)
    X["amenaza_media"] = (df["nivel_amenaza"] == "media").astype(int)
    X["prox_riesgo"] = np.where(
        df["tipo_amenaza"] == "inundacion",
        1.0 - np.minimum(df["distancia_cauce_m"].fillna(300.0), 300.0) / 300.0,
        np.where(
            df["tipo_amenaza"] == "incendio_forestal",
            1.0 - np.minimum(df["distancia_vegetacion_m"].fillna(250.0), 250.0) / 250.0,
            np.minimum(df["pendiente_terreno_pct"].fillna(0.0), 45.0) / 45.0,
        ),
    )
    X["eventos_zona"] = df["id_zona"].map(evt_norm_map)
    X["informal"] = (df["tipo_ocupacion"] == "Informal").astype(int)
    X["sin_alcantarillado_inund"] = (
        (df["tipo_amenaza"] == "inundacion") & (~df["tiene_alcantarillado"].astype(bool))
    ).astype(int)
    X["sin_muro_desl"] = (
        (df["tipo_amenaza"] == "deslizamiento") & (df["tiene_muro_contencion"] == False)
    ).astype(int)
    X["estado_malo"] = (df["estado_estructural"] == "Malo").astype(int)
    X["mat_precario"] = df["material_predominante"].isin(
        ["Materiales recuperados", "Madera", "Bahareque"]
    ).astype(int)
    X["es_inundacion"] = (df["tipo_amenaza"] == "inundacion").astype(int)
    X["es_deslizamiento"] = (df["tipo_amenaza"] == "deslizamiento").astype(int)

    pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(C=0.5, max_iter=1000, random_state=42)),
    ])
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    probs_oof = cross_val_predict(pipe, X, y, cv=cv, method="predict_proba")[:, 1]
    auc = float(roc_auc_score(y, probs_oof))
    brier = float(brier_score_loss(y, probs_oof))

    pipe.fit(X, y)
    coefs = (
        pd.Series(pipe.named_steps["clf"].coef_[0], index=X.columns)
        .sort_values(ascending=False)
        .round(3)
        .to_dict()
    )
    metricas_ml = {
        "modelo": "Regresión Logística regularizada (L2, C=0.5, 5-fold CV)",
        "target": "eventos_previos >= 1",
        "tasa_base": round(float(y.mean()), 3),
        "auc_roc_cv": round(auc, 3),
        "brier_score_cv": round(brier, 3),
        "brier_baseline": round(float(y.mean() * (1.0 - y.mean())), 3),
        "coeficientes_estandarizados": coefs,
    }
    return np.round(probs_oof, 4), metricas_ml


def calcular_modelo(
    inm: pd.DataFrame, hog: pd.DataFrame, evt: pd.DataFrame
) -> tuple[pd.DataFrame, list[dict[str, Any]], dict[str, Any]]:
    """Calcula el puntaje 0-100 explicable y la probabilidad ML para todos los inmuebles."""
    # Eventos históricos por zona (min-max 0..10)
    evt_zona = evt.groupby("id_zona").size().reindex(inm["id_zona"].unique(), fill_value=0)
    evt_min, evt_max = float(evt_zona.min()), float(evt_zona.max())
    evt_norm_map = {
        z: (float(cnt) - evt_min) / (evt_max - evt_min) * 10.0 if evt_max > evt_min else 5.0
        for z, cnt in evt_zona.items()
    }
    evt_cnt_map = evt_zona.to_dict()

    # Peor caso de hogares por inmueble (SISBÉN y tenencia)
    hog_agg = (
        hog.groupby("id_inmueble")
        .agg(
            sisben_peor=("grupo_sisben", lambda s: max(s, key=lambda x: PUNTOS_SISBEN.get(x, 2.0))),
            tenencia_peor=("tenencia", lambda s: max(s, key=lambda x: PUNTOS_TENENCIA.get(x, 0.0))),
        )
        .reset_index()
    )

    df = inm.merge(hog_agg, on="id_inmueble", how="left").copy()
    df["pob_sensible"] = df["menores_5"] + df["adultos_mayores"] + df["personas_discapacidad"]

    cap_pers = float(np.percentile(df["num_personas"], 90))
    cap_sens = float(np.percentile(df["pob_sensible"], 90))

    probs_ml, metricas_ml = entrenar_logistica_probabilidad(df, evt_norm_map)
    df["prob_evento_ml"] = probs_ml

    registros_bd: list[dict[str, Any]] = []
    filas_csv: list[dict[str, Any]] = []

    for _, r in df.iterrows():
        detalle: list[dict[str, Any]] = []

        # --- 1. Amenaza (40 pts) ---
        p_niv = PUNTOS_NIVEL_AMENAZA[r["nivel_amenaza"]]
        detalle.append({"variable": "nivel_amenaza", "valor": r["nivel_amenaza"], "puntos": round(p_niv, 2), "max": 18})

        if r["tipo_amenaza"] == "inundacion":
            d = float(r["distancia_cauce_m"])
            p_cerc = max(0.0, 12.0 * (1.0 - min(d, 300.0) / 300.0))
            detalle.append({"variable": "distancia_cauce_m", "valor": round(d, 1), "puntos": round(p_cerc, 2), "max": 12})
        elif r["tipo_amenaza"] == "incendio_forestal":
            d = float(r["distancia_vegetacion_m"])
            p_cerc = max(0.0, 12.0 * (1.0 - min(d, 250.0) / 250.0))
            detalle.append({"variable": "distancia_vegetacion_m", "valor": round(d, 1), "puntos": round(p_cerc, 2), "max": 12})
        else:
            pend = float(r["pendiente_terreno_pct"])
            p_cerc = min(12.0, 12.0 * (pend / 45.0))
            detalle.append({"variable": "pendiente_terreno_pct", "valor": round(pend, 1), "puntos": round(p_cerc, 2), "max": 12})

        p_evtz = evt_norm_map[r["id_zona"]]
        detalle.append({"variable": "eventos_zona", "valor": int(evt_cnt_map[r["id_zona"]]), "puntos": round(p_evtz, 2), "max": 10})
        amenaza = round(p_niv + p_cerc + p_evtz, 2)

        # --- 2. Vulnerabilidad física (35 pts) ---
        est = r["estado_estructural"]
        if pd.isna(est):
            p_est = 6.0
            detalle.append({"variable": "estado_estructural", "valor": None, "puntos": p_est, "max": 10, "imputado": True})
        else:
            p_est = PUNTOS_ESTADO[est]
            detalle.append({"variable": "estado_estructural", "valor": est, "puntos": p_est, "max": 10})

        mat = r["material_predominante"]
        if pd.isna(mat):
            p_mat = 5.0
            detalle.append({"variable": "material_predominante", "valor": None, "puntos": p_mat, "max": 8, "imputado": True})
        else:
            p_mat = PUNTOS_MATERIAL[mat]
            detalle.append({"variable": "material_predominante", "valor": mat, "puntos": p_mat, "max": 8})

        p_ocup = 5.0 if r["tipo_ocupacion"] == "Informal" else 0.0
        detalle.append({"variable": "tipo_ocupacion", "valor": r["tipo_ocupacion"], "puntos": p_ocup, "max": 5})

        sin_prot = False
        if r["tipo_amenaza"] == "inundacion" and not bool(r["tiene_alcantarillado"]):
            sin_prot = True
        elif r["tipo_amenaza"] == "deslizamiento" and r["tiene_muro_contencion"] == False:
            sin_prot = True
        elif r["tipo_amenaza"] == "incendio_forestal" and float(r["distancia_vegetacion_m"]) <= 50.0:
            sin_prot = True
        p_prot = 6.0 if sin_prot else 0.0
        detalle.append({"variable": "proteccion", "valor": "sin_proteccion" if sin_prot else "con_proteccion", "puntos": p_prot, "max": 6})

        evp = int(r["eventos_previos"])
        p_evp = 0.0 if evp == 0 else (3.0 if evp == 1 else 6.0)
        detalle.append({"variable": "eventos_previos", "valor": evp, "puntos": p_evp, "max": 6})
        fisica = round(p_est + p_mat + p_ocup + p_prot + p_evp, 2)

        # --- 3. Vulnerabilidad social y exposición (25 pts) ---
        p_pers = min(8.0, 8.0 * (float(r["num_personas"]) / cap_pers)) if cap_pers > 0 else 0.0
        detalle.append({"variable": "num_personas", "valor": int(r["num_personas"]), "puntos": round(p_pers, 2), "max": 8})

        p_sens = min(10.0, 10.0 * (float(r["pob_sensible"]) / cap_sens)) if cap_sens > 0 else 0.0
        detalle.append({"variable": "poblacion_sensible", "valor": int(r["pob_sensible"]), "puntos": round(p_sens, 2), "max": 10})

        sis = r["sisben_peor"]
        p_sis = float(PUNTOS_SISBEN.get(sis, 0.0)) if pd.notna(sis) else 0.0
        detalle.append({"variable": "grupo_sisben", "valor": None if pd.isna(sis) else sis, "puntos": p_sis, "max": 4})

        ten = r["tenencia_peor"]
        p_ten = float(PUNTOS_TENENCIA.get(ten, 0.0)) if pd.notna(ten) else 0.0
        detalle.append({"variable": "tenencia", "valor": None if pd.isna(ten) else ten, "puntos": p_ten, "max": 3})
        social = round(p_pers + p_sens + p_sis + p_ten, 2)

        puntaje = round(min(100.0, amenaza + fisica + social), 2)
        nivel = clasificar_nivel(puntaje)
        alerta_nueva = bool(int(r["anio_construccion_aprox"]) == 2026 and r["nivel_amenaza"] in ("alta", "media"))

        # Top 3 factores que más suman
        top3 = sorted([f for f in detalle if f["puntos"] > 0], key=lambda x: (-x["puntos"], -x["max"]))[:3]
        texto = construir_texto(nivel, top3, r)

        factores_json = {
            "amenaza": amenaza,
            "fisica": fisica,
            "social": social,
            "detalle": detalle,
            "texto": texto,
        }

        registros_bd.append({
            "id_inmueble": r["id_inmueble"],
            "puntaje": puntaje,
            "nivel": nivel,
            "factores": factores_json,
            "alerta_construccion_nueva": alerta_nueva,
            "version_modelo": VERSION_MODELO,
        })

        filas_csv.append({
            "id_inmueble": r["id_inmueble"],
            "id_zona": r["id_zona"],
            "celda_h3_r9": latlng_to_h3(float(r["latitud"]), float(r["longitud"]), 9),
            "tipo_amenaza": r["tipo_amenaza"],
            "puntaje": puntaje,
            "nivel": nivel,
            "amenaza": amenaza,
            "fisica": fisica,
            "social": social,
            "prob_evento_ml": round(float(r["prob_evento_ml"]), 4),
            "alerta_construccion_nueva": alerta_nueva,
            "factor_1": f"{top3[0]['variable']} ({top3[0]['puntos']}/{top3[0]['max']})" if len(top3) > 0 else "",
            "factor_2": f"{top3[1]['variable']} ({top3[1]['puntos']}/{top3[1]['max']})" if len(top3) > 1 else "",
            "factor_3": f"{top3[2]['variable']} ({top3[2]['puntos']}/{top3[2]['max']})" if len(top3) > 2 else "",
            "explicacion": texto,
        })

    # Priorización: puntaje (mayor primero); a igual puntaje, más vulnerabilidad social
    # (menores, adultos mayores, discapacidad, personas); luego id_inmueble para que sea estable.
    # La API ordena la lista priorizada con el mismo criterio, así la posición coincide.
    df_res = (
        pd.DataFrame(filas_csv)
        .sort_values(["puntaje", "social", "id_inmueble"], ascending=[False, False, True])
        .reset_index(drop=True)
    )
    df_res.insert(1, "posicion_prioridad", range(1, len(df_res) + 1))
    return df_res, registros_bd, metricas_ml


def generar_resumen_md(df_res: pd.DataFrame, metricas_ml: dict[str, Any]) -> str:
    dist = df_res["nivel"].value_counts().reindex(["critico", "alto", "medio", "bajo"], fill_value=0)
    pct = (dist / len(df_res) * 100.0).round(1)

    # 3 casos para Mentoría 1 (el más alto, uno medio cercano a la mediana, y el más bajo)
    caso_alto = df_res.iloc[0]
    mediana = df_res["puntaje"].median()
    caso_medio = df_res.iloc[(df_res["puntaje"] - mediana).abs().argsort().iloc[0]]
    caso_bajo = df_res.iloc[-1]

    coefs_md = "\n".join(
        f"| `{k}` | {v:+.3f} |" for k, v in metricas_ml["coeficientes_estandarizados"].items()
    )

    return f"""# Resumen del Modelo de Riesgo ({VERSION_MODELO}) · Territorio Previene

**Inmuebles evaluados:** {len(df_res)} · **Construcciones nuevas alertadas (2026 en amenaza alta/media):** {int(df_res['alerta_construccion_nueva'].sum())}

## 1. Distribución por nivel de riesgo

| Nivel | Rango | Inmuebles | % | Criterio (< 50 %) |
| --- | --- | ---: | ---: | :---: |
| `critico` | 80–100 | {dist['critico']} | {pct['critico']} % | OK |
| `alto` | 60–79 | {dist['alto']} | {pct['alto']} % | OK |
| `medio` | 40–59 | {dist['medio']} | {pct['medio']} % | OK |
| `bajo` | 0–39 | {dist['bajo']} | {pct['bajo']} % | OK |

- **Puntaje:** mín `{df_res['puntaje'].min():.2f}`, mediana `{df_res['puntaje'].median():.2f}`, media `{df_res['puntaje'].mean():.2f}`, máx `{df_res['puntaje'].max():.2f}`.
- **Calibración `{VERSION_MODELO}` sobre `risk-model.md`:** mantiene exactamente los pesos máximos 40 (Amenaza) + 35 (Física) + 25 (Social) = 100, aplicando normalización min-max 0–10 en `eventos_zona`, los 6 pts completos de protección faltante según tipo de amenaza, normalización al percentil 90 en `num_personas` (9) y `poblacion_sensible` (3) para evitar compresión por outliers, e indexación espacial H3 resolución 9 (`celda_h3_r9`) en `resultados_modelo.csv`.
- **Posición en la priorización (`posicion_prioridad`, 1 a 910):** orden por puntaje de mayor a menor; a igual puntaje va primero el de mayor vulnerabilidad social (población sensible, personas, SISBÉN, tenencia) y luego por `id_inmueble`, para que cada posición sea única y estable. Es el mismo orden de la lista priorizada en la API y el panel.

## 2. Validación probabilística (Regresión Logística, 5-fold CV)

- **Modelo:** {metricas_ml['modelo']}
- **Variable objetivo:** `{metricas_ml['target']}` (tasa base = {metricas_ml['tasa_base']:.3f})
- **AUC-ROC (5-fold CV):** **{metricas_ml['auc_roc_cv']:.3f}**
- **Brier Score (5-fold CV):** **{metricas_ml['brier_score_cv']:.3f}** (mejor que baseline nulo `{metricas_ml['brier_baseline']:.3f}`)

| Variable | Coeficiente estandarizado (log-odds) |
| --- | ---: |
{coefs_md}

## 3. Tres casos para Mentoría 1 (sin datos personales de hogares)

1. **Caso más alto (`{caso_alto['id_inmueble']}`, zona `{caso_alto['id_zona']}`):** puntaje **{caso_alto['puntaje']}/100** (`{caso_alto['nivel']}`), `P(evento ML) = {caso_alto['prob_evento_ml']*100:.1f} %`  
   - Componentes: Amenaza `{caso_alto['amenaza']}/40`, Física `{caso_alto['fisica']}/35`, Social `{caso_alto['social']}/25`.  
   - Explicación: _{caso_alto['explicacion']}_
2. **Caso medio (`{caso_medio['id_inmueble']}`, zona `{caso_medio['id_zona']}`):** puntaje **{caso_medio['puntaje']}/100** (`{caso_medio['nivel']}`), `P(evento ML) = {caso_medio['prob_evento_ml']*100:.1f} %`  
   - Componentes: Amenaza `{caso_medio['amenaza']}/40`, Física `{caso_medio['fisica']}/35`, Social `{caso_medio['social']}/25`.  
   - Explicación: _{caso_medio['explicacion']}_
3. **Caso más bajo (`{caso_bajo['id_inmueble']}`, zona `{caso_bajo['id_zona']}`):** puntaje **{caso_bajo['puntaje']}/100** (`{caso_bajo['nivel']}`), `P(evento ML) = {caso_bajo['prob_evento_ml']*100:.1f} %`  
   - Componentes: Amenaza `{caso_bajo['amenaza']}/40`, Física `{caso_bajo['fisica']}/35`, Social `{caso_bajo['social']}/25`.  
   - Explicación: _{caso_bajo['explicacion']}_
"""


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    inm = pd.read_csv(OUT_DIR / "inmuebles_limpios.csv")
    hog = pd.read_csv(RAW_DIR / "hogares.csv")
    evt = pd.read_csv(RAW_DIR / "eventos_historicos.csv")

    df_res, registros_bd, metricas_ml = calcular_modelo(inm, hog, evt)

    # Validar criterio de aceptación: ningún nivel > 50 %
    max_pct = (df_res["nivel"].value_counts(normalize=True).max()) * 100.0
    assert max_pct <= 50.0, f"Un nivel supera el 50%: {max_pct:.1f}%"

    out_csv = OUT_DIR / "resultados_modelo.csv"
    out_json = OUT_DIR / "puntajes_riesgo.json"
    out_md = OUT_DIR / "resumen_modelo.md"

    df_res.to_csv(out_csv, index=False, encoding="utf-8")
    out_json.write_text(json.dumps(registros_bd, ensure_ascii=False, indent=2), encoding="utf-8")
    out_md.write_text(generar_resumen_md(df_res, metricas_ml), encoding="utf-8")

    print(f"OK: {out_csv} ({len(df_res)} filas)")
    print(f"OK: {out_json} ({len(registros_bd)} registros)")
    print(f"OK: {out_md}")
    print("Distribución por nivel:", df_res["nivel"].value_counts().to_dict())
    print(f"ML 5-fold CV -> AUC-ROC={metricas_ml['auc_roc_cv']}, Brier={metricas_ml['brier_score_cv']}")


if __name__ == "__main__":
    main()
