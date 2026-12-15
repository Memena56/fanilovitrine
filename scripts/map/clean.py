"""Clean the diocese / faritra / fivondronana list from lisitra_mpanabe.xlsx.
Every change is logged so the user can check it."""
import json, re, unicodedata, collections

h = json.load(open('hier.json'))
log = []

def key(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def nice(s):
    """Fix ALL-CAPS / all-lowercase names; keep mixed-case names as typed."""
    if s.isupper() or s.islower():
        small = {'de', 'du', 'la', 'le', 'et', 'des', "d'", 'sur', 'ny', "n'i", 'i'}
        out = []
        for i, w in enumerate(s.lower().split(' ')):
            out.append(w if (i and w in small) else w[:1].upper() + w[1:])
        return ' '.join(out)
    return s

# Faritra names that are not places (teams / roles / codes): dropped from the map.
NOT_PLACES = {'ekifa', 'ekifa va', 'ekivemo afo', 'ekivemo fifandraisana', 'ekivemo ha', 'ekivemo ta',
              'ekivemo va', 'ekivemo vona iray', 'ekipa vikaria', 'filoha vikaria', 'fifa itaosy',
              'diego01', 'secteur nord'}
# Same faritra written differently -> one name.
SAME = {
    'imerinafovoanay': 'Imerinafovoany',
    'imeritsiatosika': 'Imerintsiatosika', 'imeritsitosika': 'Imerintsiatosika',
    'farahovitra': 'Faravohitra',
    'ma': 'Mahamasina',
    'diego': 'Antsiranana',
    'ambositra ville': 'Ambositra',
    'andrepamaky': 'Andriampamaky',
    'ne': 'Maherivaratra',
}
# Faritra that are sectors, not a single place: listed, but no pin.
NO_PIN = {'atsimo', 'avaratra', 'anosy'}

TANA_PREFIX = 'Antananarivo'
dioceses = collections.OrderedDict()

def add(dio, vik, far, fivs):
    d = dioceses.setdefault(dio, {'faritra': collections.OrderedDict(), 'other': set()})
    if far is None:
        d['other'].update(fivs); return
    k = (vik, key(far))
    f = d['faritra'].setdefault(k, {'name': far, 'vikaria': vik, 'fiv': set()})
    f['fiv'].update(fivs)

generic_tana = []
for dio, fs in h.items():
    if dio == 'Foibe':
        log.append('"Foibe" (headquarters) is not a diocese: left off the map.'); continue
    vik = None
    real = dio
    if dio.startswith(TANA_PREFIX):
        real = 'Antananarivo'
        vik = dio[len('Antananarivo Vikaria '):] if 'Vikaria' in dio else None
    for far, fivs in fs.items():
        fivs = [nice(re.sub(r'\s+', ' ', v)) for v in fivs]
        if not far:
            add(real, vik, None, fivs); continue
        k = key(far)
        if k in NOT_PLACES:
            log.append(f'{dio}: "{far}" looks like a team or code, not a place: left off the map'
                       + (f' (its fivondronana {", ".join(fivs)} listed under the diocese)' if fivs else '') + '.')
            if fivs: add(real, vik, None, fivs)
            continue
        m = re.match(r'(?i)fivma\s+(.*)', far)
        if m:
            log.append(f'{dio}: "{far}" -> faritra "{nice(m.group(1))}".'); far = m.group(1); k = key(far)
        if k in SAME:
            log.append(f'{dio}: "{far}" treated as "{SAME[k]}".'); far = SAME[k]
        far = nice(far)
        if real == 'Antananarivo' and vik is None:
            generic_tana.append((far, fivs)); continue
        add(real, vik, far, fivs)

# "Antananarivo" rows without a vikaria: put each faritra in the vikaria that already has it.
tana = dioceses['Antananarivo']['faritra']
for far, fivs in generic_tana:
    homes = [k for k in tana if k[1] == key(far)]
    if homes:
        tana[homes[0]]['fiv'].update(fivs)
    else:
        log.append(f'Antananarivo: "{far}" has no vikaria in the list: shown under "Hafa".')
        add('Antananarivo', 'Hafa', far, fivs)

def dedupe(names):
    """Merge spellings that differ only by case/accents, and names that are the start of a longer one."""
    by = {}
    for n in sorted(names, key=lambda s: (-len(s), s)):
        k = key(n)
        if k in by: continue
        longer = next((kk for kk in by if kk.startswith(k + ' ') or (kk.startswith(k) and len(kk) - len(k) <= 2)), None)
        if longer:
            log.append(f'Fivondronana "{n}" treated as "{by[longer]}".'); continue
        by[k] = n
    return sorted(by.values(), key=key)

out = []
for name, d in dioceses.items():
    far = []
    for f in d['faritra'].values():
        far.append({'name': f['name'], 'vikaria': f['vikaria'], 'fivondronana': dedupe(f['fiv']),
                    'pin': key(f['name']) not in NO_PIN})
    far.sort(key=lambda f: ((f['vikaria'] or ''), key(f['name'])))
    out.append({'name': name, 'faritra': far, 'otherFivondronana': dedupe(d['other'])})

json.dump(out, open('clean.json', 'w'), ensure_ascii=False, indent=1)
open('clean-log.txt', 'w').write('\n'.join(dict.fromkeys(log)))
for d in out:
    print(d['name'], '|', ', '.join(f"{f['name']}{'['+f['vikaria']+']' if f['vikaria'] else ''}({len(f['fivondronana'])})" for f in d['faritra']),
          '| other:', len(d['otherFivondronana']))
print(len(log), 'log lines')
