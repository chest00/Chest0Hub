#!/usr/bin/env python3
"""Pages piliers Chest0 (bien-etre/<theme>/index.html).

Chaque page pilier regroupe, pour un thème, l'essentiel à savoir, les articles
existants du blog classés par sous-thème, les outils gratuits et les produits.
Les titres des articles sont lus dans pages/articles.html : relancer ce script
après un changement de titre suffit.

    python3 scripts/build_piliers.py
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://chest0.fr"
DATE = "2026-12-17"

GUM = "https://fitfrenzy00.gumroad.com/l/"
AMZ = "https://www.amazon.fr/dp/"


def article_titles() -> dict[str, str]:
    """Adresse publique -> titre, d'après les cartes de pages/articles.html."""
    src = (ROOT / "pages/articles.html").read_text(encoding="utf-8")
    out = {}
    for href, title in re.findall(r'<a class="blog-card" href="([^"]+)".*?<h3>(.*?)</h3>', src, re.S):
        href = href.replace("../", "/")
        if not href.startswith("/"):
            href = "/pages/" + href
        out[href] = html.unescape(re.sub(r"<[^>]+>", "", title)).strip()
    return out


TITLES = article_titles()


def art(path: str) -> str:
    if path not in TITLES:
        raise SystemExit(f"Article introuvable dans le blog : {path}")
    return f'<li><a href="{path}">{html.escape(TITLES[path])}</a></li>'


def offer(img: str, alt: str, label: str, title: str, url: str, text: str, btn: str) -> str:
    ext = ' target="_blank" rel="noopener"' if url.startswith("http") else ""
    return (f'<aside class="post-offer"><a href="{url}"{ext}><img src="/{img}" alt="{html.escape(alt)}" width="1280" height="720" loading="lazy" decoding="async"></a>'
            f'<div class="post-offer-text"><p class="post-offer-label">{label}</p><p class="post-offer-title"><a href="{url}"{ext}>{title}</a></p>'
            f'<p>{text}</p><p><a class="post-offer-btn" href="{url}"{ext}>{btn}</a></p></div></aside>')


