"""Rebuild src/assets/map/fanilo-dioceses.json from a nested list:

* Diocese
   * Name (fivondronana)     <- independent fivondronana (same level as faritra)
   * Faritra
      * Fivondronana

Dioceses in the list are replaced entirely; the others are kept. Names are kept as
written, except ALL-CAPS names (shown in normal case) and a few entries that are not
places or groups (logged). Pins already placed are reused; new faritra are searched on
OpenStreetMap near their diocese seat.

Usage: python3 -I scripts/map/from-list.py <list.txt> <log.txt>
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request

DATA = 'src/assets/map/fanilo-dioceses.json'
list_file, log_file = sys.argv[1], sys.argv[2]
log = []

def key(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def nice(s):
    s = re.sub(r'\s+', ' ', s.replace('_', ' ')).strip()
    if s.isupper() and len(s) > 3:  # keep short codes like NE
        small = {'de', 'du', 'la', 'le', 'et', 'des', 'sur'}
        s = ' '.join(w if (i and w in small) else w[:1].upper() + w[1:]
                     for i, w in enumerate(s.lower().split(' ')))
    return s

# Faritra that are teams or codes and have no fivondronana: not shown.
NOT_SHOWN = {'fifa itaosy', 'filoha vikaria', 'diego01', 'secteur nord'}
# Entries that are clearly not fivondronana names.
NOT_FIV = {'ashley kutcher love you from a distance'}
# Faritra that are areas or sectors, not one place: listed without a pin.
NO_PIN = {('Fianarantsoa', 'atsimo'), ('Fianarantsoa', 'avaratra'), ('Taolagnaro', 'anosy'),
          ('Ambanja', 'diana'), ('Antananarivo', 'avaratra'),
          ('Ambositra', 'isotry'), ('Ambositra', 'mahamasina'),
          ('Miarinarivo', 'ankazofotsy'), ('Miarinarivo', 'antsahatanteraka')}  # no clear match near Miarinarivo
# Same place as a pin that already exists (diocese, faritra key) -> faritra key with a pin.
SAME_PLACE = {('Antsiranana', 'diego'): 'antsiranana', ('Antsiranana', 'diego i'): 'antsiranana',
              ('Antsiranana', 'diego suarez'): 'antsiranana', ('Ambositra', 'ambositra ville'): 'ambositra',
              ('Taolagnaro', 'amboasary atsimo'): 'amboasary', ('Ambanja', 'ne'): 'maherivaratra'}
FIXED_PINS = {('Antananarivo', 'itaosy'): [-18.9181, 47.4708], ('Antsiranana', 'antalaha'): [-14.9012, 50.281],
              ('Ambanja', 'ne'): [-13.5051, 48.6631],  # Maherivaratra
              ('Taolagnaro', 'amboasary atsimo'): [-25.0359, 46.3853]}

# --- parse the list ---
parsed, cur, far = {}, None, None
for line in open(list_file, encoding='utf-8'):
    if not line.strip(): continue
    depth = (len(line) - len(line.lstrip(' '))) // 3
    text = line.strip().lstrip('*').strip()
    if depth == 0:
        cur = parsed.setdefault(text, {'faritra': [], 'independent': []}); far = None
    elif depth == 1:
        m = re.match(r'(.*)\((?i:fivondronana)\)\s*$', text)
        if m:
            cur['independent'].append(m.group(1).strip()); far = None
        else:
            far = {'name': text, 'fivondronana': []}; cur['faritra'].append(far)
    else:
        far['fivondronana'].append(text)

def clean_fivs(names, where):
    out, seen = [], set()
    for n in names:
        k = key(n)
        if k in NOT_FIV:
            log.append(f'{where}: "{n}" is not a fivondronana name, so it is not shown.'); continue
        if k in seen: continue
        seen.add(k); out.append(nice(n))
    return sorted(out, key=key)

# --- existing pins, to reuse ---
old = json.load(open(DATA, encoding='utf-8'))
seats = {d['name']: d['seat'] for d in old}
old_pins = {(d['name'], key(f['name'])): f['pin'] for d in old for f in d['faritra'] if f.get('pin')}

def search(q, lat, lng, r):
    vb = f"{lng-r},{lat+r},{lng+r},{lat-r}"
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(
        {'q': q, 'format': 'jsonv2', 'countrycodes': 'mg', 'viewbox': vb, 'bounded': 1, 'limit': 1})
    time.sleep(1.1)
    res = json.load(urllib.request.urlopen(urllib.request.Request(
        url, headers={'User-Agent': 'diocese-map-builder/1.0'}), timeout=30))
    return [round(float(res[0]['lat']), 4), round(float(res[0]['lon']), 4)] if res else None

new = []
for d in old:
    name = d['name']
    if name not in parsed:
        new.append(d); continue
    src = parsed[name]
    fars = []
    for f in src['faritra']:
        k = key(f['name'])
        if k in NOT_SHOWN and not f['fivondronana']:
            log.append(f'{name}: faritra "{f["name"]}" is a team or code with no fivondronana, so it is not shown.')
            continue
        pin = None
        if (name, k) in NO_PIN:
            pass
        elif (name, k) in FIXED_PINS:
            pin = FIXED_PINS[(name, k)]
        elif (name, k) in SAME_PLACE:
            pin = old_pins.get((name, SAME_PLACE[(name, k)]))
        elif (name, k) in old_pins:
            pin = old_pins[(name, k)]
        else:
            lat, lng = seats[name]
            r = 0.35 if name == 'Antananarivo' else 2.2
            pin = search(nice(f['name']), lat, lng, r)
            log.append(f'{name}: new faritra "{nice(f["name"])}" ' +
                       (f'placed at {pin[0]}, {pin[1]} (OpenStreetMap).' if pin else 'not found on OpenStreetMap: listed without a pin.'))
        item = {'name': nice(f['name']), 'fivondronana': clean_fivs(f['fivondronana'], f'{name} / {f["name"]}')}
        if pin: item['pin'] = pin
        fars.append(item)
    fars.sort(key=lambda f: key(f['name']))
    new.append({'name': name, 'seat': d['seat'], 'faritra': fars,
                'otherFivondronana': clean_fivs(src['independent'], f'{name} (independent)')})

missing = set(parsed) - {d['name'] for d in old}
if missing: raise SystemExit(f'Unknown diocese name(s): {missing}')

json.dump(new, open(DATA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(log_file, 'w', encoding='utf-8').write('\n'.join(log) + '\n')
for d in new:
    print(f"{d['name']:22} faritra {len(d['faritra']):3}  fivondronana {sum(len(f['fivondronana']) for f in d['faritra']):3}  independent {len(d['otherFivondronana']):2}  no pin: {[f['name'] for f in d['faritra'] if 'pin' not in f]}")
print('\n'.join(log))
