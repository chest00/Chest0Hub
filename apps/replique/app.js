import {
  store, license, dailyQuota, setupInstall, registerSW, track, esc, toast, sheet, unlockSheet, today,
} from '../socle/chest0-apps.js';
import { quoiPour, quiDisponibles, repliques, serieQuiz, majProgression, fiche } from './engine.mjs';

const APP = 'replique';
const BUY_URL = 'https://fitfrenzy00.gumroad.com/l/bonne-replique';
const PRICE = '7 €';
const FREE_PER_DAY = 3;
const FREE_CARNET = 3;
const PERKS = [
  'Toutes les situations (71 aujourd\'hui, la banque s\'agrandit) et 3 tons',
  'Répliques illimitées, avec « 3 autres répliques »',
  'Carnet de répliques favorites illimité',
  'Entraînement illimité, avec score et progression',
  'Préparer une conversation difficile : fiche en 5 étapes',
];
const ICO_QUI = { c: '💼', h: '👔', j: '❤️', f: '🏠', a: '🤝', i: '🚶' };
const ICO_TON = { calme: '🧘', humour: '😄', net: '✋' };

const s = store(APP);
const lic = license(APP);
const quota = dailyQuota(APP, 'repliques', FREE_PER_DAY);
const view = document.getElementById('view');
let DATA = null;
let flow = { qui: null, quoi: null, ton: null, page: 0 };
let current = 'accueil';

const complet = () => lic.isUnlocked();
const carnet = () => s.get('carnet', []);
const sitById = (id) => DATA.situations.find((x) => x.id === id);
const label = (list, id) => (DATA[list].find((x) => x.id === id) || {}).label || '';

function offer(reason) {
  unlockSheet({ app: APP, lic, buyUrl: BUY_URL, price: PRICE, perks: PERKS, reason, onUnlock: () => { badge(); render(current); } });
}
function badge() { document.getElementById('badge').hidden = !complet(); }

/* ---------------- Accueil : 3 questions puis le résultat ---------------- */
function accueil() {
  if (!flow.qui) {
    view.innerHTML = `<div class="hello"><p class="step">Question 1 sur 3</p><h2>À qui parlez-vous ?</h2></div>
      <div class="list">${quiDisponibles(DATA).map((q) => `<button class="c0-tile" data-qui="${q.id}"><span class="ico" aria-hidden="true">${ICO_QUI[q.id] || '•'}</span><b>${esc(q.label)}</b></button>`).join('')}</div>
      <p class="c0-small" style="margin-top:1rem">${complet() ? 'Version complète : toutes les situations sont ouvertes.' : `Version gratuite : ${quota.left()} réplique${quota.left() > 1 ? 's' : ''} à découvrir aujourd'hui.`}</p>`;
    view.querySelectorAll('[data-qui]').forEach((b) => b.onclick = () => { flow = { qui: b.dataset.qui, quoi: null, ton: null, page: 0 }; track('replique_qui', { qui: flow.qui }); accueil(); });
    return;
  }
  if (!flow.quoi) {
    view.innerHTML = `<div class="hello"><p class="step">Question 2 sur 3 · ${esc(label('qui', flow.qui))}</p><h2>Que se passe-t-il ?</h2></div>
      <div class="list">${quoiPour(DATA, flow.qui).map((q) => `<button class="c0-tile" data-quoi="${q.id}"><b>${esc(q.label)}</b></button>`).join('')}</div>
      <button class="c0-btn" id="back" style="margin-top:1rem">← Changer d'interlocuteur</button>`;
    view.querySelectorAll('[data-quoi]').forEach((b) => b.onclick = () => { flow.quoi = b.dataset.quoi; accueil(); });
    view.querySelector('#back').onclick = () => { flow.qui = null; accueil(); };
    return;
  }
  if (!flow.ton) {
    view.innerHTML = `<div class="hello"><p class="step">Question 3 sur 3</p><h2>Quel ton voulez-vous ?</h2></div>
      <div class="list">${DATA.tons.map((t) => `<button class="c0-tile" data-ton="${t.id}"><span class="ico" aria-hidden="true">${ICO_TON[t.id]}</span><b>${esc(t.label)}</b></button>`).join('')}</div>
      <button class="c0-btn" id="back" style="margin-top:1rem">← Changer de situation</button>`;
    view.querySelectorAll('[data-ton]').forEach((b) => b.onclick = () => { flow.ton = b.dataset.ton; flow.page = 0; resultat(); });
    view.querySelector('#back').onclick = () => { flow.quoi = null; accueil(); };
    return;
  }
  resultat();
}

