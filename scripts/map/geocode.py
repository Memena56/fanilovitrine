"""Find a map position for each faritra with OpenStreetMap Nominatim, searching only
near its diocese seat (many place names repeat across Madagascar). 1 request/second."""
import json, time, urllib.parse, urllib.request

SEATS = {  # diocese seats, from src/app/features/dioceses-map/dioceses-map.component.ts
 "Antsiranana": [-12.279, 49.299], "Ambanja": [-13.683, 48.433], "Mahajanga": [-15.716, 46.323],
 "Port-Bergé": [-14.900, 47.833], "Fenoarivo Atsinanana": [-17.051, 49.419], "Toamasina": [-18.149, 49.402],
 "Moramanga": [-18.920, 48.234], "Ambatondrazaka": [-17.833, 48.417], "Antananarivo": [-18.879, 47.507],
 "Miarinarivo": [-18.833, 46.516], "Tsiroanomandidy": [-18.766, 46.033], "Maintirano": [-18.066, 44.017],
 "Antsirabe": [-19.866, 47.033], "Ambositra": [-20.233, 47.083], "Fianarantsoa": [-21.433, 47.083],
 "Ihosy": [-22.400, 46.150], "Farafangana": [-22.833, 47.833], "Mananjary": [-21.213, 48.350],
 "Toliara": [-23.350, 43.666], "Morombe": [-21.716, 43.333], "Morondava": [-20.283, 44.283],
 "Taolagnaro": [-25.033, 46.983],
}
data = json.load(open('clean.json'))
cache = {}
try: cache = json.load(open('geocache.json'))
except FileNotFoundError: pass

def search(q, lat, lng, r):
    vb = f"{lng-r},{lat+r},{lng+r},{lat-r}"
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(
        {'q': q, 'format': 'jsonv2', 'countrycodes': 'mg', 'viewbox': vb, 'bounded': 1, 'limit': 1})
    req = urllib.request.Request(url, headers={'User-Agent': 'diocese-map-builder/1.0'})
    time.sleep(1.1)
    res = json.load(urllib.request.urlopen(req, timeout=30))
    return res[0] if res else None

for d in data:
    lat, lng = SEATS[d['name']]
    r = 0.35 if d['name'] == 'Antananarivo' else 2.2
    for f in d['faritra']:
        if not f['pin']: f['pin'] = None; continue
        ck = d['name'] + '|' + f['name']
        if ck not in cache:
            hit = search(f['name'], lat, lng, r)
            if not hit and d['name'] == 'Antananarivo':
                hit = search(f['name'], lat, lng, 0.9)
            cache[ck] = [round(float(hit['lat']), 4), round(float(hit['lon']), 4), hit.get('display_name', '')[:80]] if hit else None
            json.dump(cache, open('geocache.json', 'w'), ensure_ascii=False, indent=1)
        c = cache[ck]
        f['pin'] = c[:2] if c else None
        print(f"{d['name']:22} {f['name']:22} -> {c}")
    d['seat'] = [lat, lng]
names = {d['name'] for d in data}
for n, s in SEATS.items():
    if n not in names: data.append({'name': n, 'seat': s, 'faritra': [], 'otherFivondronana': []})
json.dump(data, open('located.json', 'w'), ensure_ascii=False, indent=1)
