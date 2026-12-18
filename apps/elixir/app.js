import {
  store, license, dailyQuota, setupInstall, registerSW, track, esc, toast, sheet, unlockSheet, today,
} from '../socle/chest0-apps.js';
import {
  OBJECTIFS, SITUATIONS, SITUATION_COURTE, PREUVE, candidates, pickOfDay, scale, shoppingList, weekProgram,
} from './engine.mjs';

const APP = 'elixir';
// Mettre l'adresse de la fiche Gumroad quand elle existe : 'https://fitfrenzy00.gumroad.com/l/elixir-du-jour'
const BUY_URL = null;
const PRICE = '7,99 €';
const FREE_PER_DAY = 3;
const FREE_FAVS = 5;
const PERKS = [
  'Toute la bibliothèque d\'élixirs, sans limite par jour',
  'Favoris illimités',
  'Liste de courses automatique',
  'Programme de 7 jours selon votre objectif',
  'Quantités pour 1 à 4 personnes',
  'Image à partager de votre recette',
];
const DISCLAIMER = 'Ces recettes relèvent du bien-être et de l\'usage traditionnel. Elles ne remplacent pas un avis médical, un diagnostic ni un traitement. En cas de doute, de grossesse ou de traitement en cours, demandez conseil à votre médecin ou à votre pharmacien.';

const s = store(APP);
const lic = license(APP);
const quota = dailyQuota(APP, 'recettes', FREE_PER_DAY);
const view = document.getElementById('view');
let DATA = null;
let flow = { objectif: null, familles: [], index: 0, portions: 1 };

const complet = () => lic.isUnlocked();
const profile = () => s.get('profil', { situations: [], allergies: [], fait: false });
const favs = () => s.get('favoris', []);
const byId = (id) => DATA.recettes.find((r) => r.id === id);

function offer(reason) {
  unlockSheet({ app: APP, lic, buyUrl: BUY_URL, price: PRICE, perks: PERKS, reason, onUnlock: () => { badge(); render(current); } });
}

function badge() { document.getElementById('badge').hidden = !complet(); }

