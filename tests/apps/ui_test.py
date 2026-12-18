"""Tests de bout en bout de « Mon élixir du jour » (téléphone simulé)."""
import json, subprocess, sys, time, shutil
from playwright.sync_api import sync_playwright

# Lancement depuis la racine du dépôt : python3 tests/apps/ui_test.py
import pathlib
SITE = str(pathlib.Path(__file__).resolve().parents[2])
data = json.load(open(f'{SITE}/apps/elixir/elixirs.json'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', SITE], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = 'http://localhost:8765/apps/elixir/'
ok = ko = 0
def t(name, cond):
    global ok, ko
    print(('OK   ' if cond else 'ÉCHEC'), name)
    if cond: ok += 1
    else: ko += 1

def mock_license(route):
    body = json.loads(route.request.post_data or '{}')
    valid = body.get('license_key') == 'VRAIE-CLE-1234'
    route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'},
                  body=json.dumps({'valid': valid, 'app': 'elixir'}))

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='fr-FR')
        ctx.route('https://chest0-apps-license.jmssosse.workers.dev/**', mock_license)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        page.goto(URL); page.wait_for_selector('#go-prof')
        t('1re ouverture : propose le profil de sécurité', page.is_visible('#go-prof'))

        # Profil grossesse
        page.click('#go-prof')
        page.check('input[value=grossesse]')
        page.click('#pf button[type=submit]')
        page.wait_for_selector('[data-obj]')
        # Pour chaque objectif : aucune recette affichée ne doit être à risque pendant la grossesse
        risky = {r['id'] for r in data['recettes'] if 'grossesse' in r.get('contre', []) or any(
            'grossesse' in data['plantes'].get(i.get('plante') or '', {}).get('contre', []) for i in r['ingredients'])}
        names_risky = {r['nom'] for r in data['recettes'] if r['id'] in risky}
        shown_risky = []
        for o in ['energie', 'detox', 'digestion']:
            page.click('[data-go=accueil]'); page.click('[data-go=accueil]')
            page.click(f'[data-obj={o}]'); page.click('#voir')
            for _ in range(5):
                h2 = page.text_content('article.recipe h2') if page.is_visible('article.recipe h2') else None
                if h2 and h2 in names_risky: shown_risky.append(h2)
                if page.is_visible('#next') and not page.is_visible('dialog'): page.click('#next')
                else: break
            if page.is_visible('dialog'): page.click('dialog .c0-close')
        t(f'profil grossesse : aucune recette à risque affichée (vues contrôlées, {len(risky)} à risque dans la base)', not shown_risky)

        # Quota : nouveau navigateur, sans situation
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        ctx2.route('https://chest0-apps-license.jmssosse.workers.dev/**', mock_license)
        q = ctx2.new_page(); q.on('pageerror', lambda e: errors.append(str(e)))
        q.goto(URL); q.click('#none'); q.click('[data-obj=energie]')
        t0 = time.time(); q.click('#voir'); q.wait_for_selector('article.recipe h2'); dt = time.time() - t0
        t(f'recette affichée en moins d\'1 s ({dt*1000:.0f} ms)', dt < 1)
        seen = [q.text_content('article.recipe h2')]
        for _ in range(2):
            q.click('#next'); seen.append(q.text_content('article.recipe h2'))
        t('3 recettes gratuites différentes', len(set(seen)) == 3)
        q.click('#next'); q.wait_for_selector('dialog.c0-sheet')
        t('au-delà des recettes gratuites de l\'objectif : l\'offre s\'affiche', 'Version complète' in q.text_content('dialog'))
        q.click('dialog .c0-close')
        q.click('#back'); q.click('[data-obj=sommeil]'); q.click('#voir'); q.wait_for_selector('dialog.c0-sheet')
        t('4e recette gratuite de la journée : l\'offre s\'affiche', 'gratuits' in q.text_content('dialog'))
        q.fill('#c0-key-in', 'FAUSSE-CLE-999'); q.click('.c0-key button'); q.wait_for_selector('.c0-msg.err')
        t('fausse clé refusée', 'non reconnue' in q.text_content('.c0-msg'))
        q.fill('#c0-key-in', 'VRAIE-CLE-1234'); q.click('.c0-key button'); q.wait_for_selector('.c0-msg.ok')
        t('vraie clé : version complète débloquée', q.is_visible('.c0-msg.ok'))
        q.wait_for_timeout(1200)
        t('badge « Complet » affiché', q.is_visible('#badge'))
        q.reload(); q.wait_for_selector('[data-obj]')
        t('déblocage gardé après rechargement', q.is_visible('#badge'))
        q.click('[data-obj=energie]'); q.click('#voir'); q.wait_for_selector('article.recipe')
        t('complet : portions 1 à 4 visibles', q.is_visible('.portions'))
        q.click('#fav'); q.click('[data-go=courses]'); q.wait_for_selector('[data-c]')
        q.check('[data-c]'); q.wait_for_selector('.ing-list li')
        t('liste de courses générée', q.locator('.ing-list li').count() > 0)
        q.click('[data-go=accueil]'); q.click('[data-go=accueil]'); q.click('#prog'); q.wait_for_selector('.fav-list li')
        t('programme 7 jours affiché', q.locator('.fav-list li').count() >= 1)

        # Hors connexion après la 1re visite
        q.goto(URL); q.wait_for_timeout(1500); q.reload(); q.wait_for_timeout(800)
        ctx2.set_offline(True)
        q.reload(); q.wait_for_selector('[data-obj]', timeout=5000)
        t('fonctionne hors connexion après la 1re visite', q.is_visible('[data-obj]'))
        q.goto(URL + '?source=icone', wait_until='domcontentloaded'); q.wait_for_selector('[data-obj], #go-prof, #none', timeout=5000)
        t('hors connexion : adresse avec paramètre ouverte', True)
        q.click('[data-go=aide]'); q.wait_for_timeout(500)
        t('aide : indique « prête sans internet »', 'Prête à fonctionner sans internet' in q.text_content('#offline-state'))
        ctx2.set_offline(False)

        # Largeur : pas de débordement horizontal sur tous les écrans
        over = []
        for scr in ['accueil', 'favoris', 'courses', 'profil', 'aide']:
            q.click(f'[data-go={scr}]'); q.wait_for_timeout(150)
            if q.evaluate('document.documentElement.scrollWidth > innerWidth + 1'): over.append(scr)
        t('aucun débordement horizontal (mobile 390 px)', not over)
        q.screenshot(path='/tmp/aide.png', full_page=True)
        q.click('[data-go=accueil]'); q.click('[data-obj=sommeil]') if q.is_visible('[data-obj=sommeil]') else None
        q.goto(URL); q.click('[data-obj=energie]'); q.click('#voir'); q.wait_for_selector('article.recipe')
        q.screenshot(path='/tmp/recette.png', full_page=True)
        page.goto(URL); page.screenshot(path='/tmp/accueil.png')
        ev = [e[0] for e in q.evaluate('window.__ev || []')]
        t('mesure d\'audience : événements envoyés', 'elixir_recette_vue' in ev)
        t('aucune erreur JavaScript', not errors) or print(errors)
        b.close()
finally:
    srv.terminate()
print(f'\n{ok} réussis, {ko} échoués'); sys.exit(1 if ko else 0)
