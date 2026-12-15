"""Make the district borders light enough for the web without opening gaps between neighbours:
coordinates are snapped to a 0.001 degree grid, rings are cut where the neighbour changes,
each shared piece is simplified once (same result on both sides), and the diocese borders are
the pieces whose two sides belong to different dioceses (or the coast)."""
import json, math, collections

Q = 1000  # 0.001 degree grid (~110 m)
TOL = 0.006  # simplification tolerance in degrees (~650 m), invisible at country zoom

g = json.load(open('geo/tagged.geojson'))
feats = g['features']

def q(p): return (round(p[0] * Q), round(p[1] * Q))

rings = []  # (feature index, polygon index, ring index, points)
for fi, f in enumerate(feats):
    geom = f['geometry']
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    for pi, poly in enumerate(polys):
        for ri, ring in enumerate(poly):
            pts = []
            for p in ring:
                t = q(p)
                if not pts or pts[-1] != t: pts.append(t)
            if len(pts) > 1 and pts[0] == pts[-1]: pts.pop()
            if len(pts) >= 3: rings.append((fi, pi, ri, pts))

# which features use each edge
edge_users = collections.defaultdict(set)
for fi, pi, ri, pts in rings:
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        edge_users[frozenset((a, b))].add(fi)

def users(a, b): return frozenset(edge_users[frozenset((a, b))])

def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1e-12
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L if (dx or dy) else math.hypot(x - x1, y - y1)
        if d > best: best, idx = d, i
    if best <= tol: return [pts[0], pts[-1]]
    return dp(pts[:idx + 1], tol)[:-1] + dp(pts[idx:], tol)

cache = {}
def simplify_chain(chain):
    k = tuple(chain)
    rk = tuple(reversed(chain))
    canon, rev = (k, False) if k <= rk else (rk, True)
    if canon not in cache:
        cache[canon] = dp(list(canon), TOL * Q)
    out = cache[canon]
    return list(reversed(out)) if rev else out

border_lines = []  # diocese borders + coast
seen_chains = set()
dio = [f['properties']['diocese'] for f in feats]

new_geoms = collections.defaultdict(lambda: collections.defaultdict(dict))
for fi, pi, ri, pts in rings:
    n = len(pts)
    us = [users(pts[i], pts[(i + 1) % n]) for i in range(n)]
    cuts = [i for i in range(n) if us[i] != us[i - 1]]
    if not cuts:  # whole ring has one neighbour set (island): keep a few points
        simp = dp(pts + [pts[0]], TOL * Q)
        if len(simp) < 4: simp = pts[::max(1, n // 6)] + [pts[0]]
        ring = simp
        chains = [(pts + [pts[0]], us[0])]
    else:
        ring = []
        chains = []
        for j, c in enumerate(cuts):
            e = cuts[(j + 1) % len(cuts)]
            idxs = list(range(c, e + 1)) if e > c else list(range(c, n)) + list(range(0, e + 1))
            chain = [pts[i % n] for i in idxs]
            chains.append((chain, us[c]))
            s = simplify_chain(chain)
            ring.extend(s[:-1])
        ring.append(ring[0])
    for chain, u in chains:
        sides = {dio[x] for x in u}
        if len(u) == 1 or len(sides) > 1:  # coast or border between two dioceses
            key = frozenset((tuple(chain[0]), tuple(chain[-1]), len(chain)))
            if key in seen_chains: continue
            seen_chains.add(key)
            s = simplify_chain(chain) if len(chain) > 2 else chain
            border_lines.append([[x / Q, y / Q] for x, y in s])
    if len(ring) >= 4:
        new_geoms[fi][pi][ri] = [[x / Q, y / Q] for x, y in ring]

out_feats = []
for fi, f in enumerate(feats):
    polys = []
    for pi in sorted(new_geoms[fi]):
        rs = new_geoms[fi][pi]
        if 0 in rs: polys.append([rs[ri] for ri in sorted(rs)])
    out_feats.append({'type': 'Feature', 'properties': f['properties'],
                      'geometry': {'type': 'MultiPolygon', 'coordinates': polys}})

json.dump({'type': 'FeatureCollection', 'features': out_feats}, open('geo/districts.json', 'w'), separators=(',', ':'))
json.dump({'type': 'Feature', 'properties': {}, 'geometry': {'type': 'MultiLineString', 'coordinates': border_lines}},
          open('geo/diocese-borders.json', 'w'), separators=(',', ':'))
pts_before = sum(len(r[3]) for r in rings)
pts_after = sum(len(r) for f in out_feats for p in f['geometry']['coordinates'] for r in p)
print('points', pts_before, '->', pts_after, '| border lines', len(border_lines))
