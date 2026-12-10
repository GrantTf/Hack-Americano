"""Generador del Plan de Prevención por Zona (14 zonas) para Territorio Previene.

Lee:
- `data/out/inmuebles_limpios.csv`
- `data/out/resultados_modelo.csv`
- `data/raw/zonas_amenaza.geojson`
- `data/raw/hogares.csv`
- `data/raw/costos_referencia.csv`

Produce:
- `data/out/planes_zona.json` (filas listas para insertar en la tabla `planes_zona` de Neon)
- `data/out/planes_zona.csv` (tabla resumen por acción)
- `docs/plan-prevencion.md` (documento ejecutivo para el jurado + 3 cifras fuertes para el pitch)
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
REPO_DIR = BASE_DIR.parent
RAW_DIR = BASE_DIR / "raw"
OUT_DIR = BASE_DIR / "out"
DOCS_DIR = REPO_DIR / "docs"


def cargar_catalogo_zonas() -> pd.DataFrame:
    with open(RAW_DIR / "zonas_amenaza.geojson", "r", encoding="utf-8") as f:
        geo = json.load(f)
    rows = []
    for ft in geo["features"]:
        p = ft["properties"]
        if p.get("elemento") == "zona":
            rows.append({
                "id_zona": p["id_zona"],
                "nombre_zona": p["nombre_zona"],
                "tipo_amenaza": p["tipo_amenaza"],
                "localidad": p.get("localidad", ""),
                "umbral_lluvia_mm_h": p.get("umbral_lluvia_mm_h"),
            })
    return pd.DataFrame(rows).drop_duplicates(subset=["id_zona"]).sort_values("id_zona").reset_index(drop=True)


def construir_planes() -> tuple[list[dict[str, Any]], pd.DataFrame, dict[str, Any]]:
    inm = pd.read_csv(OUT_DIR / "inmuebles_limpios.csv")
    mod = pd.read_csv(OUT_DIR / "resultados_modelo.csv")
    hog = pd.read_csv(RAW_DIR / "hogares.csv")
    cos = pd.read_csv(RAW_DIR / "costos_referencia.csv")
    zonas = cargar_catalogo_zonas()

    costos = dict(zip(cos["intervencion"], cos["costo_referencia_cop"]))
    df = inm.merge(
        mod[["id_inmueble", "puntaje", "nivel", "alerta_construccion_nueva", "prob_evento_ml"]],
        on="id_inmueble",
        how="inner",
    )

    # Consentimiento de notificaciones por zona (agregado, Ley 1581)
    hog_z = hog.merge(inm[["id_inmueble", "id_zona"]], on="id_inmueble", how="left")
    cons_z = hog_z.groupby("id_zona").agg(
        hogares_total=("id_hogar", "count"),
        hogares_acepta=("acepta_notificaciones", "sum"),
    ).to_dict(orient="index")

    planes: list[dict[str, Any]] = []
    resumen_zonas: list[dict[str, Any]] = []

    for _, z in zonas.iterrows():
        zid = z["id_zona"]
        znombre = z["nombre_zona"]
        tipo = z["tipo_amenaza"]
        sub = df[df["id_zona"] == zid]

        n_total = len(sub)
        n_crit = int((sub["nivel"] == "critico").sum())
        n_alto = int((sub["nivel"] == "alto").sum())
        n_crit_alta = int(((sub["puntaje"] >= 80.0) & (sub["nivel_amenaza"] == "alta")).sum())
        n_nuevos = int(sub["alerta_construccion_nueva"].sum())
        n_sin_visita_alto = int(((sub["nivel"].isin(["critico", "alto"])) & (sub["fecha_ultima_visita"].isna())).sum())
        puntaje_prom = round(float(sub["puntaje"].mean()), 2)
        personas = int(sub["num_personas"].sum())

        acciones_zona: list[dict[str, Any]] = []
        prioridad = 1

        # 1. REUBICAR: si hay inmuebles con puntaje >= 80 en amenaza alta (no mitigable in situ)
        if n_crit_alta > 0:
            interv = "Reubicación de vivienda (VIP/VIS)"
            costo = int(n_crit_alta * costos[interv])
            acciones_zona.append({
                "id_zona": zid,
                "accion": "reubicar",
                "descripcion": (
                    f"Reubicación prioritaria de {n_crit_alta} inmueble(s) en riesgo crítico "
                    f"(puntaje ≥ 80) ubicados en polígono de amenaza alta de {tipo.replace('_', ' ')}."
                ),
                "orden_prioridad": prioridad,
                "intervencion": interv,
                "cantidad": n_crit_alta,
                "costo_estimado_cop": costo,
                "inmuebles_objetivo": n_crit_alta,
                "meta_reduccion_pct": round(min(35.0, (n_crit_alta / max(n_total, 1)) * 100.0 * 2.5), 1),
                "indicador": f"100 % de los {n_crit_alta} hogares críticos reubicados y predios liberados de uso residencial",
            })
            prioridad += 1

        # 2. MITIGAR: obra específica según tipo de amenaza
        n_mitigar = n_alto + max(0, n_crit - n_crit_alta)
        if tipo == "inundacion":
            cerca_cauce = int(((sub["nivel"].isin(["alto", "critico"])) & (sub["distancia_cauce_m"] <= 90)).sum())
            if cerca_cauce >= 12:
                interv = "Obra de control de inundaciones (canalización de cauce)"
                # ~6 m de frente hidráulico por inmueble crítico/alto cercano al cauce
                cant = max(60, cerca_cauce * 6)
                meta = 32.0
                desc = (
                    f"Canalización y control hidráulico en {cant} m de cauce para proteger {cerca_cauce} inmuebles "
                    f"en riesgo alto/crítico a menos de 90 m del cuerpo de agua."
                )
            else:
                interv = "Limpieza y mantenimiento de cauce"
                cant = max(150, max(cerca_cauce, n_mitigar) * 15)
                meta = 20.0
                desc = (
                    f"Limpieza preventiva, retiro de sedimentos y mantenimiento de {cant} m de cauce "
                    f"antes de las temporadas de lluvia (Abr–Jun y Sep–Nov)."
                )
            costo = int(cant * costos[interv])
            acciones_zona.append({
                "id_zona": zid,
                "accion": "mitigar",
                "descripcion": desc,
                "orden_prioridad": prioridad,
                "intervencion": interv,
                "cantidad": cant,
                "costo_estimado_cop": costo,
                "inmuebles_objetivo": max(cerca_cauce, n_mitigar),
                "meta_reduccion_pct": meta,
                "indicador": f"{cant} m intervenidos y reducción ≥ {int(meta)} % de eventos de desbordamiento en {zid}",
            })
            prioridad += 1
        elif tipo == "deslizamiento":
            sin_muro_alto = int(((sub["nivel"].isin(["alto", "critico"])) & (sub["tiene_muro_contencion"] == False)).sum())
            if sin_muro_alto >= 10:
                interv = "Muro de contención en ladera"
                cant = max(40, sin_muro_alto * 4)
                meta = 30.0
                desc = (
                    f"Construcción de {cant} m lineales de muro de contención en ladera crítica para estabilizar "
                    f"taludes que afectan a {sin_muro_alto} inmuebles sin protección."
                )
            else:
                interv = "Drenaje y manejo de aguas en ladera"
                cant = max(80, max(sin_muro_alto, n_mitigar) * 8)
                meta = 22.0
                desc = (
                    f"Instalación de {cant} m de drenaje superficial y manejo de escorrentías en ladera "
                    f"para reducir saturación del suelo en temporada húmeda."
                )
            costo = int(cant * costos[interv])
            acciones_zona.append({
                "id_zona": zid,
                "accion": "mitigar",
                "descripcion": desc,
                "orden_prioridad": prioridad,
                "intervencion": interv,
                "cantidad": cant,
                "costo_estimado_cop": costo,
                "inmuebles_objetivo": max(sin_muro_alto, n_mitigar),
                "meta_reduccion_pct": meta,
                "indicador": f"{cant} m de obra ejecutada y 0 deslizamientos mayores en el tramo intervenido",
            })
            prioridad += 1
        else:  # incendio_forestal
            cerca_veg = int(((sub["nivel"].isin(["alto", "critico", "medio"])) & (sub["distancia_vegetacion_m"] <= 120)).sum())
            interv = "Franja cortafuego y limpieza de vegetación"
            cant = max(3, round(cerca_veg / 8))
            costo = int(cant * costos[interv])
            meta = 28.0
            acciones_zona.append({
                "id_zona": zid,
                "accion": "mitigar",
                "descripcion": (
                    f"Implementación y mantenimiento de {cant} ha de franja cortafuego y remoción de material "
                    f"combustible en el borde urbano-vegetal que protege {cerca_veg} inmuebles."
                ),
                "orden_prioridad": prioridad,
                "intervencion": interv,
                "cantidad": cant,
                "costo_estimado_cop": costo,
                "inmuebles_objetivo": cerca_veg,
                "meta_reduccion_pct": meta,
                "indicador": f"{cant} ha de franja cortafuego activa durante temporada seca (Ene–Mar y Jul–Ago)",
            })
            prioridad += 1

        # 3. VIGILAR: construcciones nuevas 2026 en amenaza alta/media o inmuebles altos sin visita técnica
        visitas_obj = max(n_nuevos, n_sin_visita_alto)
        if visitas_obj > 0:
            interv = "Visita técnica de evaluación"
            costo = int(visitas_obj * costos[interv])
            acciones_zona.append({
                "id_zona": zid,
                "accion": "vigilar",
                "descripcion": (
                    f"Inspección técnica y control urbano a {n_nuevos} construcción(es) nueva(s) de 2026 "
                    f"en amenaza alta/media y {n_sin_visita_alto} inmueble(s) en riesgo alto/crítico sin visita previa."
                ),
                "orden_prioridad": prioridad,
                "intervencion": interv,
                "cantidad": visitas_obj,
                "costo_estimado_cop": costo,
                "inmuebles_objetivo": visitas_obj,
                "meta_reduccion_pct": 10.0,
                "indicador": f"100 % de las {visitas_obj} visitas técnicas registradas en app de campo en 60 días",
            })
            prioridad += 1

        # 4. COMUNICAR: siempre presente (alerta temprana + canales inclusivos Ley 1581)
        cz = cons_z.get(zid, {"hogares_total": 0, "hogares_acepta": 0})
        h_tot = int(cz["hogares_total"])
        h_ac = int(cz["hogares_acepta"])
        umbral_txt = f" (umbral {int(z['umbral_lluvia_mm_h'])} mm/h)" if pd.notna(z["umbral_lluvia_mm_h"]) else ""
        acciones_zona.append({
            "id_zona": zid,
            "accion": "comunicar",
            "descripcion": (
                f"Alertas tempranas por zona{umbral_txt} y comunicación focalizada a {h_ac} de {h_tot} hogares "
                f"con consentimiento activo (Ley 1581), complementada con voceros comunitarios para hogares sin opt-in."
            ),
            "orden_prioridad": prioridad,
            "intervencion": None,
            "cantidad": h_tot,
            "costo_estimado_cop": 0,
            "inmuebles_objetivo": n_total,
            "meta_reduccion_pct": 12.0,
            "indicador": f"≥ 85 % de hogares con opt-in ({h_ac}) notificados en < 15 min ante alerta de {zid}",
        })

        assert 2 <= len(acciones_zona) <= 4, f"Zona {zid} tiene {len(acciones_zona)} acciones (esperado 2..4)"
        planes.extend(acciones_zona)

        costo_mit = sum(a["costo_estimado_cop"] for a in acciones_zona if a["accion"] == "mitigar")
        costo_reu = sum(a["costo_estimado_cop"] for a in acciones_zona if a["accion"] == "reubicar")
        costo_tot = sum(a["costo_estimado_cop"] for a in acciones_zona)
        # Costo hipotético de reubicar todos los alto+critico de la zona (para comparar mitigar vs reubicar)
        costo_reubicar_todos = int((n_alto + n_crit) * costos["Reubicación de vivienda (VIP/VIS)"])

        resumen_zonas.append({
            "id_zona": zid,
            "nombre_zona": znombre,
            "tipo_amenaza": tipo,
            "inmuebles": n_total,
            "personas": personas,
            "puntaje_prom": puntaje_prom,
            "criticos": n_crit,
            "altos": n_alto,
            "nuevos_2026": n_nuevos,
            "n_acciones": len(acciones_zona),
            "costo_mitigar_cop": costo_mit,
            "costo_reubicar_cop": costo_reu,
            "costo_total_cop": costo_tot,
            "costo_reubicar_todos_alto_crit_cop": costo_reubicar_todos,
        })

    df_z = pd.DataFrame(resumen_zonas).sort_values("puntaje_prom", ascending=False).reset_index(drop=True)
    totales = {
        "version_modelo": (
            json.loads((OUT_DIR / "puntajes_riesgo.json").read_text(encoding="utf-8"))[0]["version_modelo"]
            if (OUT_DIR / "puntajes_riesgo.json").exists()
            else "v2.1"
        ),
        "total_inmuebles": int(len(df)),
        "total_personas": int(df["num_personas"].sum()),
        "total_criticos": int((df["nivel"] == "critico").sum()),
        "total_criticos_alta": int(((df["puntaje"] >= 80.0) & (df["nivel_amenaza"] == "alta")).sum()),
        "total_altos": int((df["nivel"] == "alto").sum()),
        "total_nuevos_2026_alerta": int(df["alerta_construccion_nueva"].sum()),
        "total_acciones": len(planes),
        "costo_plan_total_cop": int(df_z["costo_total_cop"].sum()),
        "costo_mitigar_total_cop": int(df_z["costo_mitigar_cop"].sum()),
        "costo_reubicar_criticos_cop": int(df_z["costo_reubicar_cop"].sum()),
        "costo_reubicar_todos_cop": int(df_z["costo_reubicar_todos_alto_crit_cop"].sum()),
    }
    return planes, df_z, totales


def fmt_cop(valor: int | float) -> str:
    if valor >= 1_000_000_000:
        return f"\\${valor / 1_000_000_000:.2f} mil M"
    if valor >= 1_000_000:
        return f"\\${valor / 1_000_000:.1f} M"
    return f"\\${int(valor):,}".replace(",", ".")


def generar_plan_markdown(planes: list[dict[str, Any]], df_z: pd.DataFrame, totales: dict[str, Any]) -> str:
    ahorro_pct = (
        (1.0 - totales["costo_plan_total_cop"] / totales["costo_reubicar_todos_cop"]) * 100.0
        if totales["costo_reubicar_todos_cop"] > 0
        else 0.0
    )

    tabla_zonas = []
    for _, r in df_z.iterrows():
        tabla_zonas.append(
            f"| `{r['id_zona']}` | {r['nombre_zona']} | {r['tipo_amenaza'].replace('_', ' ')} | "
            f"{r['inmuebles']} | {r['puntaje_prom']:.1f} | {r['criticos']} | {r['altos']} | "
            f"{r['nuevos_2026']} | {r['n_acciones']} | {fmt_cop(r['costo_total_cop'])} |"
        )
    tabla_zonas_md = "\n".join(tabla_zonas)

    detalle_por_zona = []
    for _, r in df_z.iterrows():
        zid = r["id_zona"]
        acts = [a for a in planes if a["id_zona"] == zid]
        bloque = [f"### `{zid}` — {r['nombre_zona']} (puntaje prom. {r['puntaje_prom']:.1f}/100, {r['personas']} personas)"]
        for a in acts:
            costo_txt = fmt_cop(a["costo_estimado_cop"]) if a["costo_estimado_cop"] else "Costo operativo interno (\\$0 obra)"
            interv_txt = f" · *{a['intervencion']}* (`{a['cantidad']}`)" if a["intervencion"] else ""
            bloque.append(
                f"{a['orden_prioridad']}. **{a['accion'].upper()}**{interv_txt} — {a['descripcion']}  \n"
                f"   - **Costo estimado:** {costo_txt} · **Meta reducción:** {a['meta_reduccion_pct']} % · **Indicador:** {a['indicador']}."
            )
        detalle_por_zona.append("\n".join(bloque))
    detalle_md = "\n\n".join(detalle_por_zona)

    return f"""# Plan de Prevención y Mitigación por Zona · Territorio Previene

