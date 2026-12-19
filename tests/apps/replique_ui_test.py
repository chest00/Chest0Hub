"""Tests de bout en bout de « La bonne réplique » (téléphone et ordinateur simulés)."""
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright
SITE = sys.argv[1]; PORT = 8771
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', SITE], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
URL = f'http://localhost:{PORT}/apps/replique/'
ok = ko = 0
def t(n, c, info=''):
    global ok, ko
    print(('OK   ' if c else 'ÉCHEC'), n, '' if c else info); ok += bool(c); ko += (not c)
def mock(route):
    b = json.loads(route.request.post_data or '{}')
    route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'},
                  body=json.dumps({'valid': b.get('license_key') == 'VRAIE-CLE-1234' and b.get('app') == 'replique', 'app': b.get('app')}))
try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        for nom, opts in [('téléphone', dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)), ('ordinateur', dict(viewport={'width': 1280, 'height': 900}))]:
            print(f'--- {nom}')
            ctx = br.new_context(**opts, accept_downloads=True)
            ctx.route('https://chest0-apps-license.jmssosse.workers.dev/**', mock)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(URL); pg.wait_for_selector('[data-qui]')
            t('6 interlocuteurs proposés', pg.locator('[data-qui]').count() == 6)
            t0 = time.time()
            pg.click('[data-qui=c]'); pg.click('[data-quoi=blessant]'); pg.click('[data-ton=calme]')
            pg.wait_for_selector('.card-r'); dt = time.time() - t0
            t(f'3 questions → 3 cartes ({dt*1000:.0f} ms)', pg.locator('.card-r').count() == 3)
            t('gratuit : 1 réplique ouverte, 2 verrouillées', pg.locator('.card-r.lock').count() == 2)
            t('« pourquoi ça marche » et « à éviter » affichés', pg.locator('.card-r:not(.lock) .why').count() == 1 and pg.locator('.card-r:not(.lock) .avoid').count() == 1)
            t('lien vers le tome', 'amazon.fr/dp/' in pg.get_attribute('.card-r:not(.lock) .src a', 'href'))
            # quota : 3 répliques différentes par jour
            for quoi in ['moquerie', 'critique', 'demande']:
                pg.click('#restart'); pg.click('[data-qui=c]'); pg.click(f'[data-quoi={quoi}]'); pg.click('[data-ton=calme]'); pg.wait_for_selector('.card-r')
            t('4e réplique du jour : verrouillée (quota)', pg.locator('.card-r:not(.lock)').count() == 0 and 'du jour' in pg.text_content('.card-r.lock button'))
            # carnet : 3 maximum en gratuit
            pg.click('#restart'); pg.click('[data-qui=c]'); pg.click('[data-quoi=blessant]'); pg.click('[data-ton=calme]'); pg.wait_for_selector('.card-r')
            pg.click('.card-r:not(.lock) [data-fav]')
            pg.click('[data-go=carnet]'); pg.wait_for_selector('.card-r')
            t('carnet : la réplique est enregistrée', pg.locator('.card-r').count() == 1)
            # partage : image story 1080 x 1920
            pg.click('[data-go=accueil]'); pg.click('[data-go=accueil]'); pg.click('[data-qui=c]'); pg.click('[data-quoi=blessant]'); pg.click('[data-ton=humour]'); pg.wait_for_selector('.card-r')
            with pg.expect_download() as d: pg.click('.card-r:not(.lock) [data-share]')
            f = f'/home/claude/rep/tests/story_{nom}.png'; d.value.save_as(f)
            from PIL import Image; w, h = Image.open(f).size
            t(f'image à partager lisible en 1080 × 1920 ({w} × {h})', (w, h) == (1080, 1920))
            # quiz gratuit : 5 questions, progression enregistrée
            pg.click('[data-go=quiz]'); pg.click('#go')
            for k in range(5):
                pg.click('.opt[data-k=ok]' if k != 2 else '.opt[data-k=sou]'); pg.click('#next')
            t('quiz gratuit : 4/5', '4 / 5' in pg.text_content('h2'))
            prog = pg.evaluate("JSON.parse(localStorage.getItem('chest0.replique.progression'))")
            t('progression du quiz enregistrée sur l\'appareil', prog and prog['total'] == 5 and prog['bonnes'] == 4)
            pg.click('#again')
            t('2e série gratuite le même jour : proposée en version complète', pg.locator('#off').count() == 1)
            # préparer : réservé à la version complète
            pg.click('[data-go=preparer]')
            t('préparer une conversation : verrouillé en gratuit', pg.locator('#off').count() == 1)
            # licence
            pg.click('#off'); pg.wait_for_selector('dialog')
            pg.fill('#c0-key-in', 'FAUSSE-CLE-9999'); pg.click('.c0-key button'); pg.wait_for_selector('.c0-msg.err')
            t('fausse clé refusée', 'non reconnue' in pg.text_content('.c0-msg'))
            pg.fill('#c0-key-in', 'VRAIE-CLE-1234'); pg.click('.c0-key button'); pg.wait_for_selector('.c0-msg.ok'); pg.wait_for_timeout(1200)
            t('vraie clé : version complète', pg.is_visible('#badge'))
            pg.click('[data-go=preparer]'); pg.wait_for_selector('#pf')
            pg.fill('#f-avec', 'mon chef'); pg.fill('#f-sujet', 'ma charge de travail'); pg.fill('#f-faits', 'j\'ai trois dossiers urgents cette semaine')
            pg.click('[data-chip=besoin]'); pg.fill('#f-demande', 'qu\'on choisisse ensemble le dossier à décaler'); pg.click('#pf button[type=submit]')
            pg.wait_for_selector('#res .say')
            t('fiche de conversation créée', 'Je voudrais te parler de ma charge de travail' in pg.text_content('#res'))
            pg.click('[data-go=accueil]'); pg.click('[data-go=accueil]'); pg.click('[data-qui=c]'); pg.click('[data-quoi=blessant]'); pg.click('[data-ton=net]'); pg.wait_for_selector('.card-r')
            first = pg.locator('.card-r .say').first.text_content()
            t('complet : 3 répliques ouvertes', pg.locator('.card-r.lock').count() == 0 and pg.locator('.card-r').count() == 3)
            pg.click('#more'); pg.wait_for_selector('.card-r')
            t('« 3 autres répliques »', pg.locator('.card-r .say').first.text_content() != first)
            # hors connexion
            pg.goto(URL); pg.wait_for_timeout(2500); pg.reload(); pg.wait_for_timeout(800)
            ctx.set_offline(True); pg.reload(); pg.wait_for_selector('[data-qui]', timeout=5000)
            t('fonctionne hors connexion', pg.is_visible('[data-qui]'))
            ctx.set_offline(False)
            over = []
            for scr in ['accueil', 'carnet', 'quiz', 'preparer', 'aide']:
                pg.click(f'[data-go={scr}]'); pg.wait_for_timeout(150)
                if pg.evaluate('document.documentElement.scrollWidth > innerWidth + 1'): over.append(scr)
            t('aucun débordement horizontal', not over, over)
            if nom == 'téléphone':
                pg.click('[data-go=accueil]'); pg.click('[data-go=accueil]'); pg.click('[data-qui=j]'); pg.click('[data-quoi=chantage]'); pg.click('[data-ton=calme]'); pg.wait_for_selector('.card-r')
                pg.screenshot(path='/home/claude/rep/tests/ecran_resultat.png', full_page=True)
            t('aucune erreur JavaScript', not errs, errs)
            ctx.close()
        br.close()
finally:
    srv.terminate()
print(f'\n{ok} réussis, {ko} échoués'); sys.exit(1 if ko else 0)
