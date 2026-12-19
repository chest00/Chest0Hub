"""Génère apps/replique/repliques.json à partir de banque.py (banque rédigée et vérifiée).
Usage : python3 build_repliques.py <sortie.json>"""
import json, re, sys, os, collections, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from banque import QUOI, QUI, TONS, S

LIVRES = {
    'Tome 1': ("L'Art de la Répartie", 'https://www.amazon.fr/dp/B0HQ1F7Q17'),
    'Tome 2': ('Les Limites du respect', 'https://www.amazon.fr/dp/B0HQNVJ4J2'),
    'Tome 3': ('Décrypter les jeux psychologiques', 'https://www.amazon.fr/dp/B0HR1GZYQR'),
}
INTERDITS = re.compile(r"\b(con|connard|connasse|idiot|imbécile|crétin|débile|abruti|ta gueule|ferme-la|nulle?)\b", re.I)

def slug(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:40]

def main(out):
    errs, ids = [], set()
    sit = []
    for n, s in enumerate(S, 1):
        sid = f"r{n:03d}"
        for k in ('calme', 'humour', 'net'):
            r = s[k]
            if len(r) > 200: errs.append(f'{sid} {k} > 200 caractères')
            if len(r.split()) > 28: errs.append(f'{sid} {k} trop longue à dire ({len(r.split())} mots)')
            if INTERDITS.search(r): errs.append(f'{sid} {k} contient un mot blessant')
        tome = s['src'].split(' ·')[0]
        titre, url = LIVRES[tome]
        sit.append({
            'id': sid, 'q': s['q'], 'qui': s['qui'], 'g': bool(s.get('g')),
            'phrase': s['phrase'], 'piege': s['piege'], 'eviter': s['eviter'],
            'r': {t: {'t': s[t], 'p': s['p_' + t]} for t, _ in TONS},
            'agr': s['agr'], 'soum': s['soum'],
            'src': s['src'], 'livre': {'titre': f'{tome} · {titre}', 'url': url},
        })
    # doublons
    seen = collections.Counter(x['r'][t]['t'] for x in sit for t in x['r'])
    errs += [f'doublon : {k}' for k, v in seen.items() if v > 1]
    data = {'version': __import__('datetime').date.today().isoformat(),
            'quoi': [{'id': q, 'label': l} for q, l in QUOI],
            'qui': [{'id': q, 'label': l} for q, l in QUI],
            'tons': [{'id': t, 'label': l} for t, l in TONS],
            'situations': sit}
    json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(sit)} situations, {3*len(sit)} répliques, {sum(x["g"] for x in sit)} gratuites')
    if errs:
        print('\n'.join(errs)); sys.exit(1)

main(sys.argv[1])