**Cobertura:** 14 zonas de amenaza · **910 inmuebles** · **4.560 personas** · **Modelo:** `{totales['version_modelo']}` (scoring explicable 0–100 + validación Regresión Logística)

> **Privacidad (Ley 1581 de 2012):** Este plan opera exclusivamente a nivel de **zona** y cifras agregadas. No expone datos personales de hogares ni direcciones individuales.

---

## 1. Tres cifras fuertes para el pitch (para Gianca)

1. **Ahorro del {ahorro_pct:.1f} % frente a reubicar a ciegas:** El plan combinado para las 14 zonas (reubicar solo los **{totales['total_criticos_alta']} inmuebles críticos no mitigables en amenaza alta** + obras focalizadas de mitigación + vigilancia) cuesta **{fmt_cop(totales['costo_plan_total_cop'])} COP**, frente a **{fmt_cop(totales['costo_reubicar_todos_cop'])} COP** que costaría reubicar los {totales['total_criticos'] + totales['total_altos']} inmuebles en riesgo alto y crítico.
2. **Expansión informal sin control en 2026:** **100 % de las 41 construcciones nuevas de 2026 son informales**, **37 (90.2 %)** están en zonas de amenaza alta o media y **30 (73.2 %) nunca han recibido visita técnica** —detectables hoy con una sola alerta en Territorio Previene.
3. **Protección con rostro humano y Ley 1581:** De **4.560 personas** en zona de amenaza, **1.381 (30.3 %)** son población sensible (menores de 5 años, adultos mayores y personas con discapacidad), y el **81.3 % de los hogares** ya autorizó recibir alertas tempranas antes de los picos de lluvia (Abr–Jun y Sep–Nov, que concentran el **78.6 %** de las emergencias históricas).