/* ---------------- Écrans ---------------- */
const screens = {
  accueil() {
    const p = profile();
    if (!p.fait) return screens.bienvenue();
    if (!flow.objectif) {
      view.innerHTML = `
        <div class="hello"><p class="step">Étape 1 sur 3</p><h2>Quel est votre objectif aujourd'hui ?</h2></div>
        <div class="c0-grid">${OBJECTIFS.map((o) => `
          <button class="c0-tile" data-obj="${o.id}"><span class="ico" aria-hidden="true">${o.ico}</span><b>${esc(o.label)}</b></button>`).join('')}
        </div>
        ${complet() ? '<button class="c0-btn" id="prog" style="margin-top:1rem">📅 Mon programme de 7 jours</button>' : ''}
        <p class="c0-small" style="margin-top:1rem">${complet() ? 'Version complète : toute la bibliothèque est ouverte.' : `Version gratuite : ${quota.left()} recette${quota.left() > 1 ? 's' : ''} à découvrir aujourd'hui.`}</p>
        <p class="c0-disclaimer">${esc(DISCLAIMER)}</p>`;
      view.querySelectorAll('[data-obj]').forEach((b) => b.onclick = () => {
        flow = { ...flow, objectif: b.dataset.obj, familles: [], index: 0 };
        track('elixir_objectif', { objectif: b.dataset.obj });
        render('accueil');
      });
      view.querySelector('#prog')?.addEventListener('click', () => render('programme'));
      return;
    }
    if (flow.etape !== 'recette') return screens.ingredients();
    return screens.recette();
  },

  bienvenue() {
    view.innerHTML = `
      <div class="hello"><h2>Bienvenue 👋</h2>
      <p>En 3 touches, vous recevez un élixir adapté à votre objectif, avec les quantités et la préparation.</p></div>
      <div class="c0-card"><b>D'abord, votre sécurité (30 secondes).</b>
      <p class="c0-small">Certaines plantes ne conviennent pas pendant la grossesse ou avec certains médicaments. L'appli écarte automatiquement les recettes à risque pour vous. Ces réponses restent uniquement sur votre téléphone.</p>
      <button class="c0-btn c0-gold" id="go-prof">Remplir mon profil de sécurité</button>
      <button class="c0-btn" id="none">Aucune situation particulière me concerne</button></div>`;
    view.querySelector('#go-prof').onclick = () => render('profil');
    view.querySelector('#none').onclick = () => { s.set('profil', { situations: [], allergies: [], fait: true }); render('accueil'); };
  },

  ingredients() {
    const o = OBJECTIFS.find((x) => x.id === flow.objectif);
    view.innerHTML = `
      <div class="hello"><p class="step">Étape 2 sur 3 · ${esc(o.label)}</p><h2>Qu'avez-vous sous la main ?</h2>
      <p>Touchez une ou plusieurs familles, ou « Peu importe ».</p></div>
      <div class="c0-chips">${DATA.familles.map((f) => `
        <button class="c0-chip" data-fam="${f.id}" aria-pressed="${flow.familles.includes(f.id)}">${esc(f.label)}</button>`).join('')}</div>
      <div style="margin-top:1.2rem">
        <button class="c0-btn c0-gold" id="voir">${flow.familles.length ? 'Voir mon élixir' : 'Peu importe, montrez-moi'}</button>
        <button class="c0-btn" id="back">← Changer d'objectif</button>
      </div>`;
    view.querySelectorAll('[data-fam]').forEach((b) => b.onclick = () => {
      const f = b.dataset.fam;
      flow.familles = flow.familles.includes(f) ? flow.familles.filter((x) => x !== f) : [...flow.familles, f];
      screens.ingredients();
    });
    view.querySelector('#voir').onclick = () => { flow.etape = 'recette'; flow.index = 0; render('accueil'); };
    view.querySelector('#back').onclick = () => { flow = { ...flow, objectif: null, etape: null }; render('accueil'); };
  },

  recette(forced) {
    const res = candidates(DATA, profile(), { objectif: flow.objectif, familles: flow.familles, complet: complet() });
    let list = res.recettes;
    if (!list.length && flow.familles.length) {
      view.innerHTML = `<div class="empty"><p>Aucun élixir de cet objectif avec ces ingrédients${res.ecartees.length ? ' qui soit sans risque pour votre profil' : ''}.</p>
        <button class="c0-btn c0-gold" id="any">Peu importe les ingrédients</button></div>`;
      view.querySelector('#any').onclick = () => { flow.familles = []; render('accueil'); };
      return;
    }
    if (!list.length) {
      view.innerHTML = `<div class="empty"><p>Aucun élixir ${complet() ? '' : 'gratuit '}de cet objectif n'est sans risque pour votre profil de sécurité.</p>
        ${excludedHtml(res.ecartees)}
        <button class="c0-btn" id="back">← Choisir un autre objectif</button></div>`;
      view.querySelector('#back').onclick = () => { flow = { ...flow, objectif: null, etape: null }; render('accueil'); };
      return;
    }
    const first = pickOfDay(list, today() + flow.objectif);
    list = [first, ...list.filter((r) => r !== first)];
    if (!forced && !complet() && flow.index >= list.length && res.verrouillees > 0) {
      flow.index = list.length - 1;
      const o = OBJECTIFS.find((x) => x.id === flow.objectif);
      offer(`${res.verrouillees} autres élixirs « ${o ? o.label.toLowerCase() : ''} » vous attendent dans la version complète.`);
      return;
    }
    const r = forced || list[flow.index % list.length];
    if (!complet() && !quota.take(r.id)) {
      track('elixir_quota_atteint', { objectif: flow.objectif });
      view.innerHTML = `<div class="empty"><p>Vous avez découvert vos ${FREE_PER_DAY} élixirs gratuits du jour.</p>
        <p>Revenez demain, ou débloquez toute la bibliothèque.</p>
        <button class="c0-btn c0-gold" id="off">Voir la version complète</button>
        <button class="c0-btn" id="seen">Revoir mes élixirs du jour</button></div>`;
      view.querySelector('#off').onclick = () => offer(`Vous avez vu vos ${FREE_PER_DAY} élixirs gratuits d'aujourd'hui.`);
      view.querySelector('#seen').onclick = () => {
        const seen = quota.seen().map(byId).filter(Boolean);
        sheet('Mes élixirs du jour', `<ul class="fav-list">${seen.map((x) => `<li><button class="open" data-id="${x.id}">${esc(x.nom)}</button></li>`).join('')}</ul>`)
          .querySelectorAll('[data-id]').forEach((b) => b.onclick = (e) => { e.target.closest('dialog').close(); screens.recette(byId(b.dataset.id)); });
      };
      offer(`Vous avez vu vos ${FREE_PER_DAY} élixirs gratuits d'aujourd'hui.`);
      return;
    }
    track('elixir_recette_vue', { recette: r.id, objectif: flow.objectif });
    drawRecipe(r, res, list.length > 1);
  },

  favoris() {
    const ids = favs();
    view.innerHTML = `<h2>Mes favoris</h2>${ids.length ? `<ul class="fav-list">${ids.map(byId).filter(Boolean).map((r) => `
      <li><button class="open" data-id="${r.id}">${esc(r.nom)}</button><button class="del" data-del="${r.id}" aria-label="Retirer ${esc(r.nom)} des favoris">✕</button></li>`).join('')}</ul>`
      : '<p class="empty">Touchez ☆ sur une recette pour la retrouver ici.</p>'}
      ${complet() ? '' : `<p class="c0-small">Version gratuite : ${FREE_FAVS} favoris maximum.</p>`}`;
    view.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => { setNav('accueil'); current = 'accueil'; flow.objectif ||= byId(b.dataset.id).objectifs[0]; drawRecipe(byId(b.dataset.id), null, false); });
    view.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { s.set('favoris', favs().filter((x) => x !== b.dataset.del)); screens.favoris(); });
  },

  courses() {
    if (!complet()) {
      view.innerHTML = `<h2>Liste de courses</h2><div class="c0-card lock"><p>Cochez vos élixirs, l'appli additionne tous les ingrédients pour vous.</p>
        <button class="c0-btn c0-gold" id="off">Débloquer la liste de courses</button></div>`;
      view.querySelector('#off').onclick = () => offer('La liste de courses fait partie de la version complète.');
      return;
    }
    const sel = s.get('courses', []);
    const ids = [...new Set([...favs(), ...sel])];
    const portions = s.get('portions', 1);
    const list = shoppingList(sel.map(byId).filter(Boolean), portions);
    view.innerHTML = `<h2>Liste de courses</h2>
      ${ids.length ? `<p class="c0-small">Cochez les élixirs à préparer (vos favoris apparaissent ici).</p>
      ${ids.map(byId).filter(Boolean).map((r) => `<label class="check"><input type="checkbox" data-c="${r.id}" ${sel.includes(r.id) ? 'checked' : ''}><span>${esc(r.nom)}</span></label>`).join('')}
      <div class="portions">Pour <button id="m" aria-label="Une personne de moins">−</button><b>${portions}</b><button id="p" aria-label="Une personne de plus">+</button> personne${portions > 1 ? 's' : ''}</div>
      ${list.length ? `<div class="c0-card"><b>À acheter</b><ul class="ing-list">${list.map((i) => `<li>${esc(i.nom)} — <b>${esc(i.quantite)}</b></li>`).join('')}</ul>
      <button class="c0-btn" id="copy">Copier la liste</button></div>` : ''}`
      : '<p class="empty">Ajoutez des élixirs en favoris (☆) pour composer votre liste.</p>'}`;
    view.querySelectorAll('[data-c]').forEach((c) => c.onchange = () => {
      s.set('courses', c.checked ? [...sel, c.dataset.c] : sel.filter((x) => x !== c.dataset.c));
      screens.courses();
    });
    view.querySelector('#m')?.addEventListener('click', () => { s.set('portions', Math.max(1, portions - 1)); screens.courses(); });
    view.querySelector('#p')?.addEventListener('click', () => { s.set('portions', Math.min(4, portions + 1)); screens.courses(); });
    view.querySelector('#copy')?.addEventListener('click', async () => {
      const txt = 'Mes courses élixirs (chest0.fr)\n' + list.map((i) => `- ${i.nom} : ${i.quantite}`).join('\n');
      try { await navigator.clipboard.writeText(txt); toast('Liste copiée'); } catch { toast('Copie impossible sur cet appareil'); }
    });
  },

  programme() {
    const obj = flow.objectif || s.get('dernierObjectif', 'energie');
    const prog = weekProgram(DATA, profile(), obj);
    const fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    view.innerHTML = `<h2>Mon programme de 7 jours</h2>
      <label class="c0-small" for="po">Objectif</label>
      <select id="po" class="c0-btn" style="text-align:left">${OBJECTIFS.map((o) => `<option value="${o.id}" ${o.id === obj ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
      ${prog.length ? `<ul class="fav-list">${prog.map((d) => `<li><button class="open" data-id="${d.recette.id}"><span class="c0-small">${esc(fmt.format(d.date))}</span><br>${esc(d.recette.nom)}</button></li>`).join('')}</ul>`
      : '<p class="empty">Aucun élixir de cet objectif n\'est sans risque pour votre profil.</p>'}
      <button class="c0-btn" id="back">← Retour</button>`;
    view.querySelector('#po').onchange = (e) => { s.set('dernierObjectif', e.target.value); flow.objectif = e.target.value; screens.programme(); };
    view.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => drawRecipe(byId(b.dataset.id), null, false));
    view.querySelector('#back').onclick = () => { flow.objectif = null; flow.etape = null; render('accueil'); };
  },

  profil() {
    const p = profile();
    view.innerHTML = `<h2>Mon profil de sécurité</h2>
      <p class="c0-small">Toujours gratuit. Cochez ce qui vous concerne : les recettes à risque seront écartées, avec la raison. Rien ne quitte votre téléphone.</p>
      <form id="pf">${SITUATIONS.map((x) => `<label class="check"><input type="checkbox" name="s" value="${x.id}" ${p.situations.includes(x.id) ? 'checked' : ''}><span>${esc(x.label)}</span></label>`).join('')}
      <label class="c0-small" for="al" style="display:block;margin-top:1rem">Mes allergies ou aliments à éviter (séparés par des virgules)</label>
      <input id="al" class="c0-btn" style="text-align:left;font-weight:400" value="${esc(p.allergies.join(', '))}" placeholder="ex. : miel, kiwi, noix">
      <button class="c0-btn c0-gold" type="submit" style="margin-top:1rem">Enregistrer</button></form>
      <p class="c0-disclaimer">${esc(DISCLAIMER)}</p>`;
    view.querySelector('#pf').onsubmit = (e) => {
      e.preventDefault();
      const situations = [...view.querySelectorAll('input[name=s]:checked')].map((i) => i.value);
      const allergies = view.querySelector('#al').value.split(',').map((x) => x.trim()).filter(Boolean);
      s.set('profil', { situations, allergies, fait: true });
      track('elixir_profil_enregistre', { nb_situations: situations.length, allergies: allergies.length > 0 });
      toast('Profil enregistré');
      render('accueil');
    };
  },

  aide() {
    view.innerHTML = `<h2>Comment ça marche</h2>
      <ol class="steps">
        <li><b>Choisissez un objectif</b> (énergie, sommeil, stress…).</li>
        <li><b>Indiquez ce que vous avez</b> (fruits, épices, plantes…) ou touchez « Peu importe ».</li>
        <li><b>Lisez votre élixir</b> : ingrédients, quantités, préparation, meilleur moment, bienfaits et niveau de preuve. Touchez « Une autre idée » pour en voir un autre.</li>
      </ol>
      <div class="c0-card"><b>Le profil de sécurité</b><p class="c0-small">Onglet 🛡️ Sécurité. Si vous êtes enceinte, si vous allaitez ou si vous prenez certains médicaments, les recettes concernées sont écartées. Sous chaque recette, « Recettes écartées pour vous » explique pourquoi (par exemple : « gingembre + anticoagulants »).</p></div>
      <div class="c0-card"><b>Gratuit ou complet</b><p class="c0-small">Gratuit : ${FREE_PER_DAY} élixirs par jour parmi ${DATA.recettes.filter((r) => r.gratuit).length}, ${FREE_FAVS} favoris, profil de sécurité. Complet (${PRICE}, une seule fois) : ${DATA.recettes.length} élixirs sans limite, favoris illimités, liste de courses, programme 7 jours, 1 à 4 personnes, image à partager.</p>
      ${complet() ? '<p class="c0-msg ok">✔ Version complète active sur cet appareil.</p>' : (BUY_URL ? '<button class="c0-btn c0-gold" id="off">J\'ai une clé / acheter</button>' : '<button class="c0-btn c0-gold" id="off">La version complète arrive bientôt</button>')}</div>
      <div class="c0-card"><b>Hors connexion</b><p class="c0-small">Après la première ouverture, l'appli fonctionne sans internet. Pour l'avoir comme une vraie appli :</p>
      <p class="c0-msg" id="offline-state">Vérification…</p>
      <button class="c0-btn" id="install" hidden>📲 Installer sur mon téléphone</button></div>
      <div class="c0-card" data-cta="appli-elixir-guide"><b>Pour aller plus loin</b><p class="c0-small">Chaque recette indique le livre Chest0 dont elle vient. Recevez aussi gratuitement le guide <a href="/guide/">« 5 élixirs pour bien démarrer »</a>.</p></div>
      <p class="c0-small"><a href="/apps/conditions/">Conditions et confidentialité des applis</a> · Contact : <a href="mailto:chest0232&#64;gmail.com">chest0232&#64;gmail.com</a></p>
      <p class="c0-disclaimer">${esc(DISCLAIMER)}</p>`;
    view.querySelector('#off')?.addEventListener('click', () => offer(''));
    setupInstall(view.querySelector('#install'));
    offlineState(view.querySelector('#offline-state'));
  },
};

/* Indique si l'appli est prête à fonctionner sans internet sur cet appareil. */
async function offlineState(el) {
  if (!el) return;
  const etat = { sw: 'non pris en charge', fichiers: 0, recettes: false };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      etat.sw = reg?.active ? 'actif' : reg?.installing || reg?.waiting ? 'en installation' : window.__c0swError ? 'erreur : ' + window.__c0swError : 'absent';
      etat.controle = !!navigator.serviceWorker.controller;
    }
    for (const k of await caches.keys()) {
      if (!k.startsWith('elixir-')) continue;
      const c = await caches.open(k);
      etat.fichiers = Math.max(etat.fichiers, (await c.keys()).length);
    }
    etat.recettes = !!(await caches.match('./elixirs.json', { ignoreSearch: true }));
  } catch (e) { etat.erreur = String(e && e.message || e); }
  const ready = etat.sw === 'actif' && etat.recettes && etat.fichiers >= 10;
  el.className = 'c0-msg ' + (ready ? 'ok' : 'err');
  el.innerHTML = (ready
    ? '✔ Prête à fonctionner sans internet sur cet appareil.'
    : '⏳ Pas encore prête hors connexion : gardez internet, laissez l\'appli ouverte 10 secondes, puis revenez sur cet écran.')
    + `<br><small>Code technique : SW ${esc(etat.sw)} · contrôle ${etat.controle ? 'oui' : 'non'} · ${etat.fichiers} fichiers · recettes ${etat.recettes ? 'oui' : 'non'}${etat.erreur ? ' · ' + esc(etat.erreur) : ''}</small>`;
  if (!ready && etat.sw === 'en installation') setTimeout(() => offlineState(el), 2000);
}

