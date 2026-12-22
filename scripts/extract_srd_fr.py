"""
Génère src/data/srd-spells.json à partir du SRD 5.2.1 officiel en français (CC-BY-4.0).

Usage :
  pip install pymupdf
  python3 scripts/extract_srd_fr.py FR_SRD_CC_v5.2.1.pdf spells-xphb.json

- FR_SRD_CC_v5.2.1.pdf : https://media.dndbeyond.com/compendium-images/srd/5.2/FR_SRD_CC_v5.2.1.pdf
- spells-xphb.json : https://github.com/bankenichi/srd-5.2.1 (data/spells), SRD 5.2.1 anglais structuré,
  utilisé seulement pour associer chaque sort à son nom anglais (identifiants stables, recherche bilingue).

Le texte des sorts est lu dans le PDF (pages 114 à 186) à partir des polices :
nom en GillSans-SemiBold 12, en-tête en Cambria-Italic, champs en GillSans, corps en Cambria.
"""
import collections, json, re, sys
from pathlib import Path
import pymupdf

PDF, EN_JSON = sys.argv[1], sys.argv[2]
OUT = Path(__file__).resolve().parent.parent / 'src' / 'data' / 'srd-spells.json'

# ---------- 1. Lecture des lignes du PDF ----------
d = pymupdf.open(PDF)
L = []
for pi in range(len(d)):
    blocks = d[pi].get_text('dict')['blocks']
    # Ordre de lecture : colonne de gauche puis colonne de droite
    # (l'ordre interne du PDF n'est pas toujours celui-là).
    order = sorted(range(len(blocks)), key=lambda i: (blocks[i]['bbox'][0] >= 290, i))
    for bi in order:
        b = blocks[bi]
        for l in b.get('lines', []):
            spans = [s for s in l['spans'] if s['text']]
            if spans:
                L.append({'p': pi, 'b': bi, 'x': round(l['bbox'][0]), 'y': round(l['bbox'][1]),
                          'spans': [[s['font'], round(s['size'], 1), s['text']] for s in spans]})

# ---------- 2. Découpage des sorts ----------
FIRST_PAGE, LAST_PAGE = 113, 185

SCHOOLS = {'abjuration': 'abj', 'invocation': 'inv', 'divination': 'div', 'enchantement': 'enc',
           'évocation': 'evo', 'illusion': 'ill', 'nécromancie': 'nec', 'transmutation': 'tra'}
CLASSES = {'Barde': 'barde', 'Clerc': 'clerc', 'Druide': 'druide', 'Paladin': 'paladin', 'Rôdeur': 'rodeur',
           'Ensorceleur': 'ensorceleur', 'Occultiste': 'occultiste', 'Magicien': 'magicien'}
KEEP_HYPHEN = {'être', 'ci', 'là', 'même', 'mêmes', 'dessus', 'dessous', 'delà', 'vous', 'il', 'elle', 'ils', 'elles',
               'on', 'le', 'la', 'les', 't', 'y', 'en', 'uns', 'unes', 'moi', 'toi', 'lui', 'eux', 'nous', 'je', 'tu', 'dire', 'champ', 'vivant', 'vivants', 'vivante', 'vivantes', 'plan', 'plans', 'monde', 'mondes', 'dieu', 'dieux', 'faire'}

def text(l):
    return ''.join(s[2] for s in l['spans'])

def norm(s):
    s = s.replace('\xa0', ' ').replace('\u202f', ' ')
    return re.sub(r'\s+', ' ', s).strip()

def join(a, b):
    a = a.rstrip()
    b = b.lstrip()
    if not a: return b
    m = re.search(r'(\w+)-$', a)
    if m and b and b[0].islower():
        nxt = re.match(r'[\wÀ-ÿ’\']+', b)
        word = nxt.group(0) if nxt else ''
        if word.lower() in KEEP_HYPHEN or a[-2] == 'à' or m.group(1).lower() in ('au', 'ci', 'là', 'c', 'mi'):
            return a + b
        return a[:-1] + b
    return a + ' ' + b

