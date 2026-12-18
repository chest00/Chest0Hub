#!/usr/bin/env python3
"""Mise en conformité chest0.fr (18/12/2026) : confidentialité, conditions
d'utilisation, favicon, page 404, finitions. Idempotent : peut être relancé."""
import glob
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EMAIL = "chest0232@gmail.com"
ENC = "".join(f"&#{ord(c)};" for c in EMAIL)
MAILTO = "".join(f"&#{ord(c)};" for c in "mailto:" + EMAIL)
EXCLU = ("admin", "admin-v21", "tests", "docs", "backups", "_migration", "scripts", "plateforme", "assets/partials")


def pages():
    for f in sorted(glob.glob(str(ROOT / "**/*.html"), recursive=True)):
        rel = Path(f).relative_to(ROOT).as_posix()
        if not rel.startswith(EXCLU):
            yield rel


def rw(rel, fn):
    p = ROOT / rel
    s = p.read_text(encoding="utf-8")
    n = fn(s)
    if n != s:
        p.write_text(n, encoding="utf-8")
        return True
    return False


# ---------- 1. Politique de confidentialité (section de À propos) ----------
CONF = f"""<section class="section about-section" id="confidentialite">

            <h2>Confidentialité</h2>
            <p class="about-text"><em>Dernière mise à jour : 18 décembre 2026.</em> Cette politique explique quelles données sont traitées quand vous utilisez chest0.fr, pourquoi, combien de temps, et comment exercer vos droits. Responsable du traitement : l'éditeur du site, Chest0 (contact : <a href="{MAILTO}">{ENC}</a>).</p>

            <h3>Mesure d'audience, sans cookie</h3>
            <p class="about-text">Pour savoir quelles pages sont utiles, le site utilise PostHog (hébergé dans l'Union européenne) et Cloudflare Web Analytics. Les deux fonctionnent <strong>sans cookie</strong> et sans rien stocker dans votre navigateur ; votre adresse IP n'est pas conservée en clair. Sont mesurés : les pages vues, la provenance des visites et les clics vers les boutiques, sans vous identifier ni vous suivre sur d'autres sites. Base légale : l'intérêt légitime à améliorer le site. C'est pourquoi aucun bandeau de cookies ne vous est présenté : il n'y a pas de cookie à accepter.</p>

            <h3>Newsletter et guide gratuit</h3>
            <p class="about-text">Si vous demandez le guide gratuit ou vous inscrivez à la newsletter, votre adresse e-mail est enregistrée chez Brevo, prestataire français d'envoi d'e-mails, avec double confirmation. Elle sert uniquement à vous envoyer le guide et les e-mails Chest0. Base légale : votre consentement. Conservation : jusqu'à votre désinscription, possible à tout moment par le lien présent dans chaque e-mail. Votre adresse n'est jamais vendue ni cédée.</p>

            <h3>Messages que vous m'envoyez</h3>
            <p class="about-text">Si vous écrivez par e-mail, votre message et votre adresse sont conservés le temps de vous répondre et de suivre l'échange, puis supprimés au plus tard un an après le dernier échange.</p>

            <h3>Outils et jeux gratuits</h3>
            <p class="about-text">Le journal du sommeil, le calculateur de sommeil, les jeux et Photo Cleaner fonctionnent dans votre navigateur. Ce que vous saisissez reste sur votre appareil (stockage local du navigateur) et n'est pas envoyé à Chest0. Vous pouvez l'effacer à tout moment depuis l'outil ou en vidant les données de votre navigateur.</p>

            <h3>Achats et liens vers d'autres sites</h3>
            <p class="about-text">Aucun paiement n'a lieu sur chest0.fr. Quand vous achetez sur Amazon, Kobo, Gumroad ou Payhip, c'est la politique de confidentialité de la plateforme qui s'applique. Certains liens sont des liens partenaires (voir les <a href="mentions-legales.html">mentions légales</a>).</p>

            <h3>Hébergement</h3>
            <p class="about-text">Le site est hébergé par GitHub Pages (GitHub, Inc., États-Unis), qui peut enregistrer techniquement l'adresse IP des visiteurs pour la sécurité du service, selon sa propre politique de confidentialité.</p>

            <h3>Vos droits</h3>
            <p class="about-text">Vous pouvez demander l'accès à vos données, leur rectification ou leur effacement, vous opposer à leur traitement ou retirer votre consentement, en écrivant à <a href="{MAILTO}">{ENC}</a>. Réponse sous un mois. Vous pouvez aussi adresser une réclamation à la CNIL (<a href="https://www.cnil.fr" rel="noopener">cnil.fr</a>).</p>

        </section>"""