PILIERS = [
    {
        "slug": "sommeil", "rubrique": "sommeil", "emoji": "😴", "nom": "Sommeil",
        "titre": "Mieux dormir naturellement : le guide complet",
        "seo_title": "Mieux dormir naturellement : le guide complet du sommeil — Chest0",
        "desc": "Rythme, lumière, chambre, écrans, tisanes et cycles : tout ce qui aide vraiment à mieux dormir, avec nos articles, un calculateur et un journal gratuits.",
        "lead": "Vous vous endormez tard, vous vous réveillez la nuit ou vous vous levez déjà fatigué ? Ce guide rassemble l’essentiel pour retrouver un sommeil plus régulier : ce qui marche vraiment, dans quel ordre s’y prendre, et nos articles pour approfondir chaque point.",
        "note": "Ces repères sont généraux et ne remplacent pas un avis médical. Si vos difficultés durent depuis plusieurs mois, si vous ronflez fort avec des pauses respiratoires ou si vous vous endormez dans la journée sans le vouloir, parlez-en à votre médecin.",
        "essentiel": [
            ("Fixer l’heure du lever avant celle du coucher", "C’est l’heure du lever, tenue 7 jours sur 7, qui règle l’horloge interne. L’envie de dormir le soir devient alors plus régulière."),
            ("Prendre la lumière du matin, éviter les écrans le soir", "10 à 20 minutes de lumière extérieure dans l’heure qui suit le lever, et des écrans posés une heure avant le coucher."),
            ("Viser 7 à 9 heures, en cycles complets", "La plupart des adultes ont besoin de 5 à 6 cycles d’environ 90 minutes. Le calculateur ci-dessous vous donne l’heure de coucher correspondante."),
            ("Installer un rituel du soir", "Trois ou quatre gestes calmes, toujours dans le même ordre : douche tiède, boisson chaude sans caféine, lecture. La régularité compte plus que le contenu."),
            ("Ne pas lutter au lit", "Si le sommeil ne vient pas après une vingtaine de minutes, se lever, faire quelque chose de calme sous une lumière douce, puis revenir."),
        ],
        "outils_html": '<aside class="post-gift" data-cta="pilier-sommeil-outils"><p class="post-gift-title">🧮 Deux outils gratuits pour commencer ce soir</p><p>Le <a href="/outils/calculateur-sommeil/">calculateur de sommeil</a> vous donne l’heure de coucher qui tombe en fin de cycle. Le <a href="/outils/journal-sommeil/">journal du sommeil</a> vous aide à observer vos nuits pendant 7 jours. Gratuits, sans compte.</p><p><a class="post-offer-btn" href="/outils/calculateur-sommeil/">Calculer mon heure de coucher</a></p></aside>',
        "groupes": [
            ("Les bases d’un bon sommeil", ["/pages/mieux-dormir-12-habitudes.html", "/blog/lelixir-dether-quand-le-manque-de.html", "/blog/lelixir-de-photons-ton-rituel-de.html", "/blog/blog-post.html"]),
            ("Boissons et rituels du soir", ["/blog/tisane-pour-dormir-recettes.html", "/blog/elixir-a-la-cerise-acidulee-sommeil.html", "/blog/elixir-naturel-anti-stress-relaxation-profonde.html"]),
            ("Quand le stress empêche de dormir", ["/pages/calmer-le-stress-5-minutes.html", "/blog/lelixir-de-prana-le-secret-du-souffle.html"]),
        ],
        "offres": [
            offer("assets/images/products/reset-sommeil-cover.jpg", "Reset Sommeil 21 jours", "Pour être guidé", "Reset Sommeil 21 jours", GUM + "reset-sommeil",
                  "21 actions simples, une par jour, tirées des recommandations d’hygiène du sommeil, avec un mini-journal, une fiche « Ma routine du soir » et un bilan final.", "Découvrir le programme"),
            offer("assets/images/books/nuits-profondes.jpg", "Les Élixirs Nuits Profondes", "Pour le rituel du soir", "Livre : Les Élixirs Nuits Profondes", AMZ + "B0HTTC1F1F",
                  "40 boissons du soir sans caféine, avec les précautions de chaque plante. En ebook et en broché.", "Voir le livre sur Amazon"),
        ],
        "complement": 'Si c’est le stress qui vous tient éveillé, les 24 cartes SOS d’<a href="' + GUM + 'apaiser-stress" target="_blank" rel="noopener">Apaiser le stress en 5 minutes</a> complètent bien le programme.',
        "faq": [
            ("Combien d’heures faut-il dormir ?", "La plupart des adultes ont besoin de 7 à 9 heures par nuit. Le bon repère est de se sentir en forme dans la journée sans avoir besoin de rattraper le week-end."),
            ("À quelle heure se coucher pour se lever à 7 h ?", "Avec 5 cycles d’environ 90 minutes et 15 minutes d’endormissement, vers 23 h 15. Le calculateur de sommeil Chest0 fait le calcul pour n’importe quelle heure."),
            ("Les tisanes aident-elles vraiment à dormir ?", "Une boisson chaude sans caféine fait surtout partie d’un rituel apaisant. Certaines plantes comme la camomille ou la mélisse sont traditionnellement utilisées, mais leurs effets mesurés restent modestes."),
            ("Quand faut-il consulter ?", "Si les difficultés durent plusieurs semaines, retentissent sur la journée, ou s’accompagnent de ronflements avec pauses respiratoires ou de somnolence au volant, un avis médical s’impose."),
        ],
    },
    {
        "slug": "stress", "rubrique": "stress", "emoji": "🧘", "nom": "Stress & sérénité",
        "titre": "Gérer son stress au quotidien : le guide complet",
        "seo_title": "Gérer son stress naturellement : le guide complet — Chest0",
        "desc": "Respiration, charge mentale, plantes et habitudes : les méthodes simples qui aident vraiment à apaiser le stress au quotidien, avec nos articles et outils.",
        "lead": "Le stress fait partie de la vie, mais quand il s’installe, il pèse sur le sommeil, l’énergie et les relations. Ce guide réunit ce qui aide vraiment à le faire redescendre, dans l’instant et dans la durée, avec nos articles pour aller plus loin.",
        "note": "Ces conseils ne remplacent pas un accompagnement. Si l’anxiété vous empêche de vivre normalement depuis plusieurs semaines, ou en cas d’idées noires, parlez-en à votre médecin ou appelez le 3114 (numéro national, gratuit, 24 h/24).",
        "essentiel": [
            ("Dans l’instant : ralentir la respiration", "Expirer plus longtemps qu’on inspire, par le nez, pendant 2 à 5 minutes, aide le corps à sortir du mode alerte. C’est la technique la plus simple et la plus rapide."),
            ("Vider sa tête sur papier", "Écrire ce qui tourne en boucle, avec pour chaque point une petite prochaine étape, réduit la rumination, surtout le soir."),
            ("Alléger la charge mentale", "Rendre visibles les tâches invisibles, puis les répartir vraiment, plutôt que de tout garder en tête."),
            ("Bouger chaque jour", "Une marche rapide ou quelques minutes d’activité physique font partie des moyens les mieux étudiés pour diminuer le stress ressenti."),
            ("Prudence avec les plantes « anti-stress »", "Ashwagandha, rhodiola et autres adaptogènes ont des effets étudiés mais modestes, et des contre-indications réelles. Nos articles détaillent ce qui est prouvé et les précautions."),
        ],
        "outils_html": '<aside class="post-gift" data-cta="pilier-stress-outils"><p class="post-gift-title">🎁 Pour commencer gratuitement</p><p>Recevez le guide gratuit « 5 élixirs pour bien démarrer », avec des boissons simples pour vos pauses calmes de la journée.</p><p><a class="post-offer-btn" href="/guide/">Recevoir le guide gratuit</a></p></aside>',
        "groupes": [
            ("Apaiser le stress tout de suite", ["/pages/calmer-le-stress-5-minutes.html", "/blog/lelixir-de-prana-le-secret-du-souffle.html", "/blog/lelixir-de-serenite-transmuter-le.html"]),
            ("Charge mentale et organisation", ["/pages/charge-mentale-repartir.html", "/pages/organiser-son-annee-2027.html", "/blog/detox-dopamine-concentration-fatigue-mentale-focus.html"]),
            ("Plantes et boissons apaisantes : ce que l’on sait", ["/blog/elixir-naturel-anti-stress-relaxation-profonde.html", "/blog/elixir-au-tulsi-basilic-sacre.html", "/blog/elixir-lashwagandha-le-rituel-naturel.html", "/blog/elixir-au-rhodiola-rosea-le-rituel.html"]),
            ("Équilibre corps et esprit", ["/blog/harmonie-corps-esprit-vitalite-sante-naturelle.html"]),
        ],
        "offres": [
            offer("assets/images/products/apaiser-stress-cover.jpg", "Apaiser le stress en 5 minutes", "Pour les moments difficiles", "Apaiser le stress en 5 minutes", GUM + "apaiser-stress",
                  "24 cartes SOS à garder sur soi et un plan anti-stress simple, pour savoir quoi faire quand la tension monte.", "Découvrir les cartes"),
            offer("assets/images/products/charge-mentale-cover.jpg", "Kit Charge mentale", "Pour alléger le quotidien", "Charge mentale · le kit pour la partager", GUM + "charge-mentale",
                  "Inventaire des tâches, répartition et planning familial : de quoi rendre visible ce qui pèse, puis le partager.", "Découvrir le kit"),
        ],
        "complement": 'En livre : <a href="' + AMZ + 'B0H4QPN1V9" target="_blank" rel="noopener">40 Élixirs Anti-Stress Naturels</a>, des boissons simples pour vos pauses calmes. Et si le stress vous empêche de dormir, voyez notre <a href="/bien-etre/sommeil/">guide du sommeil</a>.',
        "faq": [
            ("Comment calmer le stress en 5 minutes ?", "La respiration lente, en allongeant l’expiration, est le moyen le plus rapide : 2 à 5 minutes suffisent souvent à faire redescendre la tension. Notre article détaille 6 techniques simples."),
            ("Les plantes adaptogènes sont-elles efficaces ?", "Certaines, comme l’ashwagandha ou la rhodiola, ont des effets étudiés mais modestes sur le stress perçu. Elles ont aussi des contre-indications : demandez conseil à un professionnel si vous prenez un traitement, êtes enceinte ou avez une maladie chronique."),
            ("Qu’est-ce que la charge mentale ?", "C’est le fait de penser à tout, anticiper et organiser, souvent sans que cela se voie. La rendre visible puis la répartir est la première étape pour l’alléger."),
            ("Quand faut-il consulter ?", "Quand le stress ou l’anxiété durent plusieurs semaines et empêchent de dormir, de travailler ou de profiter de la vie. En cas d’idées noires, appelez le 3114."),
        ],
    },
    {
        "slug": "repartie", "rubrique": "relations", "emoji": "💬", "nom": "Répartie & relations",
        "titre": "Avoir de la répartie et poser ses limites : le guide complet",
        "seo_title": "Avoir de la répartie et poser ses limites : le guide complet — Chest0",
        "desc": "Répondre à une remarque blessante, dire non sans culpabiliser, déjouer les manipulations : méthodes, phrases prêtes à l’emploi, quiz et jeu gratuits.",
        "lead": "Vous trouvez toujours la bonne réponse… une heure trop tard ? La répartie n’est pas un don : c’est une habitude qui s’entraîne. Ce guide rassemble nos méthodes pour répondre avec calme, poser des limites et repérer les pièges relationnels, avec des exemples concrets.",
        "note": "Ces méthodes visent des échanges du quotidien. En cas de harcèlement ou de violence, au travail ou à la maison, faites-vous aider : médecin, représentant du personnel, ou le 3919 pour les violences conjugales.",
        "essentiel": [
            ("Faire une pause avant de répondre", "Une respiration, un silence de deux secondes : c’est souvent ce qui sépare une réplique juste d’une réaction regrettée. C’est le cœur de la méthode PAUSE."),
            ("Répondre au fait, pas à l’émotion", "Reformuler calmement ce qui vient d’être dit (« Tu dis que… ») désamorce beaucoup de remarques, sans entrer dans le conflit."),
            ("Dire non en trois temps", "Reconnaître la demande, refuser clairement, proposer éventuellement autre chose. Sans se justifier longuement."),
            ("Repérer les pièges", "Critique vague, chantage affectif, rumeur sans source, faux service rendu : nommer le piège aide à ne pas y tomber."),
            ("S’entraîner à froid", "Préparer quelques phrases pour les situations qui reviennent, et s’exercer avec le quiz et le jeu ci-dessous."),
        ],
        "outils_html": '<aside class="post-gift" data-cta="pilier-repartie-outils"><p class="post-gift-title">🎯 S’entraîner gratuitement</p><p>Découvrez votre profil avec le <a href="/outils/quiz-repartie/">quiz de répartie</a>, puis testez vos réflexes avec le jeu <a href="/jeux/bonne-replique/">Bonne réplique ou pas ?</a></p><p><a class="post-offer-btn" href="/outils/quiz-repartie/">Faire le quiz</a></p></aside>',
        "groupes": [
            ("Répondre sur le moment", ["/blog/comment-avoir-de-la-repartie-methode-pause.html", "/blog/remarque-blessante-que-repondre.html", "/blog/couper-la-parole-reunion-reagir.html"]),
            ("Poser ses limites", ["/pages/dire-non-sans-culpabiliser.html", "/pages/charge-mentale-repartir.html"]),
        ],
        "offres": [
            offer("assets/images/books/art-de-la-repartie-e87de8e2.jpeg", "L’Art de la Répartie", "Tome 1 de la série Intelligence relationnelle", "Livre : L’Art de la Répartie", AMZ + "B0HQ1F7Q17",
                  "Des situations concrètes et les réponses justes pour ne plus rester sans voix. Suivi de « Les Limites du respect » (tome 2) et « Décrypter les jeux psychologiques » (tome 3).", "Voir le livre sur Amazon"),
            offer("assets/images/products/mots-justes-cover.jpg", "Les mots justes", "À garder sous la main", "Les mots justes · 60 cartes", GUM + "mots-justes",
                  "60 cartes pour dire non et poser ses limites, avec la phrase à dire pour chaque situation.", "Découvrir les cartes"),
        ],
        "complement": 'La suite de la série : <a href="' + AMZ + 'B0HQNVJ4J2" target="_blank" rel="noopener">Les Limites du respect</a> (tome 2) et <a href="' + AMZ + 'B0HR1GZYQR" target="_blank" rel="noopener">Décrypter les jeux psychologiques</a> (tome 3). Vous préférez écouter ? Le <a href="' + GUM + 'pack-audio-tomes-1-2" target="_blank" rel="noopener">pack livres audio tomes 1 et 2</a>.',
        "faq": [
            ("Comment avoir plus de répartie ?", "En préparant à l’avance des réponses aux situations qui reviennent, en marquant une courte pause avant de répondre et en s’entraînant. La méthode PAUSE détaille ces étapes."),
            ("Que répondre à une remarque blessante ?", "Rester factuel et calme : nommer ce qui vient d’être dit, dire son ressenti en une phrase, puis clore. Notre article propose 12 phrases prêtes à l’emploi."),
            ("Comment dire non sans culpabiliser ?", "Reconnaître la demande, refuser clairement, et éventuellement proposer une alternative, sans longue justification. Un non posé calmement préserve la relation."),
            ("Que faire quand on me coupe la parole en réunion ?", "Reprendre la parole en nommant le fait (« Je termine mon point »), puis continuer. Notre article donne 5 façons de le faire sans conflit."),
        ],
    },
    {
        "slug": "energie", "rubrique": "elixirs", "emoji": "⚡", "nom": "Énergie & vitalité",
        "titre": "Retrouver de l’énergie naturellement : le guide complet",
        "seo_title": "Retrouver de l’énergie naturellement : le guide complet — Chest0",
        "desc": "Fatigue, coups de mou, concentration : les leviers qui redonnent vraiment de l’énergie (sommeil, lumière, mouvement, alimentation), avec nos articles et programmes.",
        "lead": "Fatigué dès le matin, coup de barre après le déjeuner, difficulté à se concentrer ? Avant de chercher un produit miracle, quelques leviers simples font souvent la plus grande différence. Ce guide les rassemble, avec nos articles et des boissons maison pour une énergie plus stable.",
        "note": "Une fatigue qui dure plus de quelques semaines, qui s’aggrave ou qui s’accompagne d’autres signes (essoufflement, perte de poids, tristesse persistante) doit être signalée à un médecin : une carence ou une maladie peuvent en être la cause.",
        "essentiel": [
            ("Le sommeil d’abord", "Aucune boisson ne compense des nuits trop courtes. Un lever régulier et 7 à 9 heures de sommeil restent la base de l’énergie."),
            ("La lumière du matin", "S’exposer au jour dès le lever aide l’horloge interne à distinguer le jour de la nuit : plus d’entrain le matin, plus de sommeil le soir."),
            ("Bouger, même un peu", "La sédentarité fatigue. Quelques pauses actives dans la journée et une marche quotidienne redonnent souvent de l’élan."),
            ("Boire et manger régulièrement", "Une hydratation suffisante et des repas équilibrés évitent bien des coups de mou. Le café a sa place, mais avant 14 h."),
            ("Des boissons maison pour une énergie douce", "Thé vert, matcha, gingembre ou betterave : nos articles détaillent ce que chaque ingrédient apporte vraiment, et les précautions."),
        ],
        "outils_html": '<aside class="post-gift" data-cta="pilier-energie-outils"><p class="post-gift-title">🎁 Deux points de départ gratuits</p><p>Faites le point sur vos habitudes avec l’outil <a href="/outils/equilibre-quotidien/">Mon équilibre quotidien</a>, puis organisez vos <a href="/outils/pauses-actives/">pauses actives</a>. Et pour vos boissons du matin : le guide gratuit « 5 élixirs pour bien démarrer ».</p><p><a class="post-offer-btn" href="/guide/">Recevoir le guide gratuit</a></p></aside>',
        "groupes": [
            ("Comprendre et relancer son énergie", ["/pages/retrouver-energie-7-jours.html", "/blog/fatigue-chronique-brouillard-mental-protocole-energie-vitalite.html", "/blog/guide-vitalite-energie-metabolisme-bien-etre.html", "/blog/lelixir-de-photons-ton-rituel-de.html"]),
            ("Bouger et s’hydrater", ["/blog/blog-post_12.html", "/blog/alimentation-activite-physique-sedentarite-sommeil.html", "/blog/lelixir-de-source-lart-dhydrater-ses.html"]),
            ("Boissons pour une énergie douce", ["/blog/elixir-au-matcha-energie-douce.html", "/blog/elixir-vitalite-clarte-mentale-au-vert.html", "/blog/lelixir-au-gingembre-lalchimie-du-feu.html", "/blog/elixir-a-la-betterave-endurance-naturelle.html", "/blog/elixir-la-maca-du-perou-le-rituel.html"]),
        ],
        "offres": [
            offer("assets/images/products/pack-vitalite-totale-cover.jpg", "Pack Vitalité Totale", "Pour être guidé 7 jours", "Pack Vitalité Totale", GUM + "PackVitaliteTotale",
                  "7 jours pour retrouver votre énergie : un plan jour par jour, des recettes simples et des fiches de suivi.", "Découvrir le pack"),
            offer("assets/images/books/memoire-focus.jpg", "40 Élixirs Mémoire & Focus", "Pour la concentration", "Livre : 40 Élixirs Mémoire & Focus", AMZ + "B0HTYBB9LG",
                  "40 recettes aux plantes pour les journées de travail et les coups de mou de l’après-midi, avec les précautions de chaque plante.", "Voir le livre sur Amazon"),
        ],
        "complement": 'Pour aller plus loin en cuisine : <a href="' + AMZ + 'B0H9Y8KM9F" target="_blank" rel="noopener">Les Élixirs Étincelle Vitale</a>. Et si la fatigue vient de nuits trop courtes, commencez par notre <a href="/bien-etre/sommeil/">guide du sommeil</a>.',
        "faq": [
            ("Comment retrouver de l’énergie rapidement ?", "Sortir quelques minutes à la lumière du jour, boire un verre d’eau et bouger un peu donnent souvent un regain rapide. Dans la durée, le sommeil régulier reste le levier principal."),
            ("Le matcha donne-t-il plus d’énergie que le café ?", "Le matcha contient moins de caféine qu’un expresso et de la L-théanine, associée à une énergie plus douce. Notre article donne la dose de caféine et une recette."),
            ("Pourquoi suis-je fatigué après le déjeuner ?", "Une baisse de vigilance en début d’après-midi est normale. Un repas plus léger, une courte marche ou une sieste de 20 minutes maximum aident."),
            ("Quand faut-il consulter pour la fatigue ?", "Si elle dure plus de quelques semaines, s’aggrave ou s’accompagne d’autres signes. Une prise de sang peut révéler une carence, par exemple en fer."),
        ],
    },
    {
        "slug": "elixirs", "rubrique": "elixirs", "emoji": "🍋", "nom": "Élixirs naturels",
        "titre": "Élixirs naturels : le guide complet pour bien commencer",
        "seo_title": "Élixirs naturels : recettes, bienfaits réels et précautions — Chest0",
        "desc": "Infusions, décoctions, laits végétaux et jus maison : comment préparer ses élixirs, ce que disent vraiment les études et les précautions à connaître.",
        "lead": "Un élixir, chez Chest0, c’est simplement une boisson maison préparée avec des plantes, des épices ou des fruits : infusion, décoction, lait végétal ou jus. Ce guide explique comment bien les préparer, ce qu’on peut en attendre réellement, et rassemble nos recettes par objectif.",
        "note": "Les plantes ne sont pas anodines. Enceinte ou allaitante, sous traitement (anticoagulants, antidépresseurs, médicaments du cœur ou de la tension…), ou en cas de maladie chronique, demandez l’avis d’un médecin ou d’un pharmacien avant une consommation régulière.",
        "essentiel": [
            ("Infusion ou décoction ?", "Les feuilles et les fleurs s’infusent : eau frémissante versée dessus, 5 à 10 minutes à couvert. Les racines, écorces et graines se préparent en décoction : 10 à 15 minutes de petite ébullition."),
            ("Une recette = un objectif", "Le soir, des plantes sans caféine ; le matin, du thé vert, du matcha ou du gingembre ; après le repas, du fenouil ou de la menthe."),
            ("Des attentes réalistes", "La plupart des élixirs apportent surtout de l’hydratation, du goût et un moment de pause. Nos articles distinguent ce qui est prouvé de ce qui relève de l’usage traditionnel."),
            ("Les précautions d’abord", "Quelques ingrédients courants ont de vraies contre-indications : réglisse et tension, curcuma et anticoagulants, pamplemousse et médicaments. Chaque article les détaille."),
            ("La régularité plutôt que les doses fortes", "Une tasse par jour, dans un rituel, vaut mieux que de grandes quantités d’un ingrédient « miracle »."),
        ],
        "outils_html": '<aside class="post-gift" data-cta="pilier-elixirs-outils"><p class="post-gift-title">🍵 L’appli Mon élixir du jour</p><p>Choisissez votre objectif et recevez en 3 touches un élixir adapté, avec les quantités et la préparation. Le profil de sécurité écarte automatiquement les recettes déconseillées (grossesse, traitements, allergies). 3 élixirs gratuits par jour. Et pour démarrer : le <a href="/guide/">guide gratuit « 5 élixirs pour bien démarrer »</a>.</p><p><a class="post-offer-btn" href="/apps/elixir/">Ouvrir l’appli gratuite</a></p></aside>',
        "groupes": [
            ("Les bases et les épices", ["/blog/elixirs-naturels-epices-vitalite-sante-naturelle.html", "/blog/lelixir-au-gingembre-lalchimie-du-feu.html", "/blog/elixir-naturel-laurier-cannelle-bien-etre.html", "/blog/lelixir-aux-clous-de-girofle-un.html"]),
            ("Le soir et le sommeil", ["/blog/tisane-pour-dormir-recettes.html", "/blog/elixir-a-la-cerise-acidulee-sommeil.html", "/blog/elixir-au-rooibos-sans-theine.html", "/blog/elixir-au-tulsi-basilic-sacre.html"]),
            ("Après le repas", ["/blog/elixir-au-fenouil-digestion-douce.html", "/blog/elixir-a-la-menthe-poivree-apres-repas.html", "/blog/elixir-au-pissenlit-racine-torrefiee.html"]),
            ("L’hiver", ["/blog/elixir-aux-baies-de-sureau-hiver.html", "/blog/elixir-doignon-revitalisant-elixir.html", "/blog/elixir-anti-rhume-naturel-immunite.html", "/blog/elixir-a-l-argousier-vitamine-c.html"]),
            ("Les « super-aliments » : ce qu’on sait vraiment", ["/blog/elixir-aux-baies-de-goji-un-puissant.html", "/blog/elixir-au-moringa-un-concentre-naturel.html", "/blog/elixir-au-reishi-le-rituel-adaptogene.html", "/blog/spiruline-un-super-aliment.html"]),
        ],
        "offres": [
            offer("assets/images/books/digital-book-227d2acd.jpeg", "Les Élixirs Étincelle Vitale", "Le livre de recettes", "Livre : Les Élixirs Étincelle Vitale", AMZ + "B0H9Y8KM9F",
                  "Une quarantaine d’élixirs pour l’énergie au quotidien, avec ingrédients, préparation et précautions pour chaque recette.", "Voir le livre sur Amazon"),
            offer("assets/images/books/nuits-profondes.jpg", "Les Élixirs Nuits Profondes", "Pour le soir", "Livre : Les Élixirs Nuits Profondes", AMZ + "B0HTTC1F1F",
                  "40 boissons du soir sans caféine pour accompagner votre rituel du coucher.", "Voir le livre sur Amazon"),
        ],
        "complement": 'Toute la collection : <a href="' + AMZ + 'B0H4QPN1V9" target="_blank" rel="noopener">40 Élixirs Anti-Stress</a>, <a href="' + AMZ + 'B0HTYBB9LG" target="_blank" rel="noopener">40 Élixirs Mémoire &amp; Focus</a> et <a href="' + AMZ + 'B0G1N6KDBJ" target="_blank" rel="noopener">Élixirs naturels : Immunité avancée</a>. Voir aussi la page <a href="/pages/livres.html">Livres</a>.',
        "faq": [
            ("Qu’est-ce qu’un élixir naturel ?", "Chez Chest0, c’est une boisson maison à base de plantes, d’épices ou de fruits : infusion, décoction, lait végétal ou jus. Rien de magique : une façon agréable de s’hydrater et de s’accorder une pause."),
            ("Les élixirs remplacent-ils un traitement ?", "Non. Ils peuvent accompagner une bonne hygiène de vie, mais ne soignent pas une maladie et ne remplacent jamais un traitement prescrit."),
            ("Combien de tasses par jour ?", "Une à deux tasses d’une même plante suffisent en général. Variez les recettes plutôt que d’augmenter les doses, et respectez les précautions de chaque article."),
            ("Peut-on en boire enceinte ?", "Certaines plantes sont déconseillées pendant la grossesse et l’allaitement. Demandez toujours l’avis de votre médecin ou de votre sage-femme avant une consommation régulière."),
        ],
    },
]