lines = [l for l in L if FIRST_PAGE <= l['p'] <= LAST_PAGE and l['y'] < 735]
is_head = lambda l: l['spans'][0][0] == 'GillSans-SemiBold' and l['spans'][0][1] == 12.0
starts = [i for i, l in enumerate(lines) if is_head(l) and i + 1 < len(lines) and 'Italic' in lines[i + 1]['spans'][0][0]]
# Fin du dernier sort : fin de la page LAST_PAGE
starts.append(len(lines))

def col_left(l):
    return 63 if l['x'] < 290 else 313

def parse_table(tl):
    """tl : lignes d'une table (légende éventuelle exclue). Les cellules = blocs."""
    cells = {}
    for l in tl:
        key = (l['p'], l['b'], round(l['x'] / 12))
        c = cells.setdefault(key, {'x': l['x'], 'y': l['y'], 'p': l['p'], 'side': l['x'] >= 290, 't': '', 'head': l['spans'][0][1] == 9.2})
        c['t'] = join(c['t'], norm(text(l)))
    cs = sorted(cells.values(), key=lambda c: (c['p'], c['side'], c['y'], c['x']))
    rows = []
    for c in cs:
        if rows and (rows[-1]['p'], rows[-1]['side']) == (c['p'], c['side']) and abs(rows[-1]['y'] - c['y']) <= 4:
            rows[-1]['cells'].append(c)
        else:
            rows.append({'y': c['y'], 'p': c['p'], 'side': c['side'], 'cells': [c]})
    out = [[c['t'] for c in sorted(r['cells'], key=lambda c: c['x'])] for r in rows]
    head = out[0] if rows and all(c['head'] for c in rows[0]['cells']) else []
    # En-têtes répétés (table coupée sur deux colonnes) retirés
    body = [r for j, r in enumerate(out) if not (head and all(c['head'] for c in rows[j]['cells']) and r == head)]
    return head, body

ABIL = ['For', 'Dex', 'Con', 'Int', 'Sag', 'Cha']

def parse_statblock(ls):
    """Profil de créature : titre, type, caractéristiques en table, puis entrées titrées."""
    out = [{'h': norm(text(ls[0])), 'p': ''}]
    abil_txt = ''
    para = None
    def flush_p():
        nonlocal para
        if para:
            para.pop('open', None)
            out.append(para)
        para = None
    for l in ls[1:]:
        f0, s0 = l['spans'][0][0], l['spans'][0][1]
        t = norm(text(l))
        if f0.startswith('GillSans') and s0 in (6.0, 9.8):
            abil_txt += ' ' + t
            continue
        if f0.startswith('GillSans') and s0 == 12.0:  # Traits / Actions / Réactions…
            flush_p()
            out.append({'h': t, 'p': ''})
            continue
        if 'Bold' in f0:
            h, rest = '', []
            for sp in l['spans']:
                if 'Bold' in sp[0] and not rest: h += sp[2]
                else: rest.append(sp[2])
            if para and para.get('open') and not para['p']:  # titre en gras sur deux lignes
                h = para['h'] + ' ' + norm(h)
                para = None
            flush_p()
            para = {'h': norm(h).rstrip('.').strip(), 'p': norm(''.join(rest)), 'open': not norm(h).endswith('.')}
        elif para is None:
            para = {'p': t}
        else:
            para['p'] = join(para['p'], t)
    flush_p()
    rows = re.findall(r'(For|Dex|Con|Int|Sag|Cha)\s*(\d+)\s*([+−-]\d+)\s*([+−-]\d+)', abil_txt.replace('\t', ' '))
    if len(rows) == 6:
        tbl = {'table': {'head': ['', 'Valeur', 'Mod.', 'JS'], 'rows': [list(r) for r in rows]}}
        out.insert(2, tbl)
    elif abil_txt.strip():
        raise SystemExit(f'Caractéristiques illisibles : {abil_txt}')
    return out