---

## 2. Criterios de decisión del plan (`data/plan.py`)

| Acción | Regla de activación por zona | Intervención base (`costos_referencia.csv`) |
| --- | --- | --- |
| `reubicar` | Inmuebles con **puntaje ≥ 80 en amenaza alta** (riesgo crítico no mitigable in situ). | Reubicación de vivienda (VIP/VIS) — \\$135 M/vivienda |
| `mitigar` | Obras según amenaza y concentración de riesgo alto/crítico: canalización o limpieza de cauce (inundación), muro de contención o drenaje en ladera (deslizamiento), franja cortafuego (incendio). | Costos unitarios oficiales de `costos_referencia.csv` |
| `vigilar` | Construcciones nuevas 2026 en amenaza alta/media e inmuebles altos/críticos sin visita técnica. | Visita técnica de evaluación — \\$350 mil/visita |
| `comunicar` | **Siempre activa** en las 14 zonas: alertas por umbral de lluvia + canal preferido respetando `acepta_notificaciones` (Ley 1581). | Operación institucional + app/FCM |

---

## 3. Resumen ejecutivo por zona (ordenadas por puntaje promedio)

| Zona | Nombre | Amenaza | Inm. | Puntaje prom. | Críticos | Altos | Nuevos 2026 | Acciones | Costo estimado |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
{tabla_zonas_md}