NAV = """    <header class="site-header">
    <nav class="main-navigation">
        <a class="nav-brand" data-profile="brand" href="/">Chest0</a>
        <div class="nav-links desktop-navigation">
            <a href="/">Accueil</a>
            <div class="nav-dd"><a href="/bien-etre/" aria-current="page" class="nav-dd-toggle">Bien-être</a><div class="nav-dd-menu"><a href="/pages/articles.html">Blog</a><a href="/pages/livres.html">Livres</a><a href="/pages/produits.html">Produits</a><a href="/pages/podcast.html">Podcast</a><a href="/guide/">Guide gratuit</a></div></div>
            <a href="/outils/">Outils &amp; logiciels</a>
            <a href="/pro/">Pour les pros</a>
            <a href="/pages/apropos.html">À propos</a>
        </div>
        <button class="mobile-menu-button" type="button" aria-label="Ouvrir le menu" aria-expanded="false"><img src="/assets/icons/menu.svg" alt="" width="24" height="24"></button>
    </nav>
</header>
<div class="mobile-menu-overlay" aria-hidden="true"></div>
<aside class="mobile-menu" aria-label="Navigation mobile">
    <div class="mobile-menu-header"><strong data-profile="brand">Chest0</strong><button class="mobile-menu-close" type="button" aria-label="Fermer le menu"><img src="/assets/icons/close.svg" alt="" width="24" height="24"></button></div>
    <nav class="mobile-menu-links">
        <a href="/">Accueil</a>
        <a href="/bien-etre/" aria-current="page">Bien-être</a>
        <a href="/pages/articles.html" class="mobile-sub">Blog</a>
        <a href="/pages/livres.html" class="mobile-sub">Livres</a>
        <a href="/pages/produits.html" class="mobile-sub">Produits</a>
        <a href="/pages/podcast.html" class="mobile-sub">Podcast</a>
        <a href="/guide/" class="mobile-sub">Guide gratuit</a>
        <a href="/outils/">Outils &amp; logiciels</a>
        <a href="/pro/">Pour les pros</a>
        <a href="/pages/apropos.html">À propos</a>
    </nav>
</aside>
"""