def maj_apropos(s):
    i = s.find('id="confidentialite"')
    deb = s.rfind("<section", 0, i)
    fin = s.find("</section>", i) + len("</section>")
    return s[:deb] + CONF + s[fin:]


# ---------- 2. Conditions d'utilisation ----------
CGU_MAIN = f"""<main class="container page-main">
        <section class="section about-section">
            <p class="section-label">Informations légales</p>
            <h1 style="font-size:clamp(2rem,9vw,3.6rem);overflow-wrap:anywhere">Conditions d'utilisation</h1>
            <p class="about-text">Dernière mise à jour : 18 décembre 2026. En utilisant chest0.fr, vous acceptez ces conditions simples.</p>
        </section>
        <section class="section about-section">
            <h2>Objet du site</h2>
            <p class="about-text">chest0.fr présente les livres, guides, outils gratuits, jeux et services de Chest0, ainsi que des articles sur le bien-être. L'accès est gratuit et ne demande aucun compte.</p>
        </section>
        <section class="section about-section">
            <h2>Contenus informatifs</h2>
            <p class="about-text">Les articles, recettes d'élixirs et outils bien-être sont donnés à titre d'information générale. Ils ne remplacent ni un diagnostic, ni un avis médical, ni un traitement. Les plantes ont des précautions d'emploi : en cas de grossesse, d'allaitement, de traitement en cours ou de maladie, demandez l'avis d'un professionnel de santé avant de les utiliser.</p>
        </section>
        <section class="section about-section">
            <h2>Outils et jeux gratuits</h2>
            <p class="about-text">Les outils (calculateur de sommeil, journal du sommeil, comparateurs, quiz) et les jeux sont fournis gratuitement, tels quels. Chest0 veille à leur exactitude mais ne garantit pas l'absence d'erreur ni leur disponibilité permanente. Les résultats sont des repères, à vérifier avant toute décision importante (par exemple les tarifs des parcs dans les comparateurs, qui peuvent changer).</p>
        </section>
        <section class="section about-section">
            <h2>Achats</h2>
            <p class="about-text">Aucun achat n'est conclu sur chest0.fr. Les livres et produits sont vendus par Amazon, Kobo, Gumroad ou Payhip : le paiement, la facturation, le droit de rétractation et les remboursements relèvent des conditions de vente affichées par chaque plateforme. Les logiciels vendus sous licence (comme Photo Cleaner) sont régis par leurs propres conditions de licence, présentées avant l'achat.</p>
        </section>
        <section class="section about-section">
            <h2>Propriété intellectuelle</h2>
            <p class="about-text">Les textes, livres, images, logos, vidéos, outils et jeux de ce site appartiennent à Chest0, sauf mention contraire. Vous pouvez les consulter et partager les liens des pages ; toute reproduction, même partielle, sans autorisation écrite est interdite.</p>
        </section>
        <section class="section about-section">
            <h2>Liens externes</h2>
            <p class="about-text">Le site contient des liens vers d'autres sites (boutiques, sources, partenaires). Chest0 n'est pas responsable de leur contenu. Certains sont des liens partenaires, signalés dans les <a href="mentions-legales.html">mentions légales</a>.</p>
        </section>
        <section class="section about-section">
            <h2>Données personnelles</h2>
            <p class="about-text">Le traitement de vos données est décrit dans la politique de <a href="apropos.html#confidentialite">confidentialité</a>.</p>
        </section>
        <section class="section about-section">
            <h2>Modification et contact</h2>
            <p class="about-text">Ces conditions peuvent évoluer ; la date de mise à jour figure en haut de la page. Pour toute question : <a href="{MAILTO}">{ENC}</a>.</p>
        </section>
    </main>"""