function resultat() {
  const res = repliques(DATA, { ...flow, complet: complet(), graine: today() });
  const libres = res.cartes.filter((c) => !c.verrou);
  if (!complet()) {
    const refusees = libres.filter((c) => !quota.take(c.id));
    if (refusees.length) {
      refusees.forEach((c) => { c.verrou = true; c.quota = true; });
      track('replique_quota_atteint', {});
    }
  }
  track('replique_resultat', { qui: flow.qui, quoi: flow.quoi, ton: flow.ton });
  view.innerHTML = `<div class="hello"><p class="step">${esc(label('qui', flow.qui))} · ${esc(label('quoi', flow.quoi))} · ${esc(label('tons', flow.ton))}</p>
    <h2>Vos 3 répliques</h2></div>
    ${res.cartes.map(carteHtml).join('')}
    ${complet() && res.total > 3 ? '<button class="c0-btn c0-gold" id="more">3 autres répliques</button>' : ''}
    <div class="row-btns">
      <button class="c0-btn" id="tons">Changer de ton</button>
      <button class="c0-btn" id="restart">Nouvelle situation</button>
    </div>
    <p class="c0-disclaimer">Ces répliques sont des pistes. En cas de violence, de harcèlement ou de menace, protégez-vous d'abord : parlez-en à une personne de confiance, aux ressources humaines ou appelez le 17.</p>`;
  bindCartes(res.cartes);
  view.querySelector('#more')?.addEventListener('click', () => { flow.page++; resultat(); });
  view.querySelector('#tons').onclick = () => { flow.ton = null; accueil(); };
  view.querySelector('#restart').onclick = () => { flow = { qui: null, quoi: null, ton: null, page: 0 }; accueil(); };
  view.focus(); scrollTo(0, 0);
}

function carteHtml(c) {
  if (c.verrou) {
    return `<article class="card-r lock" data-id="${c.id}"><p class="on">On vous dit : ${esc(c.phrase)}</p>
      <p class="say" aria-hidden="true">${esc(c.texte)}</p>
      <button class="c0-btn c0-gold" data-unlock="${c.id}">${c.quota ? 'Vos 3 répliques gratuites du jour sont vues — débloquer' : '🔒 Débloquer cette réplique'}</button></article>`;
  }
  const fav = carnet().some((x) => x.id === c.id && x.ton === c.ton);
  return `<article class="card-r" data-id="${c.id}">
    <p class="on">On vous dit : ${esc(c.phrase)}</p>
    <p class="say">${esc(c.texte)}</p>
    <p class="why"><b>Pourquoi ça marche :</b> ${esc(c.pourquoi)}</p>
    <p class="avoid"><b>À éviter :</b> ${esc(c.eviter)}</p>
    <p class="src c0-muted" data-cta="appli-replique-livre">Pour aller plus loin : <a href="${esc(c.livre.url)}" target="_blank" rel="noopener">${esc(c.livre.titre)}</a></p>
    <div class="row"><button class="c0-btn" data-fav="${c.id}" aria-pressed="${fav}">${fav ? '★ Dans le carnet' : '☆ Carnet'}</button>
    <button class="c0-btn" data-share="${c.id}">Partager</button></div></article>`;
}

function bindCartes(cartes) {
  const byId = Object.fromEntries(cartes.map((c) => [c.id, c]));
  view.querySelectorAll('[data-unlock]').forEach((b) => b.onclick = () => offer(byId[b.dataset.unlock].quota ? `Vous avez vu vos ${FREE_PER_DAY} répliques gratuites d'aujourd'hui.` : 'Cette réplique fait partie de la version complète.'));
  view.querySelectorAll('[data-fav]').forEach((b) => b.onclick = () => {
    const c = byId[b.dataset.fav]; const list = carnet();
    const i = list.findIndex((x) => x.id === c.id && x.ton === c.ton);
    if (i >= 0) list.splice(i, 1);
    else if (!complet() && list.length >= FREE_CARNET) return offer(`La version gratuite garde ${FREE_CARNET} répliques dans le carnet.`);
    else { list.push({ id: c.id, ton: c.ton }); track('replique_carnet', {}); }
    s.set('carnet', list);
    b.setAttribute('aria-pressed', String(i < 0));
    b.textContent = i < 0 ? '★ Dans le carnet' : '☆ Carnet';
  });
  view.querySelectorAll('[data-share]').forEach((b) => b.onclick = () => partager(byId[b.dataset.share]));
}

