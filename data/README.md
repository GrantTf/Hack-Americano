# data/ · dueño: Sebas (rama `sebas/modelo`)

Solo Python. Esta rama nunca toca `package.json` ni el lockfile.

- `raw/`: zip original del reto descomprimido. **Solo lectura**: nadie lo modifica.
- `out/`: salidas (`inmuebles_limpios.csv`, `reporte_limpieza.md`, `hallazgos_eda.md`, `resultados_modelo.csv`).
- Scripts previstos en `docs/sdd/specs/sebas.md`: `eda.ipynb`, `limpieza.py`, `cargar.py`, `modelo.py`, `plan.py`.

```bash
cd data
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# DATABASE_URL se lee del .env de la raíz
```