spells = []
for si in range(len(starts) - 1):
    chunk = lines[starts[si]:starts[si + 1]]
    name = norm(text(chunk[0]))
    i = 1
    header = ''
    while i < len(chunk) and 'Italic' in chunk[i]['spans'][0][0] and chunk[i]['spans'][0][1] >= 10:
        header = join(header, norm(text(chunk[i])))
        i += 1
    # Méta : Temps / Portée / Composantes / Durée (avec lignes de continuation)
    meta = {}
    cur = None
    while i < len(chunk):
        l = chunk[i]
        f = l['spans'][0][0]
        t = norm(text(l))
        m = re.match(r'(Temps d’incantation|Portée|Composantes|Durée) ?:(.*)', t)
        if m and f == 'GillSans-SemiBold':
            cur = m.group(1)
            meta[cur] = m.group(2).strip()
        elif f.startswith('GillSans') and cur and l['spans'][0][1] == 9.5 and not f.startswith('GillSans-SemiBold'):
            meta[cur] = join(meta[cur], t)
        else:
            break
        i += 1
    # En-tête : école, niveau, classes
    hm = re.match(r'(.+?) du (\d+)(?:er|e) niveau \((.+)\)', header)
    if hm:
        school, level, cls = hm.group(1), int(hm.group(2)), hm.group(3)
    else:
        hm = re.match(r'(.+?) mineure? \((.+)\)', header)
        if not hm: raise SystemExit(f'En-tête non reconnu : {name} / {header}')
        school, level, cls = hm.group(1), 0, hm.group(2)
    classes = [CLASSES[c.strip()] for c in cls.split(',')]
    time = meta['Temps d’incantation']
    ritual = bool(re.search(r'ou rituel', time))
    if 'Durée' not in meta: raise SystemExit(f'{name}: {meta} | {[text(x) for x in chunk[:12]]}')
    duration = meta['Durée']
    # Corps
    blocks, higher = [], []
    para = None  # {'h':..., 'p':..., 'hang':bool, 'target': list}
    target = blocks
    body = chunk[i:]
    k = 0
    def flush():
        global para
        if para:
            tgt = para['target']
            if para.get('bullet'):
                if tgt and 'ul' in tgt[-1]:
                    tgt[-1]['ul'].append(para['p'].strip())
                else:
                    tgt.append({'ul': [para['p'].strip()]})
            elif para.get('h'):
                tgt.append({'h': para['h'], 'p': para['p'].strip()})
            else:
                tgt.append({'p': para['p'].strip()})
        para = None
    stat = []
    while k < len(body):
        l = body[k]
        f0, s0 = l['spans'][0][0], l['spans'][0][1]
        t = norm(text(l))
        if f0 == 'GillSans-SemiBold' and s0 == 14.8:  # profil de créature (sorts de convocation)
            flush()
            stat = parse_statblock(body[k:])
            break
        if f0 == 'GillSans-SemiBold' and s0 == 10.5:  # légende de table
            flush()
            caption = t
            k += 1
            tl = []
            while k < len(body) and body[k]['spans'][0][0].startswith('GillSans') and body[k]['spans'][0][1] in (9.2, 9.5):
                tl.append(body[k]); k += 1
            head, rows = parse_table(tl)
            target.append({'table': {'caption': caption, 'head': head, 'rows': rows}})
            continue
        if f0 == 'GillSans-SemiBold' and s0 == 9.2:  # table sans légende
            flush()
            tl = []
            while k < len(body) and body[k]['spans'][0][0].startswith('GillSans') and body[k]['spans'][0][1] in (9.2, 9.5):
                tl.append(body[k]); k += 1
            head, rows = parse_table(tl)
            target.append({'table': {'head': head, 'rows': rows}})
            continue
        rel = l['x'] - col_left(l)
        nxt = body[k + 1] if k + 1 < len(body) else None
        # Élément « suspendu » : les lignes suivantes sont plus en retrait que la première
        hanging = nxt is not None and (nxt['x'] - col_left(nxt)) > rel + 4
        bold_run = ''
        for sp in l['spans']:
            if 'Bold' in sp[0]: bold_run += sp[2]
            else: break
        bold_head = bool(bold_run) and norm(bold_run).endswith('.')
        if bold_head:
            flush()
            h = norm(bold_run).rstrip('.').strip()
            rest = norm(t[len(norm(bold_run)):]) if t.startswith(norm(bold_run)) else norm(''.join(sp[2] for sp in l['spans'])[len(bold_run):])
            if re.match(r'(Emplacement de niveau supérieur|Amélioration de sort mineur)', h):
                target = higher
            para = {'h': h, 'p': rest, 'hang': hanging, 'x0': rel, 'target': target}
        elif t.startswith('•'):
            flush()
            para = {'p': t.lstrip('• ').strip(), 'hang': True, 'x0': rel, 'bullet': True, 'target': target}
        elif para is None:
            para = {'p': t, 'hang': False, 'x0': rel, 'target': target}
        elif para['hang']:
            nxt_rel = nxt['x'] - col_left(nxt) if nxt else None
            starts_para = (nxt is not None and nxt_rel <= para['x0'] + 4 and not norm(text(nxt)).startswith('•')
                           and 'Bold' not in nxt['spans'][0][0] and re.search(r'[.:!?»)]$', para['p'].strip()))
            if rel > para['x0'] + 4 and not starts_para:
                para['p'] = join(para['p'], t)
            else:
                flush()
                para = {'p': t, 'hang': hanging and rel > 4 and False, 'x0': rel, 'target': target}
        elif rel > 4:
            flush()
            para = {'p': t, 'hang': False, 'x0': rel, 'target': target}
        else:
            para['p'] = join(para['p'], t)
        k += 1
    flush()
    s = {
        'name': name, 'level': level, 'school': SCHOOLS[school.lower()], 'classes': classes,
        'time': time, 'ritual': ritual, 'range': meta['Portée'], 'components': meta['Composantes'],
        'duration': duration, 'concentration': duration.lower().startswith('concentration'),
        'text': blocks,
    }
    if higher: s['higher'] = higher
    if stat: s['stat'] = stat
    spells.append(s)

