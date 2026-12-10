# Genera packages/shared/mocks/ desde data/raw/ (puntajes de MENTIRA, solo para desarrollar sin API).
# Uso (desde la raíz): python3 -I packages/shared/scripts/generar_mocks.py data/raw packages/shared/mocks
import csv, json, sys, os, math
from collections import defaultdict, Counter
raw, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
def rd(n): return list(csv.DictReader(open(os.path.join(raw, n), encoding='utf-8')))
inm = {}; 
for r in rd('inmuebles.csv'): inm.setdefault(r['id_inmueble'], r)
hog = defaultdict(list)
for h in rd('hogares.csv'): hog[h['id_inmueble']].append(h)
geo = json.load(open(os.path.join(raw, 'zonas_amenaza.geojson'), encoding='utf-8'))
zprops = {}
for f in geo['features']:
    p = f['properties']
    if p.get('elemento') == 'zona': zprops.setdefault(p['id_zona'], p)
def fnum(x, d=0.0):
    try: return float(x)
    except: return d
def nivel(p): return 'bajo' if p < 40 else 'medio' if p < 60 else 'alto' if p < 80 else 'critico'
def mock_score(r):
    a = {'alta': 18, 'media': 10, 'baja': 3}.get(r['nivel_amenaza'], 3)
    t = r['tipo_amenaza']
    if t == 'inundacion': c = max(0, 12 * (1 - fnum(r['distancia_cauce_m'], 300) / 300))
    elif t == 'incendio_forestal': c = max(0, 12 * (1 - fnum(r['distancia_vegetacion_m'], 300) / 300))
    else: c = min(12, 12 * fnum(r['pendiente_terreno_pct']) / 45)
    e = {'Malo': 10, 'Regular': 5, 'Bueno': 0}.get(r['estado_estructural'], 6)
    m = {'Materiales recuperados': 8, 'Madera': 6, 'Bahareque': 6, 'Mixto': 4, 'Bloque/concreto': 1}.get(r['material_predominante'], 5)
    o = 5 if r['tipo_ocupacion'] == 'Informal' else 0
    ev = {0: 0, 1: 3}.get(int(fnum(r['eventos_previos'])), 6)
    s = min(8, fnum(r['num_personas']) * 1.3) + min(10, (fnum(r['menores_5']) + fnum(r['adultos_mayores']) + fnum(r['personas_discapacidad'])) * 3)
    amen = round(a + c + 5, 1); fis = round(e + m + o + ev, 1); soc = round(s + 2, 1)
    det = [
        {'variable': 'nivel_amenaza', 'valor': r['nivel_amenaza'], 'puntos': a, 'max': 18},
        {'variable': 'cercania', 'valor': r['distancia_cauce_m'] or r['distancia_vegetacion_m'] or r['pendiente_terreno_pct'] or None, 'puntos': round(c, 1), 'max': 12},
        {'variable': 'estado_estructural', 'valor': r['estado_estructural'] or None, 'puntos': e, 'max': 10, **({'imputado': True} if not r['estado_estructural'] else {})},
        {'variable': 'material_predominante', 'valor': r['material_predominante'] or None, 'puntos': m, 'max': 8, **({'imputado': True} if not r['material_predominante'] else {})},
        {'variable': 'eventos_previos', 'valor': int(fnum(r['eventos_previos'])), 'puntos': ev, 'max': 6},
    ]
    p = round(min(100, amen + fis + soc), 1)
    return p, {'amenaza': amen, 'fisica': fis, 'social': soc, 'detalle': det,
               'texto': f"MOCK · Riesgo {nivel(p)}: amenaza {r['nivel_amenaza']} de {t.replace('_', ' ')}, estructura {r['estado_estructural'] or 'sin dato'}."}
def latlon(r):
    la, lo = fnum(r['latitud']), fnum(r['longitud'])
    if la < -30: la, lo = lo, la  # lat/lon invertidas en el dato crudo
    return la, lo