/* Image au format story (1080 × 1920), lisible sur téléphone. */
async function partager(c) {
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b0b10'); bg.addColorStop(1, '#1b160c');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(215,181,109,.6)'; g.lineWidth = 5; g.strokeRect(50, 50, W - 100, H - 100);
  const F = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
  g.textAlign = 'center';
  g.fillStyle = '#d7b56d'; g.font = `700 46px ${F}`; g.fillText('CHEST0 · LA BONNE RÉPLIQUE', W / 2, 190);
  g.fillStyle = '#a4a4af'; g.font = `500 44px ${F}`;
  let y = wrap(g, 'On vous dit :', W / 2, 420, W - 220, 58);
  g.fillStyle = '#f5f5f7'; g.font = `italic 600 54px ${F}`;
  y = wrap(g, c.phrase, W / 2, y + 10, W - 220, 70);
  g.fillStyle = '#d7b56d'; g.font = `700 46px ${F}`; y = wrap(g, 'Répondez :', W / 2, y + 90, W - 220, 60);
  g.fillStyle = '#f0d69b'; g.font = `800 66px ${F}`;
  y = wrap(g, c.texte, W / 2, y + 20, W - 200, 86);
  g.fillStyle = '#a4a4af'; g.font = `500 38px ${F}`; wrap(g, c.pourquoi, W / 2, Math.min(y + 70, 1560), W - 240, 52);
  g.fillStyle = '#f5f5f7'; g.font = `700 46px ${F}`; g.fillText('Trouvez la vôtre en 30 secondes', W / 2, 1700);
  g.fillStyle = '#d7b56d'; g.font = `700 50px ${F}`; g.fillText('chest0.fr/apps/replique', W / 2, 1780);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const file = new File([blob], `bonne-replique-${c.id}.png`, { type: 'image/png' });
  track('replique_partage', { id: c.id });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: 'Trouvé avec l\'appli La bonne réplique — chest0.fr/apps/replique' }); return; } catch { /* annulé */ }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Image téléchargée');
}
window.__partagerTest = partager;

function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const w of String(text).split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > max && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t;
  }
  g.fillText(line, x, y);
  return y + lh;
}

/* ---------------- Carnet ---------------- */
function carnetEcran() {
  const list = carnet().map((x) => ({ ...x, s: sitById(x.id) })).filter((x) => x.s);
  view.innerHTML = `<h2>Mon carnet de répliques</h2>
    ${list.length ? list.map((x) => `<article class="card-r"><p class="on">On vous dit : ${esc(x.s.phrase)}</p><p class="say">${esc(x.s.r[x.ton].t)}</p>
      <div class="row"><button class="c0-btn" data-del="${x.id}|${x.ton}">Retirer</button><button class="c0-btn" data-copy="${x.id}|${x.ton}">Copier</button></div></article>`).join('')
      : '<p class="empty">Touchez ☆ Carnet sous une réplique pour la retrouver ici, même sans internet.</p>'}
    ${complet() ? '' : `<p class="c0-small">Version gratuite : ${FREE_CARNET} répliques maximum.</p>`}`;
  view.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => {
    const [id, ton] = b.dataset.del.split('|'); s.set('carnet', carnet().filter((x) => !(x.id === id && x.ton === ton))); carnetEcran();
  });
  view.querySelectorAll('[data-copy]').forEach((b) => b.onclick = async () => {
    const [id, ton] = b.dataset.copy.split('|');
    try { await navigator.clipboard.writeText(sitById(id).r[ton].t); toast('Réplique copiée'); } catch { toast('Copie impossible sur cet appareil'); }
  });
}