# Corrections manuelles des tables à en-tête sur plusieurs lignes (vérifiées sur le PDF)
def fix_table(name, fn):
    sp = next(x for x in spells if x['name'] == name)
    idx = [i for i, b in enumerate(sp['text']) if 'table' in b]
    sp['text'][idx[0]:idx[0] + 1] = fn(sp['text'][idx[0]]['table'])

def parole(t):
    return [{'table': {'caption': t['caption'], 'head': ['Points de vie', 'Effet'], 'rows': [r for r in t['rows'] if r != ['Effet']]}}]

def scrutation(t):
    rows = t['rows']
    cut = rows.index(['Vous disposez…', 'au JS'])
    return [
        {'table': {'head': ['Votre connaissance de la cible est…', 'Modificateur au JS'], 'rows': rows[1:cut]}},
        {'table': {'head': ['Vous disposez…', 'Modificateur au JS'], 'rows': rows[cut + 1:]}},
    ]

def teleport(t):
    return [{'table': {'caption': t['caption'], 'head': ['Familiarité', 'Incident', 'Zone comparable', 'Déviation', 'Sur place'], 'rows': t['rows'][1:]}}]

fix_table('Parole divine', parole)
fix_table('Scrutation', scrutation)
fix_table('Téléportation', teleport)


# ---------- 3. Correspondance avec les noms anglais ----------
en = json.load(open(EN_JSON))['spell']
fr = spells
SCH = {'A': 'abj', 'C': 'inv', 'D': 'div', 'E': 'enc', 'V': 'evo', 'I': 'ill', 'N': 'nec', 'T': 'tra'}
CL = {'Bard': 'barde', 'Cleric': 'clerc', 'Druid': 'druide', 'Paladin': 'paladin', 'Ranger': 'rodeur',
      'Sorcerer': 'ensorceleur', 'Warlock': 'occultiste', 'Wizard': 'magicien'}