FOOTER = """    <footer>
        <div class="footer-content">
            <strong data-profile="brand">Chest0</strong>
            <p>© <span id="current-year"></span> <span data-profile="copyright">Chest0 JM.S.</span></p>
            <p class="footer-partner"><a href="/pages/produits.html#partenaires">Devenir partenaire (30&nbsp;% de commission)</a></p>
            <p class="footer-legal"><a href="/pages/mentions-legales.html">Mentions légales</a> · <a href="/pages/conditions-utilisation.html">Conditions d'utilisation</a> · <a href="/pages/apropos.html#confidentialite">Confidentialité</a></p>
            <a href="/">Retour à l'accueil</a>
        </div>
    </footer>
    <script src="/assets/js/data-engine.js" defer></script>
    <script src="/assets/js/app.js" defer></script>
<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "da47366b38854facbcf7a561aade9a47"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
"""

STYLE = """<style>
.pilier-sommaire{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.2rem 0 0;padding:0;list-style:none}
.pilier-sommaire a{display:inline-block;padding:.4rem .85rem;border-radius:999px;border:1px solid rgba(212,167,44,.35);text-decoration:none;font-size:.9rem}
.pilier-cles{counter-reset:cle;list-style:none;padding:0}
.pilier-cles li{counter-increment:cle;position:relative;padding:.2rem 0 .9rem 2.6rem}
.pilier-cles li::before{content:counter(cle);position:absolute;left:0;top:.15rem;width:1.8rem;height:1.8rem;border-radius:50%;background:#d4a72c;color:#111;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:.9rem}
.pilier-cles strong{display:block}
.pilier-groupe ul{padding-left:1.1rem}
.pilier-groupe li{margin:.35rem 0}
.pilier-faq details{border-bottom:1px solid rgba(255,255,255,.12);padding:.8rem 0}
.pilier-faq summary{cursor:pointer;font-weight:700}
.pilier-autres{display:flex;flex-wrap:wrap;gap:.5rem}
.pilier-autres a{padding:.45rem .9rem;border-radius:999px;border:1px solid rgba(255,255,255,.18);text-decoration:none}
</style>"""