def creer_cgu():
    src = (ROOT / "pages/mentions-legales.html").read_text(encoding="utf-8")
    deb = src.find('<main class="container page-main">')
    fin = src.find("</main>") + len("</main>")
    s = src[:deb] + CGU_MAIN + src[fin:]
    s = re.sub(r"<title>.*?</title>", "<title>Conditions d'utilisation — Chest0</title>", s, count=1, flags=re.S)
    desc = "Conditions d'utilisation de chest0.fr : contenus informatifs, outils gratuits, achats sur les plateformes, propriété intellectuelle et contact."
    s = re.sub(r'(<meta\s+name="description"\s+content=")[^"]*(")', lambda m: m.group(1) + desc + m.group(2), s, count=1)
    s = s.replace("mentions-legales.html\"", "conditions-utilisation.html\"", 1) if 'rel="canonical"' in s else s
    s = re.sub(r'(<link rel="canonical" href=")[^"]*(")', r"\1https://chest0.fr/pages/conditions-utilisation.html\2", s)
    s = re.sub(r'(property="og:url" content=")[^"]*(")', r"\1https://chest0.fr/pages/conditions-utilisation.html\2", s)
    s = re.sub(r'(property="og:title" content=")[^"]*(")', r"\1Conditions d'utilisation — Chest0\2", s)
    s = re.sub(r'(name="twitter:title" content=")[^"]*(")', r"\1Conditions d'utilisation — Chest0\2", s)
    s = re.sub(r'((?:property="og:description"|name="twitter:description") content=")[^"]*(")', lambda m: m.group(1) + desc + m.group(2), s)
    (ROOT / "pages/conditions-utilisation.html").write_text(s, encoding="utf-8")


LIEN_CGU = ' · <a href="/pages/conditions-utilisation.html">Conditions d\'utilisation</a>'


def ajout_lien_cgu(s):
    if "conditions-utilisation.html" in s:
        return s
    return re.sub(r'(<p class="footer-legal">.*?Mentions légales</a>)', lambda m: m.group(1) + LIEN_CGU, s, count=1, flags=re.S)


def maj_mentions(s):
    s = s.replace("les produits numériques et licences sont vendus via Gumroad, qui gère",
                  "les produits numériques et licences sont vendus via Gumroad et Payhip, qui gèrent")
    s = s.replace("selon ses propres conditions", "selon leurs propres conditions")
    s = s.replace("Dernière mise à jour : 8 décembre 2026.", "Dernière mise à jour : 18 décembre 2026. Voir aussi les <a href=\"conditions-utilisation.html\">conditions d'utilisation</a>.")
    return s


# ---------- 3. Favicon ----------
def ajout_favicon(rel, s):
    if re.search(r'rel="(shortcut )?icon"', s) or 'http-equiv="refresh"' in s:
        return s
    icone = "/jeux/games-studio/icon.svg" if rel.startswith("jeux/games-studio") else "/assets/icons/chest0-mark.svg"
    tag = f'<link rel="icon" href="{icone}" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/icons/chest0-icon-192.png">'
    return s.replace("</head>", tag + "</head>", 1)


# ---------- 4. Page 404 ----------
P404_MAIN = """<main class="container page-main">
        <section class="page-hero">
            <p class="section-label">Erreur 404</p>
            <h1>Cette page n’existe pas (ou plus)</h1>
            <p class="page-intro">Le lien est peut-être ancien ou mal recopié. Pas de souci : voici les chemins les plus utiles pour retrouver ce que vous cherchiez.</p>
            <div class="quick-links" data-cta="404-raccourcis">
                <a class="primary-cta" href="/">Retour à l’accueil</a>
                <a class="secondary-cta" href="/pages/articles.html">Le blog</a>
                <a class="secondary-cta" href="/guide/">Le guide gratuit</a>
            </div>
        </section>
        <section class="section" data-cta="404-univers">
            <p class="section-label">Trois univers</p>
            <h2>Que veniez-vous chercher ?</h2>
            <div class="univers-grid">
                <a class="univers-card" href="/bien-etre/"><span class="univers-ico">🌿</span><h3>Bien-être</h3><p>Sommeil, stress, élixirs, alimentation, sport et relations.</p></a>
                <a class="univers-card" href="/outils/"><span class="univers-ico">🛠️</span><h3>Outils &amp; logiciels</h3><p>Photo Cleaner, outils gratuits, jeux et comparateurs.</p></a>
                <a class="univers-card" href="/pro/"><span class="univers-ico">💼</span><h3>Pour les pros</h3><p>Des vidéos courtes pour faire connaître votre commerce.</p></a>
            </div>
        </section>
        <section class="section" data-cta="404-populaires">
            <p class="section-label">Les plus consultés</p>
            <h2>Les guides complets</h2>
            <div class="quick-links"><a class="secondary-cta" href="/bien-etre/sommeil/">😴 Mieux dormir</a><a class="secondary-cta" href="/bien-etre/stress/">🧘 Gérer son stress</a><a class="secondary-cta" href="/bien-etre/energie/">⚡ Retrouver de l’énergie</a><a class="secondary-cta" href="/bien-etre/elixirs/">🍋 Élixirs naturels</a><a class="secondary-cta" href="/bien-etre/repartie/">💬 Répartie et limites</a><a class="secondary-cta" href="/outils/calculateur-sommeil/">🧮 Calculateur de sommeil</a></div>
        </section>
    </main>"""


