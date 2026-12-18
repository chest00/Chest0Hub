"""Convertit BIBLIOTHEQUE_ELIXIRS_MASTER.xlsm en apps/elixir/elixirs.json pour l'appli
« Mon élixir du jour », avec le référentiel de sécurité ref.py.
Usage : python3 build_elixirs.py <classeur.xlsm> <sortie.json> <rapport.md>"""
import json, re, sys, unicodedata, collections, warnings
import openpyxl
from ref import ALIMENTS_RE, PLANTES, EXCLUES, PRECAUTIONS

warnings.filterwarnings('ignore')
SRC, OUT, REPORT = sys.argv[1:4]

CHAPITRES = {
    'Energie': ['energie'], 'AntiStress': ['stress'], 'Sommeil': ['sommeil'],
    'Immunite': ['immunite'], 'Respiratoire': ['immunite'], 'Digestion': ['digestion'],
    'Detox': ['detox'], 'Mémoire': ['memoire'], 'Sport': ['sport'], 'Articulations': ['articulations'],
    'Équilibre & poids': ['poids'], 'Glycemie': ['poids'], 'Fondamentaux': ['energie', 'immunite'],
    'Beaute': ['beaute'], 'Circulation': ['circulation'], 'Feminin': ['feminin'], 'Masculin': ['masculin'],
}
LIVRES = {
    'Sommeil': ('Les Élixirs Nuits Profondes', 'https://www.amazon.fr/dp/B0HTTC1F1F'),
    'Mémoire': ('40 Élixirs Mémoire & Focus', 'https://www.amazon.fr/dp/B0HTYBB9LG'),
    'Energie': ('Les Élixirs Étincelle Vitale', 'https://www.amazon.fr/dp/B0H9Y8KM9F'),
    'AntiStress': ('40 Élixirs anti-stress naturels', 'https://www.amazon.fr/dp/B0H4QPN1V9'),
}
LIVRES_DEFAUT = ('La collection des livres d\'élixirs Chest0', 'https://chest0.fr/pages/livres.html')

FAMILLES = [
    ('fruits', 'Fruits', r"citron|lime|orange|mandarine|cl[eé]mentine|pamplemousse|pomme|poire|banane|ananas|mangue|papaye|kiwi|fraise|framboise(?!r)|myrtille|cassis|canneberge|cerise|grenade|raisin|figue|abricot|p[êe]che|prune|melon|past[eè]que|passion|fruits rouges|m[ûu]re|coing|litchi|datte|goji|a[çc]a[iï]|concombre|avocat|carotte|betterave"),
    ('epices', 'Épices', r"cannelle|vanille|cardamome|muscade|girofle|anis|badiane|cumin|carvi|fenouil|poivre|piment|paprika|safran|curcuma|gingembre|galanga|cayenne|nigelle|fenugrec"),
    ('plantes', 'Plantes et fleurs', r"camomille|m[ée]lisse|lavande|tilleul|verveine|menthe|thym|romarin|sauge|ortie|hibiscus|rose|bleuet|coquelicot|mauve|jasmin|passiflore|val[ée]riane|aub[ée]pine|reine|pr[êe]le|bardane|romarin|basilic|citronnelle|eucalyptus|sureau|achill|framboisier|olivier|bouleau|fleur|feuille|racine|sommit"),
    ('laits', 'Laits et boissons végétales', r"lait|boisson v[ée]g[ée]tale|yaourt|k[ée]fir|eau de coco"),
    ('superaliments', 'Super-aliments en poudre', r"baobab|maca|moringa|spiruline|chlorelle|maqui|camu|lucuma|caroube|acerola|ac[ée]rola|amla|cacao|chia|lin|psyllium|herbe d'orge|ashwagandha|matcha"),
    ('the', 'Thé, café et maté', r"th[ée]|caf[ée]|mat[ée]\b|rooibos|guarana|chicor"),
    ('miel', 'Miel et douceurs', r"miel|sirop|agave|sucre|m[ée]lasse|st[ée]via"),
]
FAM_RE = [(i, l, re.compile(rx, re.I)) for i, l, rx in FAMILLES]
NIVEAUX = ['solide', 'moderee', 'faible', 'traditionnel']