/* ---------------- Entraînement ---------------- */
let quiz = null;
function quizEcran() {
  const p = s.get('progression', { total: 0, bonnes: 0, serie: 0, record: 0 });
  if (!quiz) {
    const jour = s.get('quizJour', { d: '', n: 0 });
    const dejaFait = !complet() && jour.d === today() && jour.n >= 1;
    view.innerHTML = `<h2>S'entraîner</h2>
      <p class="c0-muted">On vous lance une phrase piquante : choisissez la réplique calme et juste, ni agressive, ni soumise.</p>
      <div class="stats"><div><b>${p.total ? Math.round(100 * p.bonnes / p.total) : 0} %</b><span>de bonnes réponses</span></div><div><b>${p.total}</b><span>questions</span></div><div><b>${p.record}</b><span>meilleure série</span></div></div>
      ${dejaFait ? `<p class="c0-reason">Vous avez fait votre série gratuite du jour (5 questions). Revenez demain, ou passez à l'entraînement illimité.</p><button class="c0-btn c0-gold" id="off">Entraînement illimité</button>`
        : `<button class="c0-btn c0-gold" id="go">${complet() ? 'Lancer une série de 10 questions' : 'Lancer ma série gratuite (5 questions)'}</button>`}`;
    view.querySelector('#go')?.addEventListener('click', () => {
      quiz = { qs: serieQuiz(DATA, { complet: complet(), graine: today() + (complet() ? Date.now() : '') }), i: 0, score: 0 };
      if (!complet()) s.set('quizJour', { d: today(), n: (jour.d === today() ? jour.n : 0) + 1 });
      track('replique_quiz_debut', {});
      quizEcran();
    });
    view.querySelector('#off')?.addEventListener('click', () => offer('L\'entraînement illimité fait partie de la version complète.'));
    return;
  }
  const q = quiz.qs[quiz.i];
  if (!q) {
    track('replique_quiz_fin', { score: quiz.score, sur: quiz.qs.length });
    view.innerHTML = `<h2>Résultat : ${quiz.score} / ${quiz.qs.length}</h2>
      <p>${quiz.score === quiz.qs.length ? 'Parfait : vous gardez la main dans toutes les situations.' : quiz.score >= quiz.qs.length / 2 ? 'Belle base. Quelques réflexes à affiner.' : 'Ces situations sont difficiles pour tout le monde. La répartie s\'apprend, une phrase à la fois.'}</p>
      <div class="stats"><div><b>${Math.round(100 * p.bonnes / Math.max(p.total, 1))} %</b><span>au total</span></div><div><b>${p.total}</b><span>questions</span></div><div><b>${p.record}</b><span>meilleure série</span></div></div>
      <button class="c0-btn c0-gold" id="again">${complet() ? 'Nouvelle série' : 'Retour'}</button>
      ${complet() ? '' : '<button class="c0-btn" id="off">Entraînement illimité</button>'}`;
    view.querySelector('#again').onclick = () => { quiz = null; quizEcran(); };
    view.querySelector('#off')?.addEventListener('click', () => offer('L\'entraînement illimité fait partie de la version complète.'));
    return;
  }
  view.innerHTML = `<p class="step">Question ${quiz.i + 1} sur ${quiz.qs.length}</p>
    <div class="prog"><div style="width:${100 * quiz.i / quiz.qs.length}%"></div></div>
    <p class="c0-muted">On vous dit :</p><p class="card-r say">${esc(q.phrase)}</p>
    <p class="c0-muted">Vous répondez :</p>
    ${q.options.map((o) => `<button class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}
    <div class="fb" id="fb" hidden></div>
    <button class="c0-btn c0-gold" id="next" hidden style="margin-top:1rem">Suivante</button>`;
  view.querySelectorAll('.opt').forEach((b) => b.onclick = () => {
    const bonne = b.dataset.k === 'ok';
    if (bonne) quiz.score++;
    s.set('progression', majProgression(s.get('progression'), bonne));
    view.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (x.dataset.k === 'ok') x.classList.add('ok'); else if (x === b) x.classList.add('ko'); });
    const why = b.dataset.k === 'agr' ? 'Cette réponse attaque : la tension monte et le sujet se perd.' : b.dataset.k === 'sou' ? 'Cette réponse cède : vous acceptez ce que vous ne voulez pas.' : q.pourquoi;
    const fb = view.querySelector('#fb');
    fb.innerHTML = `<strong>${bonne ? '✅ Bonne réplique !' : '❌ Pas tout à fait.'}</strong> ${esc(why)}<br><br><strong>Le piège :</strong> ${esc(q.piege)}${bonne ? '' : `<br><strong>La bonne réplique :</strong> ${esc(q.bonne)}`}`;
    fb.hidden = false;
    const nx = view.querySelector('#next'); nx.hidden = false; nx.textContent = quiz.i + 1 < quiz.qs.length ? 'Suivante' : 'Voir mon résultat'; nx.focus();
  });
  view.querySelector('#next').onclick = () => { quiz.i++; quizEcran(); };
}