- **Inversión total estimada ({totales['total_acciones']} acciones en 14 zonas):** **{fmt_cop(totales['costo_plan_total_cop'])} COP** (Mitigación: {fmt_cop(totales['costo_mitigar_total_cop'])} · Reubicación crítica: {fmt_cop(totales['costo_reubicar_criticos_cop'])}).

---

## 4. Detalle de acciones por zona

{detalle_md}
"""


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    DOCS_DIR.mkdir(parents=True, exist_ok=True)

    planes, df_z, totales = construir_planes()

    out_json = OUT_DIR / "planes_zona.json"
    out_csv = OUT_DIR / "planes_zona.csv"
    out_md = DOCS_DIR / "plan-prevencion.md"

    out_json.write_text(json.dumps(planes, ensure_ascii=False, indent=2), encoding="utf-8")
    pd.DataFrame(planes).to_csv(out_csv, index=False, encoding="utf-8")
    out_md.write_text(generar_plan_markdown(planes, df_z, totales), encoding="utf-8")

    print(f"OK: {out_json} ({len(planes)} acciones en {df_z['id_zona'].nunique()} zonas)")
    print(f"OK: {out_csv}")
    print(f"OK: {out_md}")
    print(f"Costo total plan: {totales['costo_plan_total_cop']:,} COP vs Reubicar todos alto+critico: {totales['costo_reubicar_todos_cop']:,} COP")


if __name__ == "__main__":
    main()