def slug(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def split_items(txt):
    """Coupe « a - b - c » sans couper à l'intérieur des parenthèses."""
    out, buf, depth, i = [], '', 0, 0
    txt = (txt or '').replace('\n', ' - ').replace(';', ' - ').replace('•', ' - ')
    while i < len(txt):
        ch = txt[i]
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth = max(0, depth - 1)
        if depth == 0 and txt[i:i + 3] == ' - ':
            out.append(buf); buf = ''; i += 3; continue
        buf += ch; i += 1
    out.append(buf)
    return [re.sub(r'\s+', ' ', x).strip(' .,-') for x in out if x.strip(' .,-')]

FRAC = {'½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3}
UNITES = r"(?:cuill[eè]res?|c\.|cac|cas|cs|cc|pinc[ée]es?|gouttes?|tasses?|ml|cl|g|mg|kg|l|tranches?|rondelles?|feuilles?|brins?|morceaux?|zestes?|verres?|b[âa]tons?|poign[ée]es?|sachets?|gousses?|grammes?|litres?|doses?|branches?|tiges?|lamelles?|filets?|traits?|fleurs?|baies?|clous?|pointes? de couteau|cm|carr[ée]s?|noix|noisettes?|shots?)(?![a-zà-ÿ])"
QTY_RE = re.compile(r"^(?P<q>(?:\d+(?:[.,]\d+)?(?:\s*(?:/|à|-)\s*\d+(?:[.,]\d+)?)?|[½¼¾⅓]|une?|deux|trois|quatre|demi(?:e)?(?:-|\s))\s*)(?:demi-?\s*)?"
                    r"(?P<u>" + UNITES + r"(?:\s*(?:à|a)\s*(?:caf[ée]|soupe))?(?:\s*(?:rase|bomb[ée]e|bien remplie|de\s+\d+\s*cm))?)?\s*(?:de |d'|d’|du |des )?", re.I)
MOTS = {'un': 1, 'une': 1, 'deux': 2, 'trois': 3, 'quatre': 4}

def parse_ing(raw):
    m = QTY_RE.match(raw)
    q, unite, nom = None, '', raw
    if m and (m.group('q') or '').strip():
        qs = m.group('q').strip().lower().rstrip('-')
        unite = (m.group('u') or '').strip()
        nom = raw[m.end():].strip() or raw
        if qs in FRAC: q = FRAC[qs]
        elif qs in MOTS: q = MOTS[qs]
        elif qs.startswith('demi'): q = .5
        elif re.fullmatch(r'\d+(?:[.,]\d+)?', qs): q = float(qs.replace(',', '.'))
        elif '/' in qs:
            a, b = re.split(r'\s*/\s*', qs)[:2]
            try: q = float(a) / float(b)
            except ValueError: q = None
        texte = raw[:m.end()].strip()
        texte = re.sub(r"\s*(de|d'|d’|du|des)$", '', texte)
        texte = re.sub(r"\bcac\b", 'c. à café', texte, flags=re.I)
        texte = re.sub(r"\bcas\b", 'c. à soupe', texte, flags=re.I)
        unite = {'cac': 'c. à café', 'cas': 'c. à soupe'}.get(unite.lower(), unite)
    else:
        texte = ''
    nom = nom[:1].upper() + nom[1:]
    return {'nom': nom, 'quantite': q, 'unite': unite, 'quantite_texte': texte}

def classify(nom):
    low = re.sub(r"cuill[eè]res?\s*(?:à|a)\s*(?:caf[ée]|soupe)|\bcac\b|\bcas\b|pointe de couteau", " ", nom.lower())
    for rx, why in EXCLUES:
        if re.search(rx, low): return ('exclue', why)
    for rx, aff, codes, inter, preuve in PLANTES:
        if re.search(rx, low): return ('plante', (slug(aff), aff, codes, inter, preuve))
    if ALIMENTS_RE.search(low): return ('aliment', None)
    return ('inconnue', None)

def clean_sentence(s):
    s = re.sub(r'\s+', ' ', str(s or '')).strip()
    return s[:1].upper() + s[1:] if s else ''

def moment(poso):
    p = (poso or '').lower()
    for k, v in [('coucher', 'Le soir, avant le coucher'), ('soir', 'Le soir'), ('réveil', 'Au réveil'), ('jeun', 'À jeun, le matin'),
                 ('matin', 'Le matin'), ('après le repas', 'Après le repas'), ('après chaque repas', 'Après le repas'), ('avant le repas', 'Avant le repas'),
                 ('avant chaque repas', 'Avant le repas'), ('effort', 'Autour de l\'effort'), ('entraînement', 'Autour de l\'effort'), ('après-midi', 'L\'après-midi'), ('journée', 'Dans la journée')]:
        if k in p: return v
    return 'Dans la journée'

PROMESSES = re.compile(r"\b(gu[ée]ri[rst]?|gu[ée]rison|soigne[rnt]?|traite[rnt]? (le|la|les)|anti-?cancer|cancer|d[ée]truit les (virus|bact)|remplace (un|le) m[ée]dicament)", re.I)

def main():
    wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)
    rows = list(wb['BASE_ELIXIRS'].iter_rows(values_only=True))
    H = rows[0]
    base = [dict(zip(H, r)) for r in rows[1:] if r and r[0]]
    plantes, recettes, retirees, inconnues, promesses = {}, [], [], collections.Counter(), []
    for r in base:
        chap = (r.get('Chapitre') or '').strip()
        objs = CHAPITRES.get(chap)
        if not objs:
            retirees.append((r['ID'], r['Nom_Elixir'], f'chapitre inconnu « {chap} »')); continue
        items = split_items(r.get('Ingrédients'))
        ings, contre, exclue, codes_plantes, niveaux = [], set(), None, [], []
        for it in items:
            if re.fullmatch(r"(ingr[ée]dients?|bio|eau)", it.lower()):
                if it.lower() != 'eau': continue
            ing = parse_ing(it)
            kind, info = classify(it)
            if kind == 'exclue':
                exclue = info; break
            if kind == 'plante':
                pid, aff, codes, inter, preuve = info
                plantes[pid] = {'nom': aff, 'contre': codes, 'interactions': inter}
                ing['plante'] = pid
                niveaux.append(preuve)
            elif kind == 'inconnue':
                pid = 'nv-' + slug(ing['nom'])[:40]
                plantes[pid] = {'nom': f"{ing['nom'].lower()} (plante non vérifiée)",
                                'contre': ['grossesse', 'allaitement', 'enfant', 'anticoagulants', 'hypertension', 'diabete'],
                                'interactions': True}
                ing['plante'] = pid
                inconnues[ing['nom'].lower()] += 1
            fam = next((i for i, _, rx in FAM_RE if rx.search(it)), 'autres')
            ing['famille'] = fam
            ings.append(ing)
        if exclue:
            retirees.append((r['ID'], r['Nom_Elixir'], exclue)); continue
        if not ings:
            retirees.append((r['ID'], r['Nom_Elixir'], 'ingrédients illisibles')); continue
        prec = clean_sentence(r.get('Precautions'))
        for rx, code in PRECAUTIONS:
            if re.search(rx, prec, re.I): contre.add(code)
        textes = ' '.join(str(r.get(k) or '') for k in ('Nom_Elixir', 'Objectif_Principal', 'Bienfaits', 'Preparation', 'Posologie'))
        if re.search(r"huile essentielle", textes, re.I):
            retirees.append((r['ID'], r['Nom_Elixir'], 'huile essentielle à avaler')); continue
        bienfaits = clean_sentence(r.get('Bienfaits')).replace(' - ', ' · ')
        if PROMESSES.search(bienfaits + ' ' + str(r.get('Objectif_Principal') or '')):
            promesses.append((r['ID'], r['Nom_Elixir'], bienfaits))
            retirees.append((r['ID'], r['Nom_Elixir'], 'promesse de guérison dans le texte')); continue
        prep = [clean_sentence(x) for x in re.split(r'(?<=[.!])\s+|\s+-\s+', str(r.get('Preparation') or '')) if x.strip(' .-')]
        nom = clean_sentence(str(r['Nom_Elixir']).title().replace('Elixir', 'Élixir')).replace("'S ", "'s ").replace('’S ', '’s ')
        nom = re.sub(r"\b(De|Du|Des|La|Le|Les|Et|Au|Aux|À|D’|D'|L’|L')\b", lambda m: m.group(0).lower(), nom)
        nom = nom[:1].upper() + nom[1:]
        livre = LIVRES.get(chap, LIVRES_DEFAUT)
        recettes.append({
            'id': r['ID'].lower(), 'nom': nom, 'objectifs': objs, 'chapitre': chap,
            'but': clean_sentence(r.get('Objectif_Principal')),
            'ingredients': ings, 'preparation': prep or ['Mélanger les ingrédients.'],
            'moment': moment(r.get('Posologie')), 'posologie': clean_sentence(r.get('Posologie')),
            'bienfaits': bienfaits, 'precautions': '' if prec.lower() in ('aucune', 'aucune.', '0', '') else prec,
            'preuve': next((n for n in NIVEAUX if n in niveaux[:1]), 'traditionnel'),
            'contre': sorted(contre), 'livre': {'titre': livre[0], 'url': livre[1]}, 'gratuit': False,
        })
    # 40 recettes gratuites : les plus « alimentaires », réparties sur les objectifs
    def score(rc):
        pts = 0
        for i in rc['ingredients']:
            p = plantes.get(i.get('plante') or '')
            if p: pts += 40 if i['plante'].startswith('nv-') else 5 + 5 * len(p['contre']) + (10 if p['interactions'] else 0)
        return pts + 20 * len(rc['contre']) + (0 if len(rc['ingredients']) >= 3 else 15)
    par_obj = collections.defaultdict(list)
    for rc in recettes: par_obj[rc['objectifs'][0]].append(rc)
    for lst in par_obj.values(): lst.sort(key=lambda x: (score(x), x['id']))
    gratuites, k = [], 0
    while len(gratuites) < 40:
        added = False
        for obj in sorted(par_obj):
            if k < len(par_obj[obj]) and len(gratuites) < 40:
                gratuites.append(par_obj[obj][k]); added = True
        k += 1
        if not added: break
    for g in gratuites: g['gratuit'] = True
    familles = [{'id': i, 'label': l} for i, l, _ in FAMILLES]
    data = {'version': __import__('datetime').date.today().isoformat(), 'source': 'BIBLIOTHEQUE_ELIXIRS_MASTER.xlsm',
            'familles': familles, 'plantes': plantes, 'recettes': recettes}
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # Rapport de contrôle des sources
    with open(REPORT, 'w', encoding='utf-8') as f:
        f.write(f"# Contrôle des sources — Mon élixir du jour\n\nGénéré le {data['version']} depuis {data['source']}.\n\n")
        f.write(f"- Recettes dans le classeur : {len(base)}\n- Recettes publiées dans l'appli : {len(recettes)} (dont {len(gratuites)} gratuites)\n- Recettes retirées : {len(retirees)}\n")
        f.write(f"- Plantes identifiées dans le référentiel : {sum(1 for p in plantes if not p.startswith('nv-'))}\n- Plantes non vérifiées (recette écartée pour toute situation du profil de sécurité) : {len(inconnues)}\n\n")
        f.write("## Recettes par objectif\n\n")
        cnt = collections.Counter(o for rc in recettes for o in rc['objectifs'])
        for o, n in sorted(cnt.items()): f.write(f"- {o} : {n} ({sum(1 for g in gratuites if o in g['objectifs'])} gratuites)\n")
        f.write("\n## Recettes retirées de l'appli (et pourquoi)\n\n")
        for i, n, w in retirees: f.write(f"- {i} — {n} : {w}\n")
        f.write("\n## Plantes non vérifiées (à compléter dans le référentiel si vous voulez les ouvrir aux profils sensibles)\n\n")
        for n, c in inconnues.most_common(): f.write(f"- {n} ({c})\n")
        f.write("\n## Recettes gratuites\n\n")
        for g in gratuites: f.write(f"- {g['id'].upper()} — {g['nom']} ({', '.join(g['objectifs'])})\n")
    print(f"{len(recettes)} recettes publiées, {len(retirees)} retirées, {len(inconnues)} plantes non vérifiées, {len(gratuites)} gratuites")

main()