def en_key(s):
    c = s['components']
    comp = ('V' if c.get('v') else '') + ('S' if c.get('s') else '') + ('M' if c.get('m') else '')
    return (s['level'], SCH[s['school']], tuple(sorted(CL[x['name']] for x in s.get('class', []))),
            bool(s.get('meta', {}).get('ritual')), any(d.get('concentration') for d in s['duration']), comp,
            s['time'][0]['unit'])

def fr_key(s):
    comp = ''.join(x for x in ['V', 'S', 'M'] if re.search(r'(^|, )' + x + r'(\b|$)', s['components']))
    t = s['time'].lower()
    unit = 'bonus' if 'bonus' in t else 'reaction' if t.startswith('réaction') else 'action' if t.startswith('action') else 'minute' if 'minute' in t else 'hour' if 'heure' in t else t
    return (s['level'], s['school'], tuple(sorted(s['classes'])), s['ritual'], s['concentration'], comp, unit)

ek = collections.defaultdict(list)
for s in en: ek[en_key(s)].append(s['name'])
fk = collections.defaultdict(list)
for s in fr: fk[fr_key(s)].append(s['name'])
mapping = {}
amb = []
for k, names in fk.items():
    e = ek.get(k, [])
    if len(names) == 1 and len(e) == 1:
        mapping[names[0]] = e[0]
    else:
        amb.append((k, names, e))

# Sorts aux caractéristiques identiques : correspondance vérifiée à la main
MANUAL = {
    "Aspersion acide": "Acid Splash",
    "Poigne électrique": "Shocking Grasp",
    "Rayon de givre": "Ray of Frost",
    "Trait de feu": "Fire Bolt",
    "Bouclier de feu": "Fire Shield",
    "Tempête de grêle": "Ice Storm",
    "Boule de feu": "Fireball",
    "Éclair": "Lightning Bolt",
    "Chaîne d’éclairs": "Chain Lightning",
    "Sphère glacée": "Freezing Sphere",
    "Châtiment de fournaise": "Searing Smite",
    "Châtiment divin": "Divine Smite",
    "Chien de garde": "Faithful Hound",
    "Coffre secret": "Secret Chest",
    "Communication avec les plantes": "Speak with Plants",
    "Croissance végétale": "Plant Growth",
    "Forme gazeuse": "Gaseous Form",
    "Vol": "Fly",
    "Glissement de terrain": "Move Earth",
    "Pétrification": "Flesh to Stone",
    "Image majeure": "Major Image",
    "Terreur": "Fear",
    "Mains brûlantes": "Burning Hands",
    "Projectile magique": "Magic Missile"
}
mapping.update(MANUAL)
if len(mapping) != len(fr) or len(set(mapping.values())) != len(fr):
    for a in amb: print(a)
    raise SystemExit(f'Correspondance incomplète : {len(mapping)}/{len(fr)}')

# ---------- 4. Format de l'appli ----------
def slug(s):
    import unicodedata
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

cap = lambda s: s[:1].upper() + s[1:] if s else s
out = []
for s in fr:
    name_en = mapping[s['name']]
    x = {
        'id': 'srd-' + slug(name_en), 'name': s['name'], 'nameEn': name_en, 'level': s['level'], 'school': s['school'],
        'time': cap(s['time']), 'range': cap(s['range']), 'components': s['components'], 'duration': cap(s['duration']),
    }
    if s['concentration']: x['concentration'] = True
    if s['ritual']: x['ritual'] = True
    x['classes'] = s['classes']
    x['text'] = s['text']
    if s.get('higher'): x['higher'] = s['higher']
    if s.get('stat'): x['stat'] = s['stat']
    out.append(x)
out.sort(key=lambda s: (s['level'], s['name']))
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(f'{len(out)} sorts écrits dans {OUT}')