/* ---------------- Préparer une conversation difficile ---------------- */
const ETAPES = [
  { k: 'avec', l: 'Avec qui ?', a: 'Un prénom ou un rôle suffit.', ph: 'ex. : mon chef, ma sœur, mon voisin' },
  { k: 'sujet', l: 'De quoi voulez-vous parler ?', a: 'Un seul sujet, en quelques mots.', ph: 'ex. : la répartition des tâches à la maison', multi: false },
  { k: 'faits', l: 'Les faits, sans jugement', a: 'Ce qu\'une caméra aurait filmé : quand, quoi. Évitez « toujours », « jamais ».', ph: 'ex. : cette semaine, j\'ai fait les courses et le ménage trois soirs sur quatre', multi: true },
  { k: 'besoin', l: 'Ce dont vous avez besoin', a: 'Parlez de vous, pas de l\'autre.', ph: 'ex. : souffler un peu le soir', multi: true, chips: ['être écouté', 'du temps pour moi', 'un partage plus juste', 'du respect dans le ton'] },
  { k: 'demande', l: 'Votre demande précise', a: 'Une action concrète, possible, avec une date si besoin.', ph: 'ex. : qu\'on fasse un planning ensemble dimanche', multi: true },
  { k: 'sortie', l: 'Si ça dérape : votre phrase de sortie', a: 'Pour faire une pause au lieu de vous emporter.', ph: 'ex. : Je préfère qu\'on en reparle demain, au calme', multi: true, chips: ['Je préfère qu\'on en reparle demain, au calme', 'Je ne continue pas sur ce ton', 'Je fais une pause de dix minutes et je reviens'] },
];
function preparerEcran() {
  if (!complet()) {
    view.innerHTML = `<h2>Préparer une conversation difficile</h2>
      <div class="c0-card"><p>Entretien, conflit de voisinage, discussion de couple, désaccord avec un proche : en 5 étapes, l'appli vous aide à préparer une phrase d'ouverture claire, votre demande et votre phrase de sortie.</p>
      <button class="c0-btn c0-gold" id="off">Débloquer la préparation</button></div>`;
    view.querySelector('#off').onclick = () => offer('La préparation de conversation fait partie de la version complète.');
    return;
  }
  const d = s.get('brouillon', {});
  view.innerHTML = `<h2>Préparer une conversation difficile</h2>
    <p class="c0-muted">Remplissez les 5 étapes. Tout reste sur votre téléphone.</p>
    <form id="pf">${ETAPES.map((e, i) => `<div class="field"><label for="f-${e.k}">${i ? i + '. ' : ''}${esc(e.l)}</label><small>${esc(e.a)}</small>
      ${e.multi ? `<textarea id="f-${e.k}" name="${e.k}" placeholder="${esc(e.ph)}">${esc(d[e.k] || '')}</textarea>` : `<input id="f-${e.k}" name="${e.k}" placeholder="${esc(e.ph)}" value="${esc(d[e.k] || '')}">`}
      ${e.chips ? `<div class="chips">${e.chips.map((c) => `<button type="button" data-chip="${e.k}">${esc(c)}</button>`).join('')}</div>` : ''}</div>`).join('')}
    <button class="c0-btn c0-gold" type="submit">Créer ma fiche</button></form><div id="res"></div>`;
  const form = view.querySelector('#pf');
  form.addEventListener('input', () => s.set('brouillon', Object.fromEntries(new FormData(form))));
  view.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => { const f = form.elements[b.dataset.chip]; f.value = b.textContent; f.dispatchEvent(new Event('input', { bubbles: true })); });
  form.onsubmit = (e) => {
    e.preventDefault();
    const fi = fiche(Object.fromEntries(new FormData(form)));
    track('replique_fiche', {});
    const txt = `${fi.titre}\n\nPour ouvrir :\n« ${fi.ouverture} »\n\nSi ça dérape :\n« ${fi.sortie} »`;
    view.querySelector('#res').innerHTML = `<div class="card-r"><p class="step">Votre fiche</p><h3>${esc(fi.titre)}</h3>
      <p class="c0-muted">Pour ouvrir la conversation :</p><p class="say">« ${esc(fi.ouverture)} »</p>
      <p class="c0-muted">Si ça dérape :</p><p class="say">« ${esc(fi.sortie)} »</p>
      <p class="c0-small">Conseil du tome 1 : dites-la à voix haute deux fois avant la conversation. Une phrase répétée sort plus calmement.</p>
      <button class="c0-btn" id="copy">Copier ma fiche</button></div>`;
    view.querySelector('#copy').onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('Fiche copiée'); } catch { toast('Copie impossible sur cet appareil'); } };
    view.querySelector('#res').scrollIntoView({ behavior: 'smooth' });
  };
}