function excludedHtml(ex) {
  if (!ex?.length) return '';
  return `<details class="excl"><summary>Recettes écartées pour vous (${ex.length})</summary><ul>${ex.slice(0, 30).map((e) => `
    <li>${esc(e.recette.nom)} — <i>écartée : ${esc(e.raisons.join(' ; '))}</i></li>`).join('')}</ul></details>`;
}

function drawRecipe(r, res, more) {
  const portions = complet() ? flow.portions : 1;
  const isFav = favs().includes(r.id);
  const sit = profile().situations;
  view.innerHTML = `<article class="recipe">
    <p class="step">Étape 3 sur 3 · Votre élixir</p>
    <h2>${esc(r.nom)}</h2>
    <div class="meta">${r.moment ? `<span>🕒 ${esc(r.moment)}</span>` : ''}${r.duree ? `<span>⏱ ${esc(r.duree)}</span>` : ''}${r.saison ? `<span>🍂 ${esc(r.saison)}</span>` : ''}</div>
    ${complet() ? `<div class="portions">Pour <button id="m" aria-label="Une personne de moins">−</button><b>${portions}</b><button id="p" aria-label="Une personne de plus">+</button> personne${portions > 1 ? 's' : ''}</div>` : ''}
    <div class="c0-card"><b>Ingrédients</b><ul class="ing">${r.ingredients.map((i) => `<li><span>${esc(i.nom)}</span><b>${esc(scale(i, portions))}</b></li>`).join('')}</ul></div>
    <div class="c0-card"><b>Préparation</b><ol>${r.preparation.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></div>
    ${r.bienfaits ? `<div class="c0-card"><b>Bienfaits</b><p>${esc(r.bienfaits)}</p>${r.preuve ? `<span class="preuve ${esc(r.preuve)}">${esc(PREUVE[r.preuve] || r.preuve)}</span>` : ''}</div>` : ''}
    ${r.precautions ? `<p class="c0-warn">⚠️ ${esc(r.precautions)}</p>` : ''}
    ${sit.length ? `<p class="c0-small">✔ Vérifiée pour votre profil : ${esc(sit.map((x) => SITUATION_COURTE[x]).join(', '))}.</p>` : ''}
    <div class="row" style="margin:.8rem 0">
      <button class="c0-btn" id="fav" aria-pressed="${isFav}">${isFav ? '★ Favori' : '☆ Favori'}</button>
      <button class="c0-btn" id="share">Partager</button>
    </div>
    ${more ? '<button class="c0-btn c0-gold" id="next">Une autre idée</button>' : ''}
    <button class="c0-btn" id="back">← Changer d'objectif</button>
    ${r.livre ? `<div class="c0-card" data-cta="appli-elixir-livre"><b>📖 Cette recette vient de</b><p><a href="${esc(r.livre.url)}" target="_blank" rel="noopener">${esc(r.livre.titre)}</a></p></div>` : ''}
    ${excludedHtml(res?.ecartees)}
    <p class="c0-disclaimer">${esc(DISCLAIMER)}</p></article>`;
  view.querySelector('#m')?.addEventListener('click', () => { flow.portions = Math.max(1, portions - 1); drawRecipe(r, res, more); });
  view.querySelector('#p')?.addEventListener('click', () => { flow.portions = Math.min(4, portions + 1); drawRecipe(r, res, more); });
  view.querySelector('#fav').onclick = () => {
    const f = favs();
    if (f.includes(r.id)) s.set('favoris', f.filter((x) => x !== r.id));
    else if (!complet() && f.length >= FREE_FAVS) return offer(`La version gratuite garde ${FREE_FAVS} favoris.`);
    else { s.set('favoris', [...f, r.id]); track('elixir_favori', { recette: r.id }); }
    drawRecipe(r, res, more);
  };
  view.querySelector('#share').onclick = () => complet() ? shareImage(r, portions) : offer('L\'image à partager fait partie de la version complète.');
  view.querySelector('#next')?.addEventListener('click', () => { flow.index++; screens.recette(); });
  view.querySelector('#back').onclick = () => { flow = { ...flow, objectif: null, etape: null }; render('accueil'); };
  view.focus();
  scrollTo(0, 0);
}

