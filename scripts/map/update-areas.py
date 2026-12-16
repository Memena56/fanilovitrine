"""After fanilo-dioceses.json changes: mark the districts that contain a faritra pin of
their own diocese (purple on the maps), report pins outside their diocese, and rebuild the
home page map (madagascar-home.json: shapes, pins and totals).

Usage: python3 -I scripts/map/update-areas.py
"""
import json, math

D = 'src/assets/map/'
data = json.load(open(D + 'fanilo-dioceses.json', encoding='utf-8'))
districts = json.load(open(D + 'districts.json'))

def in_ring(x, y, ring):
    c = False
    for i in range(len(ring)):
        x1, y1 = ring[i]; x2, y2 = ring[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def district_of(lat, lng):
    for f in districts['features']:
        for poly in f['geometry']['coordinates']:
            if in_ring(lng, lat, poly[0]) and not any(in_ring(lng, lat, h) for h in poly[1:]):
                return f['properties']
    # Coastal towns can fall just outside the simplified coastline: use the nearest district.
    best = min(((min((px - lng) ** 2 + (py - lat) ** 2 for poly in f['geometry']['coordinates'] for px, py in poly[0]), f)
                for f in districts['features']), key=lambda t: t[0])
    return best[1]['properties'] if best[0] < 0.05 ** 2 else None

fanilo = set()
for d in data:
    for f in d['faritra']:
        if 'pin' not in f: continue
        p = district_of(*f['pin'])
        if not p:
            print(f'! {d["name"]} / {f["name"]}: pin is outside every district'); continue
        if p['diocese'] == d['name']:
            fanilo.add(p['district'])
        else:
            print(f'! {d["name"]} / {f["name"]}: pin is in {p["district"]}, which the draft gives to {p["diocese"]}')
for f in districts['features']:
    f['properties']['fanilo'] = f['properties']['district'] in fanilo
json.dump(districts, open(D + 'districts.json', 'w'), separators=(',', ':'))
print('districts with Fanilo:', len(fanilo))

# --- home page map ---
home = json.load(open(D + 'madagascar-home.json', encoding='utf-8'))
minx, maxy = 43.15, -11.9
C = math.cos(math.radians(19)); K = 60
P = lambda lon, lat: (round((lon - minx) * C * K, 1), round((maxy - lat) * K, 1))

def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        dd = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if L else math.hypot(x - x1, y - y1)
        if dd > best: best, idx = dd, i
    if best <= tol: return [pts[0], pts[-1]]
    return dp(pts[:idx + 1], tol)[:-1] + dp(pts[idx:], tol)

def ring_simplify(r, tol):
    h = len(r) // 2  # closed ring: two halves, so start == end does not collapse it
    return dp(r[:h + 1], tol)[:-1] + dp(r[h:], tol)

land, fan = [], []
for f in districts['features']:
    for poly in f['geometry']['coordinates']:
        r = ring_simplify([P(*p) for p in poly[0]], 0.9)
        if len(r) < 4: continue
        (fan if f['properties']['fanilo'] else land).append('M' + 'L'.join(f'{x} {y}' for x, y in r) + 'Z')
home['land'] = ''.join(land); home['fanilo'] = ''.join(fan)
home['dioceses'] = [dict(zip(('x', 'y'), P(d['seat'][1], d['seat'][0])), name=d['name'], faritra=len(d['faritra']))
                    for d in data]
home['totals'] = {'dioceses': len(data), 'faritra': sum(len(d['faritra']) for d in data),
                  'fivondronana': sum(len(f['fivondronana']) for d in data for f in d['faritra'])
                                  + sum(len(d['otherFivondronana']) for d in data)}
json.dump(home, open(D + 'madagascar-home.json', 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
print('home totals:', home['totals'])