def maj_404(s):
    s = re.sub(r'(href|src)="assets/', r'\1="/assets/', s)
    s = re.sub(r"<main.*?</main>", lambda m: P404_MAIN, s, count=1, flags=re.S)
    if "og:image" not in s:
        s = s.replace("</head>", '<meta name="robots" content="noindex"><meta property="og:image" content="https://chest0.fr/assets/images/og/chest0-home.jpg"></head>', 1)
    return s


# ---------- 5. Finitions ----------
def og_jeux(s):
    if "og:image" in s:
        return s
    return s.replace("</head>", '<meta property="og:image" content="https://chest0.fr/assets/images/avatar/chest0-logo-1080.jpg"><meta name="twitter:card" content="summary"></head>', 1)


def proteger_email(s):
    morceaux = re.split(r"(<script\b.*?</script>|<head\b.*?</head>)", s, flags=re.S | re.I)
    for i, m in enumerate(morceaux):
        if i % 2 == 0:
            m = m.replace('href="mailto:' + EMAIL, 'href="' + MAILTO)
            morceaux[i] = re.sub(r"(>[^<]*?)" + re.escape(EMAIL), lambda x: x.group(1) + ENC, m)
    return "".join(morceaux)


def main():
    log = []
    rw("pages/apropos.html", maj_apropos) and log.append("confidentialité complétée")
    creer_cgu(); log.append("page conditions d'utilisation créée")
    rw("pages/mentions-legales.html", maj_mentions) and log.append("mentions légales mises à jour")
    n_cgu = n_fav = n_mail = 0
    for rel in pages():
        if rw(rel, ajout_lien_cgu):
            n_cgu += 1
        if rw(rel, lambda s, r=rel: ajout_favicon(r, s)):
            n_fav += 1
        if rel.startswith(("pages/", "carte/", "guide/", "pro/", "index.html", "photo-cleaner/index.html", "photo-cleaner/fr/")) and rw(rel, proteger_email):
            n_mail += 1
    log += [f"lien conditions ajouté au pied de {n_cgu} pages", f"favicon ajoutée à {n_fav} pages", f"adresse e-mail protégée sur {n_mail} pages"]
    rw("404.html", maj_404) and log.append("page 404 refaite")
    n_og = sum(rw(r, og_jeux) for r in pages() if r.startswith(("jeux/games-studio/fiches/", "jeux/games-studio/guides/")) or r in ("jeux/games-studio/mentions-legales.html", "jeux/games-studio/confidentialite.html"))
    log.append(f"image d'aperçu ajoutée à {n_og} pages des jeux")
    rw("jeux/games-studio/404.html", lambda s: s.replace('href="/jeux/"', 'href="/jeux/games-studio/"')) and log.append("lien cassé des jeux corrigé")
    sm = ROOT / "sitemap.xml"
    t = sm.read_text(encoding="utf-8")
    if "conditions-utilisation.html" not in t:
        t = t.replace("</urlset>", "  <url>\n    <loc>https://chest0.fr/pages/conditions-utilisation.html</loc>\n    <lastmod>2026-12-18</lastmod>\n  </url>\n</urlset>")
        sm.write_text(t, encoding="utf-8"); log.append("sitemap complété")
    print("\n".join(log))


if __name__ == "__main__":
    main()