/* Image au format story 1080 × 1920, partagée ou téléchargée. */
async function shareImage(r, portions) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  g.fillStyle = '#09090d'; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = '#d7b56d'; g.font = '700 54px system-ui, sans-serif'; g.fillText('Mon élixir du jour', 90, 200);
  g.fillStyle = '#f5f5f7'; g.font = '800 76px system-ui, sans-serif';
  let y = wrap(g, r.nom, 90, 340, 900, 90);
  g.font = '400 46px system-ui, sans-serif'; y += 80;
  for (const i of r.ingredients.slice(0, 10)) { g.fillStyle = '#f5f5f7'; y = wrap(g, `• ${i.nom} — ${scale(i, portions)}`, 90, y, 900, 62) + 8; }
  g.fillStyle = '#d7b56d'; g.font = '700 50px system-ui, sans-serif'; g.fillText('chest0.fr/apps/elixir', 90, 1800);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const file = new File([blob], `elixir-${r.id}.png`, { type: 'image/png' });
  track('elixir_partage', { recette: r.id });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: r.nom, text: 'Trouvé avec l\'appli Mon élixir du jour — chest0.fr/apps/elixir' }); return; } catch { /* annulé */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const w of String(text).split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > max && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t;
  }
  g.fillText(line, x, y);
  return y + lh;
}

/* ---------------- Navigation ---------------- */
let current = 'accueil';
function setNav(name) {
  document.querySelectorAll('.c0-nav button').forEach((b) => {
    if (b.dataset.go === name) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}
function render(name) {
  current = name;
  setNav(name === 'programme' ? 'accueil' : name);
  screens[name]();
}
document.querySelectorAll('.c0-nav button').forEach((b) => b.onclick = () => {
  if (b.dataset.go === 'accueil' && current === 'accueil') { flow = { ...flow, objectif: null, etape: null }; }
  render(b.dataset.go);
});

/* ---------------- Démarrage ---------------- */
(async function start() {
  registerSW();
  try {
    DATA = await (await fetch('./elixirs.json')).json();
  } catch {
    view.innerHTML = '<p class="empty">Impossible de charger les recettes. Vérifiez votre connexion puis rechargez la page.</p>';
    return;
  }
  badge();
  const u = new URLSearchParams(location.search).get('objectif');
  if (u && OBJECTIFS.some((o) => o.id === u)) flow.objectif = u;
  render('accueil');
  lic.recheck().then(badge);
})();