/* ---------------- Aide ---------------- */
function aideEcran() {
  view.innerHTML = `<h2>Comment ça marche</h2>
    <ol class="steps"><li><b>À qui parlez-vous ?</b> Collègue, chef, conjoint, famille, ami ou inconnu.</li>
    <li><b>Que se passe-t-il ?</b> Remarque blessante, moquerie, demande abusive, chantage…</li>
    <li><b>Quel ton ?</b> Calme et ferme, avec humour, ou recadrage net.</li></ol>
    <p>Vous recevez 3 répliques prêtes à dire, avec <b>pourquoi ça marche</b> et <b>ce qu'il faut éviter</b>. Toutes viennent de la méthode de la série <i>Intelligence relationnelle</i>. Aucune intelligence artificielle : chaque réplique est écrite et relue à l'avance.</p>
    <div class="c0-card"><b>Gratuit ou complet</b><p class="c0-small">Gratuit : ${FREE_PER_DAY} répliques par jour, ${FREE_CARNET} dans le carnet, une série de 5 questions d'entraînement par jour. Complet (${PRICE}, une seule fois) : ${DATA.situations.length} situations et 3 tons, répliques illimitées, carnet illimité, entraînement illimité avec progression, et la préparation des conversations difficiles.</p>
    ${complet() ? '<p class="c0-msg ok">✔ Version complète active sur cet appareil.</p>' : `<button class="c0-btn c0-gold" id="off">${BUY_URL ? 'J\'ai une clé / acheter' : 'La version complète arrive bientôt'}</button>`}</div>
    <div class="c0-card"><b>Hors connexion</b><p class="c0-small">Après la première ouverture, l'appli fonctionne sans internet. Pour l'avoir comme une vraie appli :</p>
    <button class="c0-btn" id="install" hidden>📲 Installer sur mon téléphone</button></div>
    <div class="c0-card" data-cta="appli-replique-aide"><b>Pour aller plus loin</b><p class="c0-small">Découvrez votre profil avec le <a href="/outils/quiz-repartie/">test gratuit « Quel est votre profil de répartie ? »</a> et jouez à <a href="/jeux/bonne-replique/">Bonne réplique ou pas ?</a></p></div>
    <p class="c0-small"><a href="/apps/conditions/">Conditions et confidentialité des applis</a> · Contact : <a href="mailto:chest0232&#64;gmail.com">chest0232&#64;gmail.com</a></p>`;
  view.querySelector('#off')?.addEventListener('click', () => offer(''));
  setupInstall(view.querySelector('#install'));
}

/* ---------------- Navigation ---------------- */
const SCREENS = { accueil, carnet: carnetEcran, quiz: quizEcran, preparer: preparerEcran, aide: aideEcran };
function render(name) {
  current = name;
  document.querySelectorAll('.c0-nav button').forEach((b) => { if (b.dataset.go === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  SCREENS[name]();
}
document.querySelectorAll('.c0-nav button').forEach((b) => b.onclick = () => {
  if (b.dataset.go === 'accueil' && current === 'accueil') flow = { qui: null, quoi: null, ton: null, page: 0 };
  if (b.dataset.go === 'quiz' && current !== 'quiz') quiz = null;
  render(b.dataset.go);
});

(async function start() {
  registerSW();
  try { DATA = await (await fetch('./repliques.json')).json(); } catch {
    view.innerHTML = '<p class="empty">Impossible de charger les répliques. Vérifiez votre connexion puis rechargez la page.</p>'; return;
  }
  badge();
  render('accueil');
  lic.recheck().then(badge);
})();
