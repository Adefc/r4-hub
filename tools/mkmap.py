# Bangun SVG peta 3 teritori R4 (Natural Earth 50m, domain publik) untuk latar login.
import json, math, sys
NE = sys.argv[1]
W0, E0, S0, N0 = 104.5, 124.0, -10.8, 7.5   # bbox (diperkecil/zoom out, 25 Des)
SC = 40.0                                   # px per derajat
if len(sys.argv) > 2 and sys.argv[2] == 'wide':  # versi laptop: seluruh Indonesia, rasio ~2:1 (Adee 27 Des)
    W0, E0, S0, N0, SC = 93.5, 141.5, -14.0, 10.5, 20.0
def P(lon, lat): return ((lon - W0) * SC, (N0 - lat) * SC)
def dp(pts, eps):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
    i, dm = 0, 0
    for k in range(1, len(pts) - 1):
        x, y = pts[k]; d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L
        if d > dm: i, dm = k, d
    if dm > eps: return dp(pts[:i + 1], eps)[:-1] + dp(pts[i:], eps)
    return [pts[0], pts[-1]]
def area(r): return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2
def rings(geom):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    for poly in polys:
        for ring in poly[:1]:
            yield ring
def path(geoms, eps=1.1, minA=30):
    out = []
    for g in geoms:
        for ring in rings(g):
            if not any(W0 - 2 < x < E0 + 2 and S0 - 2 < y < N0 + 2 for x, y in ring): continue
            # jepit ke kotak sedikit di luar layar, supaya daratan besar (mis. Asia) tidak ikut seluruhnya
            pts = [P(min(max(x, W0 - 1), E0 + 1), min(max(y, S0 - 1), N0 + 1)) for x, y in ring]
            if area(pts) < minA: continue
            m = len(pts) // 2   # cincin tertutup: sederhanakan dua paruh supaya ujungnya tidak sama
            pts = dp(pts[:m + 1], eps)[:-1] + dp(pts[m:], eps)
            if len(pts) < 4: continue
            out.append('M' + 'L'.join('%d %d' % (round(x), round(y)) for x, y in pts[:-1]) + 'Z')
    return ''.join(out)
adm = json.load(open(NE + '/adm1.geojson'))['features']
land = json.load(open(NE + '/land.geojson'))['features']
G = lambda names: [f['geometry'] for f in adm if f['properties'].get('admin') == 'Indonesia' and f['properties'].get('name') in names]
kal = G({'Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara'})
jat = G({'Jawa Timur'}); bal = G({'Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur'})  # Bali Nusra s/d Kupang (Adee 26 Des)
ctx = path([f['geometry'] for f in land], 1.5, 40)
w, h = round((E0 - W0) * SC), round((N0 - S0) * SC)
lab = lambda lon, lat, t, a='middle': '<text x="%d" y="%d" text-anchor="%s">%s</text>' % (*map(round, P(lon, lat)), a, t)
dot = lambda lon, lat: '<circle cx="%d" cy="%d" r="4"/>' % tuple(map(round, P(lon, lat)))
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" aria-hidden="true">' % (w, h) +
  '<path class="c" d="%s"/>' % ctx +
  '<path class="k" d="%s"/>' % path(kal, 1.3, 20) + '<path class="j" d="%s"/>' % path(jat, 0.8, 4) + '<path class="b" d="%s"/>' % path(bal, 0.5, 2) +
  '<g class="d">' + dot(114.59, -3.32) + dot(112.75, -7.25) + dot(115.22, -8.65) + '</g></svg>')  # tanpa label (Adee, 25 Des)
print(svg)