def page(p: dict) -> str:
    url = f"{BASE}/bien-etre/{p['slug']}/"
    n_art = sum(len(g[1]) for g in p["groupes"])
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]}
    art_ld = {"@context": "https://schema.org", "@type": "Article", "headline": p["titre"], "description": p["desc"],
              "image": f"{BASE}/assets/images/og/chest0-{p['rubrique']}.jpg", "datePublished": DATE, "dateModified": DATE,
              "inLanguage": "fr-FR", "author": {"@type": "Person", "name": "Chest0", "url": f"{BASE}/pages/apropos.html"},
              "publisher": {"@type": "Organization", "name": "Chest0", "url": f"{BASE}/"}, "mainEntityOfPage": url}
    bc_ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Accueil", "item": f"{BASE}/"},
        {"@type": "ListItem", "position": 2, "name": "Bien-être", "item": f"{BASE}/bien-etre/"},
        {"@type": "ListItem", "position": 3, "name": p["nom"], "item": url}]}
    ld = json.dumps([art_ld, bc_ld, faq_ld], ensure_ascii=False, indent=1)
    e = html.escape
    cles = "".join(f"<li><strong>{e(t)}</strong>{e(d)}</li>" for t, d in p["essentiel"])
    groupes = "".join(
        f'<section class="pilier-groupe" id="g{i}"><h3>{e(titre)}</h3><ul>{"".join(art(a) for a in arts)}</ul></section>'
        for i, (titre, arts) in enumerate(p["groupes"], 1))
    sommaire = ('<ul class="pilier-sommaire"><li><a href="#essentiel">L’essentiel</a></li><li><a href="#articles">Nos articles</a></li>'
                '<li><a href="#aller-plus-loin">Aller plus loin</a></li><li><a href="#faq">Questions fréquentes</a></li></ul>')
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in p["faq"])
    autres = "".join(f'<a href="/bien-etre/{o["slug"]}/">{o["emoji"]} {e(o["nom"])}</a>' for o in PILIERS if o is not p)
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="{e(p['desc'])}">
<title>{e(p['seo_title'])}</title>
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(p['titre'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:type" content="article">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="Chest0 Hub">
<meta property="og:locale" content="fr_FR">
<meta property="og:image" content="{BASE}/assets/images/og/chest0-{p['rubrique']}.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(p['titre'])}">
<meta name="twitter:description" content="{e(p['desc'])}">
<meta name="twitter:image" content="{BASE}/assets/images/og/chest0-{p['rubrique']}.jpg">
<script type="application/ld+json">
{ld}
</script>
<link rel="icon" href="/assets/icons/chest0-mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/articles.css">
{STYLE}
<script src="/assets/js/analytics.js" defer></script>
<meta name="chest0-rubrique" content="{p['rubrique']}">
</head>
<body>
{NAV}
    <main class="container page-main">
<nav class="crumbs" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="/bien-etre/">Bien-être</a> › <span>{e(p['nom'])}</span></nav>
<article class="post">
<header class="post-head"><p class="section-label">{p['emoji']} Guide complet · {n_art} articles réunis</p><h1>{e(p['titre'])}</h1><p class="post-meta">Par Chest0 · mis à jour le 17 décembre 2026</p>{sommaire}</header>
<div class="post-body">
<p class="lead">{e(p['lead'])}</p>
<p class="note">{e(p['note'])}</p>
<h2 id="essentiel">L’essentiel en 5 points</h2>
<ol class="pilier-cles">{cles}</ol>
{p['outils_html']}
<h2 id="articles">Nos articles, par sujet</h2>
{groupes}
<p><a href="/pages/articles.html#{p['rubrique']}">Tous les articles de la rubrique →</a></p>
<h2 id="aller-plus-loin">Aller plus loin</h2>
{''.join(p['offres'])}
<p>{p['complement']}</p>
<h2 id="faq">Questions fréquentes</h2>
<div class="pilier-faq">{faq}</div>
</div>
<aside class="post-more"><h2>Les autres guides complets</h2><div class="pilier-autres" data-cta="piliers-autres">{autres}</div><p><a href="/bien-etre/">← Tout l’univers Bien-être</a> · <a href="/pages/articles.html">Tout le blog</a></p></aside>
</article>
</main>

{FOOTER}"""


def main() -> None:
    for p in PILIERS:
        out = ROOT / "bien-etre" / p["slug"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page(p), encoding="utf-8")
        print("écrit :", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
