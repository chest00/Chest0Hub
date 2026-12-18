"""Génère apps/conditions/index.html (Conditions et confidentialité des applis Chest0)
à partir du gabarit pages/conditions-utilisation.html. Idempotent."""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
src = (ROOT / 'pages/conditions-utilisation.html').read_text(encoding='utf-8')
html = re.sub(r'(href|src)="\.\./', r'\1="/', src)
html = re.sub(r'href="([a-z0-9-]+\.html)', r'href="/pages/\1', html)
TITLE = "Conditions et confidentialité des applis — Chest0"
DESC = "Applis compagnons Chest0 : ce qui reste sur votre téléphone, la clé de licence Gumroad, la mesure d'audience sans cookie, les limites des conseils bien-être et le remboursement."
URL = "https://chest0.fr/apps/conditions/"
html = re.sub(r'<title>.*?</title>', f'<title>{TITLE}</title>', html, flags=re.S)
html = re.sub(r'(<meta\s+name="description"\s+content=")[^"]*', r'\g<1>' + DESC, html)
html = re.sub(r'(name="description"\s*\n\s*content=")[^"]*', r'\g<1>' + DESC, html)
for prop in ('og:title', 'twitter:title'):
    html = re.sub(rf'(property|name)="{prop}" content="[^"]*"', rf'\1="{prop}" content="{TITLE}"', html)
for prop in ('og:description', 'twitter:description'):
    html = re.sub(rf'(property|name)="{prop}" content="[^"]*"', rf'\1="{prop}" content="{DESC}"', html)
html = re.sub(r'(rel="canonical" href=")[^"]*', r'\g<1>' + URL, html)
html = re.sub(r'(property="og:url" content=")[^"]*', r'\g<1>' + URL, html)
MAIN = '''<main class="container page-main">
  <section class="section about-section">
    <p class="section-label">Applis compagnons</p>
    <h1 style="font-size:clamp(2rem,9vw,3.4rem);overflow-wrap:anywhere">Conditions et confidentialité des applis</h1>
    <p class="about-text">Ces règles s'appliquent aux applis compagnons de Chest0 (par exemple <a href="/apps/elixir/">Mon élixir du jour</a>), ouvertes depuis chest0.fr ou installées sur l'écran d'accueil. Elles complètent les <a href="/pages/conditions-utilisation.html">conditions d'utilisation</a> et les <a href="/pages/mentions-legales.html">mentions légales</a> du site.</p></section>
  <section class="section about-section">
    <h2>Ce qui reste sur votre appareil</h2>
    <p class="about-text">Vos réponses (profil de sécurité, allergies, favoris, liste de courses, journal, réglages) sont enregistrées <strong>uniquement dans le navigateur de votre téléphone ou ordinateur</strong>. Chest0 ne les reçoit pas, ne les stocke pas et ne peut pas les lire. Il n'y a pas de compte à créer.</p>
    <p class="about-text">Pour tout effacer : supprimez l'appli de votre écran d'accueil, puis effacez les données du site chest0.fr dans les réglages de votre navigateur.</p>
  </section>
  <section class="section about-section">
    <h2>La clé de licence</h2>
    <p class="about-text">La version complète s'achète sur Gumroad, qui gère le paiement et vous envoie une clé de licence par e-mail. Quand vous collez cette clé dans l'appli, elle est envoyée à un service de vérification hébergé chez Cloudflare, qui interroge Gumroad et répond seulement « valide » ou « non valide ». La clé est ensuite gardée sur votre appareil et revérifiée de temps en temps. Elle n'est associée à aucun nom ni e-mail de notre côté.</p>
    <p class="about-text">Une clé fonctionne sur <strong>3 appareils au maximum</strong>. En cas de changement de téléphone, écrivez à l'adresse de contact ci-dessous.</p>
  </section>
  <section class="section about-section">
    <h2>Mesure d'audience</h2>
    <p class="about-text">Comme le reste du site, les applis utilisent PostHog (hébergé dans l'Union européenne) <strong>sans cookie</strong> et sans enregistrement de session, pour compter de façon anonyme les écrans ouverts et les actions principales (par exemple « recette vue » ou « licence activée »). Le contenu de votre profil de sécurité n'est jamais envoyé : seul le nombre de cases cochées l'est.</p>
  </section>
  <section class="section about-section">
    <h2>Conseils bien-être : limites</h2>
    <p class="about-text">Les recettes et conseils relèvent du bien-être et de l'usage traditionnel. <strong>Ils ne remplacent pas un avis médical</strong>, un diagnostic ou un traitement. Le profil de sécurité écarte les recettes connues pour poser problème dans certaines situations (grossesse, allaitement, enfants, anticoagulants, hypertension, diabète, traitements au long cours, allergies déclarées), mais il ne peut pas connaître toutes les situations ni tous les médicaments. En cas de doute, demandez conseil à votre médecin ou à votre pharmacien.</p>
  </section>
  <section class="section about-section">
    <h2>Achat et remboursement</h2>
    <p class="about-text">Le paiement est unique (pas d'abonnement). Le contrat de vente est conclu avec Gumroad, selon ses conditions. Si l'appli ne fonctionne pas sur votre appareil, écrivez-nous dans les 14 jours suivant l'achat : nous chercherons une solution ou demanderons le remboursement. Une clé remboursée est désactivée.</p>
  </section>
  <section class="section about-section">
    <h2>Contact</h2>
    <p class="about-text">Chest0 — <a href="&#109;&#97;&#105;&#108;&#116;&#111;&#58;&#99;&#104;&#101;&#115;&#116;&#48;&#50;&#51;&#50;&#64;&#103;&#109;&#97;&#105;&#108;&#46;&#99;&#111;&#109;">&#99;&#104;&#101;&#115;&#116;&#48;&#50;&#51;&#50;&#64;&#103;&#109;&#97;&#105;&#108;&#46;&#99;&#111;&#109;</a></p>
    <p class="about-text">Dernière mise à jour : 18 décembre 2026.</p>
  </section>
</main>'''
html = re.sub(r'<main\b.*?</main>', MAIN, html, count=1, flags=re.S)
html = re.sub(r'<script type="application/ld\+json">.*?</script>', '', html, count=1, flags=re.S)
out = ROOT / 'apps/conditions/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding='utf-8')
print('écrit', out)