filas = []
for r in inm.values():
    p, ex = mock_score(r); la, lo = latlon(r)
    nueva = r['anio_construccion_aprox'] == '2026' and r['nivel_amenaza'] in ('alta', 'media')
    filas.append(dict(r=r, p=p, ex=ex, lat=la, lon=lo, nueva=nueva))
filas.sort(key=lambda f: -f['p'])
def resumen(f):
    r = f['r']
    return {'id_inmueble': r['id_inmueble'], 'barrio': r['barrio'].title() if r['barrio'].isupper() else r['barrio'],
            'id_zona': r['id_zona'], 'tipo_amenaza': r['tipo_amenaza'], 'lat': f['lat'], 'lon': f['lon'],
            'puntaje': f['p'], 'nivel': nivel(f['p']), 'num_personas': int(fnum(r['num_personas'])),
            'alerta_construccion_nueva': f['nueva']}
NIV = ['bajo', 'medio', 'alto', 'critico']
def pn(fs):
    c = Counter(nivel(f['p']) for f in fs); return {n: c.get(n, 0) for n in NIV}
def w(n, d): json.dump(d, open(os.path.join(out, n), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
# muestra: 30 inmuebles variados (top + repartidos)
muestra = filas[:10] + filas[10::len(filas)//20][:20]
muestra.sort(key=lambda f: -f['p'])
w('inmuebles.json', {'datos': [resumen(f) for f in muestra], 'total': len(filas), 'pagina': 1, 'por_pagina': 30})
f0 = filas[0]; r0 = f0['r']
w('inmueble-detalle.json', {**resumen(f0), 'direccion_aprox': r0['direccion_aprox'],
   'material_predominante': r0['material_predominante'] or None, 'estado_estructural': r0['estado_estructural'] or None,
   'tipo_ocupacion': r0['tipo_ocupacion'], 'anio_construccion_aprox': int(fnum(r0['anio_construccion_aprox'])),
   'explicacion': f0['ex'],
   'hogares': [{'id_hogar': h['id_hogar'], 'num_personas': int(fnum(h['num_personas'])),
                'acepta_notificaciones': h['acepta_notificaciones'] == 'True',
                'canal_contacto_preferido': h['canal_contacto_preferido']} for h in hog[r0['id_inmueble']]]})
porzona = defaultdict(list)
for f in filas: porzona[f['r']['id_zona']].append(f)
zonas = []
for z, p in sorted(zprops.items()):
    fs = porzona.get(z, [])
    zonas.append({'id_zona': z, 'nombre_zona': p['nombre_zona'], 'tipo_amenaza': p['tipo_amenaza'],
                  'umbral_lluvia_mm_h': p.get('umbral_lluvia_mm_h'), 'inmuebles': len(fs),
                  'puntaje_promedio': round(sum(f['p'] for f in fs) / len(fs), 1) if fs else 0, 'por_nivel': pn(fs)})
w('zonas.json', zonas)
costos = {c['intervencion']: float(c['costo_referencia_cop']) for c in rd('costos_referencia.csv')}
z4 = next(z for z in zonas if z['id_zona'] == 'ZI-04')
acc = [
  dict(id_plan=1, accion='reubicar', descripcion='MOCK · Reubicar viviendas críticas junto al cauce', orden_prioridad=1, intervencion='Reubicación de vivienda (VIP/VIS)', cantidad=4, inmuebles_objetivo=4, meta_reduccion_pct=20, indicador='Viviendas reubicadas'),
  dict(id_plan=2, accion='mitigar', descripcion='MOCK · Canalización del tramo con más inmuebles altos', orden_prioridad=2, intervencion='Obra de control de inundaciones (canalización de cauce)', cantidad=150, inmuebles_objetivo=25, meta_reduccion_pct=35, indicador='Metros de cauce canalizados'),
  dict(id_plan=3, accion='vigilar', descripcion='MOCK · Visitas técnicas a construcciones nuevas de 2026', orden_prioridad=3, intervencion='Visita técnica de evaluación', cantidad=10, inmuebles_objetivo=10, meta_reduccion_pct=5, indicador='Visitas realizadas'),
  dict(id_plan=4, accion='comunicar', descripcion='MOCK · Alertas push por lluvia sobre el umbral', orden_prioridad=4, intervencion=None, cantidad=None, inmuebles_objetivo=None, meta_reduccion_pct=None, indicador='Dispositivos suscritos'),
]
for a in acc: a['costo_estimado_cop'] = costos[a['intervencion']] * a['cantidad'] if a['intervencion'] else None
total = sum(a['costo_estimado_cop'] or 0 for a in acc)
w('plan-ZI-04.json', {'zona': z4, 'acciones': acc, 'costo_total_cop': total,
   'comparacion': {'mitigar_cop': acc[1]['costo_estimado_cop'], 'reubicar_cop': costos['Reubicación de vivienda (VIP/VIS)'] * 25}})
pers = int(sum(fnum(f['r']['num_personas']) for f in filas))
w('publico-resumen.json', {'inmuebles': len(filas), 'personas_expuestas': pers, 'por_nivel': pn(filas),
   'por_zona': [{'id_zona': z['id_zona'], 'nombre_zona': z['nombre_zona'], 'inmuebles': z['inmuebles'], 'por_nivel': z['por_nivel']} for z in zonas if z['inmuebles'] >= 5]})
pb = defaultdict(list)
for f in filas: pb[resumen(f)['barrio']].append(f)
barrios, otros = [], []
for b, fs in sorted(pb.items()):
    if len(fs) >= 5: barrios.append({'barrio': b, 'inmuebles': len(fs), 'por_nivel': pn(fs)})
    else: otros += fs
if otros: barrios.append({'barrio': 'otros', 'inmuebles': len(otros), 'por_nivel': pn(otros)})
w('publico-barrios.json', {'inmuebles': len(filas), 'personas_expuestas': pers, 'por_nivel': pn(filas), 'por_barrio': barrios})
w('alertas.json', [
  {'id_notificacion': 2, 'id_zona': 'ZI-04', 'titulo': 'Alerta por lluvia', 'mensaje': 'MOCK · La lluvia supera el umbral de la zona. Aléjese del cauce.', 'creado_en': '2026-09-14T16:00:00-05:00'},
  {'id_notificacion': 1, 'id_zona': 'ZI-01', 'titulo': 'Aviso preventivo', 'mensaje': 'MOCK · Se esperan lluvias fuertes esta tarde.', 'creado_en': '2026-09-14T12:00:00-05:00'}])
json.dump(geo, open(os.path.join(out, 'mapa-zonas.geojson'), 'w', encoding='utf-8'), ensure_ascii=False)
def pt(lon, lat, props): return {'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [lon, lat]}, 'properties': props}
w('mapa-inmuebles.geojson', {'type': 'FeatureCollection', 'features': [pt(f['lon'], f['lat'], {
   'id_inmueble': f['r']['id_inmueble'], 'puntaje': f['p'], 'nivel': nivel(f['p']), 'tipo_amenaza': f['r']['tipo_amenaza'],
   'id_zona': f['r']['id_zona'], 'alerta_construccion_nueva': f['nueva']}) for f in muestra]})
w('mapa-estaciones.geojson', {'type': 'FeatureCollection', 'features': [pt(fnum(e['longitud']), fnum(e['latitud']), {
   'id_estacion': e['id_estacion'], 'nombre': e['nombre'], 'zonas_cubiertas': [s.strip() for s in e['zonas_cubiertas'].split(',')],
   'lluvia_ultima_hora_mm': 0}) for e in rd('estaciones_lluvia.csv')]})
zi = {z['id_zona']: z for z in zonas}
feats = []
for f in geo['features']:
    p = f['properties']
    if p.get('elemento') != 'zona': continue
    z = zi[p['id_zona']]
    pred = max(NIV, key=lambda n: z['por_nivel'][n]) if z['inmuebles'] else None
    feats.append({'type': 'Feature', 'geometry': f['geometry'], 'properties': {'id_zona': z['id_zona'], 'nombre_zona': z['nombre_zona'],
      'tipo_amenaza': z['tipo_amenaza'], 'inmuebles': z['inmuebles'], 'puntaje_promedio': z['puntaje_promedio'], 'nivel_predominante': pred}})
w('mapa-publico.geojson', {'type': 'FeatureCollection', 'features': feats})
# extras para el cliente
w('login.json', {'token': 'mock-token', 'usuario': {'id': 2, 'nombre': 'Riesgo (demo)', 'rol': 'funcionario'}})
w('yo.json', {'id': 2, 'email': 'riesgo@territorio.demo', 'nombre': 'Riesgo (demo)', 'rol': 'funcionario', 'id_hogar': None, 'zonas': [], 'acepta_notificaciones': False})
zi1 = zi['ZI-01']; f7 = next((f for f in filas if any(h['id_hogar'] == 'HOG-00007' for h in hog[f['r']['id_inmueble']])), filas[0])
w('mi-hogar.json', {'nivel': nivel(f7['p']), 'puntaje': f7['p'], 'explicacion': f7['ex'],
   'que_hacer': ['MOCK · Tenga lista una maleta de emergencia.', 'MOCK · Si llueve fuerte, aléjese del cauce.', 'MOCK · Línea de emergencias: 123.'], 'zona': zi1})
w('usuarios.json', {'datos': [
  {'id': 1, 'email': 'admin@territorio.demo', 'nombre': 'Admin', 'rol': 'admin', 'id_hogar': None, 'zonas': [], 'acepta_notificaciones': False, 'activo': True, 'creado_en': '2026-12-09T00:00:00Z'},
  {'id': 2, 'email': 'riesgo@territorio.demo', 'nombre': 'Riesgo', 'rol': 'funcionario', 'id_hogar': None, 'zonas': [], 'acepta_notificaciones': False, 'activo': True, 'creado_en': '2026-12-09T00:00:00Z'}],
  'total': 2, 'pagina': 1, 'por_pagina': 50})
w('notificaciones.json', [{'id_notificacion': 2, 'tipo': 'zona', 'canal': 'push', 'id_zona': 'ZI-04', 'id_hogar': None, 'motivo': 'lluvia_sobre_umbral',
   'titulo': 'Alerta por lluvia', 'mensaje': 'MOCK · La lluvia supera el umbral de la zona.', 'estado': 'enviada', 'creado_en': '2026-09-14T16:00:00-05:00'}])
print(len(filas), 'inmuebles;', len(zonas), 'zonas;', pn(filas))
# geojson.ts: los .geojson como módulos TS, para que el cliente los importe igual en Next.js y en Expo
with open(os.path.join(out, 'geojson.ts'), 'w', encoding='utf-8') as g:
    g.write('// Generado por packages/shared/scripts/generar_mocks.py. No editar a mano.\n')
    g.write("import type { FeatureCollection, HexagonosFeatureCollection } from '../src/tipos.js';\n\n")
    for nombre, var in [('mapa-zonas', 'mapaZonas'), ('mapa-inmuebles', 'mapaInmuebles'), ('mapa-estaciones', 'mapaEstaciones'), ('mapa-publico', 'mapaPublico')]:
        d = json.load(open(os.path.join(out, nombre + '.geojson'), encoding='utf-8'))
        g.write(f'export const {var} = {json.dumps(d, ensure_ascii=False)} as FeatureCollection;\n\n')
    # mapa-hexagonos.geojson se escribe a mano (celdas H3 res 8, ver docs/sdd/cambios/2026-12-09-1605-sergio-hexagonos-h3.md)
    d = json.load(open(os.path.join(out, 'mapa-hexagonos.geojson'), encoding='utf-8'))
    g.write(f'export const mapaHexagonos = {json.dumps(d, ensure_ascii=False)} as HexagonosFeatureCollection;\n')
