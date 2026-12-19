import {
  store, license, setupInstall, registerSW, track, esc, toast, sheet, unlockSheet, today,
} from '../socle/chest0-apps.js';
import {
  FREE_DAYS, REPONSES, jourCourant, accessible, score, comparer, nuit, auLit, moyennes, planTexte,
} from './engine.mjs';

const APP = 'sommeil';
const BUY_URL = 'https://fitfrenzy00.gumroad.com/l/reset-sommeil-appli';
const PRICE = '7,99 €';
const PERKS = [
  'Les 21 jours du programme, un par jour',
  'Le journal des 21 nuits, avec tes moyennes semaine par semaine',
  'Le relâchement musculaire guidé, pas à pas',
  'Ta routine du soir et ton plan sommeil, à copier ou afficher',
  'Le bilan final, comparé à ton point de départ',
  '3 boissons chaudes du soir, sans caféine',
];

const s = store(APP);
const lic = license(APP);
const view = document.getElementById('view');
let DATA = null;
let current = 'jour';
let vu = null; // jour affiché
let timers = [];

const complet = () => lic.isUnlocked();
const depart = () => s.get('depart', null);
const courant = () => jourCourant(depart()?.date, today());
const journal = () => s.get('journal', {});
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

function offer(reason) {
  unlockSheet({ app: APP, lic, buyUrl: BUY_URL, price: PRICE, perks: PERKS, reason, onUnlock: () => { badge(); render(current); } });
}
function badge() { document.getElementById('badge').hidden = !complet(); }
function verrou(titre, texte, reason) {
  view.innerHTML = `<h2>${esc(titre)}</h2><div class="c0-card"><p>${esc(texte)}</p>
    <button class="c0-btn c0-gold" id="off">Débloquer la version complète</button></div>`;
  view.querySelector('#off').onclick = () => offer(reason);
}

/* ---------------- Point de départ (jour 0) ---------------- */
function questionnaire(cle, titre, intro, onDone) {
  const prev = s.get(cle, {});
  view.innerHTML = `<div class="hello"><p class="step">${esc(titre)}</p><h2>${esc(intro)}</h2></div>
    <form id="q">${DATA.questions.map((q, i) => `<fieldset class="qrow"><legend>${esc(q)}</legend>
      ${REPONSES.map((r) => `<label class="pill"><input type="radio" name="q${i}" value="${r}" ${prev.reponses?.[i] === r ? 'checked' : ''} required><span>${r}</span></label>`).join('')}</fieldset>`).join('')}
    <div id="extra"></div>
    <button class="c0-btn c0-gold" type="submit">Valider</button></form>`;
  const form = view.querySelector('#q');
  onDone.extra?.(view.querySelector('#extra'));
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const reponses = DATA.questions.map((_, i) => fd.get(`q${i}`));
    onDone({ reponses, fd });
  };
}

function demarrer() {
  const go = ({ reponses, fd }) => {
    const lever = fd.get('lever') || '';
    s.set('depart', { date: today(), reponses, lever, score: score(reponses) });
    s.set('plan', { ...s.get('plan', {}), lever });
    track('sommeil_depart', { score: score(reponses) });
    vu = 1;
    toast('C\'est parti : jour 1 !');
    render('jour');
  };
  go.extra = (el) => {
    el.innerHTML = `<div class="field"><label for="lever">Mon heure de lever fixe pour les 21 jours</label>
      <small>Une heure que tu peux tenir 7 jours sur 7, week-end compris (à 30 minutes près).</small>
      <input id="lever" name="lever" type="time" value="07:00" required></div>
      <p class="c0-warn c0-small">${esc(DATA.avertissement)}</p>`;
  };
  view.dataset.mode = 'depart';
  questionnaire('depart', 'Jour 0 · Mon point de départ', 'Où en est ton sommeil aujourd\'hui ?', go);
}

/* ---------------- Aujourd'hui : la carte du jour ---------------- */
function jourEcran() {
  stopTimers();
  if (!depart()) {
    view.innerHTML = `<div class="hello"><p class="step">Programme de 21 jours</p><h2>Retrouve des nuits plus calmes, une action par jour</h2></div>
      <div class="c0-card"><ol class="steps">
        <li><b>Le matin</b> : lis l'action du jour (2 minutes).</li>
        <li><b>Dans la journée ou le soir</b> : applique-la.</li>
        <li><b>Le lendemain matin</b> : remplis ton journal de la nuit (1 minute).</li></ol>
        <p class="c0-small">3 semaines : le rythme, le cadre, puis l'esprit. Pas de recette miracle : de bonnes habitudes, installées une par une.</p></div>
      <button class="c0-btn c0-gold" id="go">Commencer : mon point de départ</button>
      <p class="c0-small" style="margin-top:.8rem">${complet() ? 'Version complète : les 21 jours sont ouverts.' : `Version gratuite : les ${FREE_DAYS} premiers jours et la respiration guidée.`}</p>`;
    view.querySelector('#go').onclick = demarrer;
    return;
  }
  const c = courant();
  if (!vu) vu = c;
  const n = vu;
  const j = DATA.jours[n - 1];
  if (!accessible(n, { complet: complet(), courant: c })) {
    const futur = n > c;
    view.innerHTML = `${navJours(n, c)}<div class="c0-card lockcard"><p class="step">Jour ${n} · ${esc(j.theme)}</p><h2>${esc(j.titre)}</h2>
      <p>${futur && complet() ? `Ce jour s'ouvre dans ${n - c} jour${n - c > 1 ? 's' : ''}. Une action à la fois : c'est ce qui fait marcher le programme.` : 'Ce jour fait partie de la version complète.'}</p>
      ${futur && complet() ? '' : '<button class="c0-btn c0-gold" id="off">Débloquer les 21 jours</button>'}</div>`;
    bindNav();
    view.querySelector('#off')?.addEventListener('click', () => offer(`Les jours ${FREE_DAYS + 1} à 21 font partie de la version complète.`));
    return;
  }
  const faits = s.get(`faits.${n}`, []);
  const nuitJ = journal()[n];
  const sem = DATA.semaines[j.semaine - 1];
  const bilanSem = (n === 7 || n === 14) ? bilanSemaine(j.semaine) : '';
  view.innerHTML = `${navJours(n, c)}
    <article class="day"><p class="step">Jour ${n} sur 21 · Semaine ${j.semaine} · ${esc(sem.titre)}</p>
    <h2>${esc(j.titre)}</h2>
    <p class="why"><b>Pourquoi</b> ${esc(j.pourquoi)}</p>
    <h3>Ton action du jour</h3>
    <div class="acts">${j.actions.map((a, i) => `<label class="act"><input type="checkbox" data-a="${i}" ${faits.includes(i) ? 'checked' : ''}><span>${esc(a)}</span></label>`).join('')}</div>
    <p class="tip">✦ <b>Astuce</b> ${esc(j.astuce)}</p>
    ${bilanSem}
    ${n === 18 ? '<button class="c0-btn" id="resp">🌬️ Lancer la respiration 4-6 guidée</button>' : ''}
    ${n === 19 ? '<button class="c0-btn" id="rel">🧘 Lancer le relâchement guidé</button>' : ''}
    ${n === 13 ? '<button class="c0-btn" id="rout">🌙 Créer ma routine du soir</button>' : ''}
    ${n === 21 ? '<button class="c0-btn" id="fin">🏁 Faire mon bilan final</button>' : ''}
    <div class="c0-card"><b>📝 Mon journal de la nuit</b>
      <p class="c0-small">${nuitJ ? `Rempli : qualité ${nuitJ.qualite}/5, endormi en ${nuitJ.endormi ?? '?'} min.` : 'À remplir demain matin, en 1 minute.'}</p>
      <button class="c0-btn c0-gold" id="nuit">${nuitJ ? 'Modifier ma nuit' : 'Remplir ma nuit'}</button></div></article>`;
  bindNav();
  view.querySelectorAll('[data-a]').forEach((cb) => cb.onchange = () => {
    const f = new Set(s.get(`faits.${n}`, []));
    cb.checked ? f.add(+cb.dataset.a) : f.delete(+cb.dataset.a);
    s.set(`faits.${n}`, [...f]);
    if (f.size === j.actions.length) { toast('Bravo, action du jour faite !'); track('sommeil_action_faite', { jour: n }); }
  });
  view.querySelector('#nuit').onclick = () => formNuit(n);
  view.querySelector('#resp')?.addEventListener('click', () => render('outils', 'resp'));
  view.querySelector('#rel')?.addEventListener('click', () => render('outils', 'rel'));
  view.querySelector('#rout')?.addEventListener('click', () => render('plan'));
  view.querySelector('#fin')?.addEventListener('click', () => render('plan', 'bilan'));
  track('sommeil_jour_vu', { jour: n });
}

function navJours(n, c) {
  return `<div class="dnav"><button class="c0-chip" id="prev" ${n <= 1 ? 'disabled' : ''} aria-label="Jour précédent">◀</button>
    <div class="dots" aria-label="Progression">${Array.from({ length: 21 }, (_, i) => {
      const k = i + 1; const ok = journal()[k]; const cls = k === n ? 'cur' : ok ? 'done' : k <= c ? 'open' : '';
      return `<span class="${cls}" title="Jour ${k}"></span>`;
    }).join('')}</div>
    <button class="c0-chip" id="next" ${n >= 21 ? 'disabled' : ''} aria-label="Jour suivant">▶</button></div>`;
}
function bindNav() {
  view.querySelector('#prev').onclick = () => { vu = Math.max(1, vu - 1); jourEcran(); };
  view.querySelector('#next').onclick = () => { vu = Math.min(21, vu + 1); jourEcran(); };
}

function bilanSemaine(sem) {
  const m = moyennes(journal())[sem - 1];
  if (!m.nuits) return '<div class="c0-card"><b>Ta semaine en chiffres</b><p class="c0-small">Remplis ton journal pour voir tes moyennes ici.</p></div>';
  return `<div class="c0-card"><b>Ta semaine ${sem} en chiffres</b><div class="stats">
    <div><b>${m.qualite ?? '—'}</b><span>qualité /5</span></div><div><b>${m.energie ?? '—'}</b><span>énergie /5</span></div>
    <div><b>${m.endormi ?? '—'}</b><span>min pour t'endormir</span></div></div>
    <p class="c0-small">Un petit progrès est un vrai progrès : le sommeil change en quelques semaines, pas en une nuit.</p></div>`;
}

function formNuit(n) {
  const v = journal()[n] || {};
  const stars = (name, val) => `<div class="scale" role="radiogroup">${[1, 2, 3, 4, 5].map((k) => `<label class="pill"><input type="radio" name="${name}" value="${k}" ${val === k ? 'checked' : ''}><span>${k}</span></label>`).join('')}</div>`;
  const d = sheet(`Ma nuit · jour ${n}`, `<form id="fn">
    <div class="two"><div class="field"><label for="couche">Couché à</label><input id="couche" name="couche" type="time" value="${esc(v.couche || '')}"></div>
    <div class="field"><label for="leve">Levé à</label><input id="leve" name="leve" type="time" value="${esc(v.leve || depart()?.lever || '')}"></div></div>
    <div class="two"><div class="field"><label for="endormi">Endormi en (minutes)</label><input id="endormi" name="endormi" type="number" inputmode="numeric" min="0" max="600" value="${v.endormi ?? ''}"></div>
    <div class="field"><label for="reveils">Réveils</label><input id="reveils" name="reveils" type="number" inputmode="numeric" min="0" max="30" value="${v.reveils ?? ''}"></div></div>
    <div class="field"><label>Qualité de la nuit (1 à 5)</label>${stars('qualite', v.qualite)}</div>
    <div class="field"><label>Énergie au réveil (1 à 5)</label>${stars('energie', v.energie)}</div>
    <label class="act"><input type="checkbox" name="action" ${v.action ? 'checked' : ''}><span>J'ai fait l'action du jour</span></label>
    <div class="field"><label for="note">Note (facultatif)</label><textarea id="note" name="note" maxlength="500">${esc(v.note || '')}</textarea></div>
    <button class="c0-btn c0-gold" type="submit">Enregistrer ma nuit</button><p class="c0-msg" aria-live="polite"></p></form>`);
  const f = d.querySelector('#fn');
  f.onsubmit = (e) => {
    e.preventDefault();
    const r = nuit(Object.fromEntries(new FormData(f)));
    if (!r.ok) { const m = f.querySelector('.c0-msg'); m.textContent = r.erreur; m.className = 'c0-msg err'; return; }
    s.set('journal', { ...journal(), [n]: r.nuit });
    track('sommeil_nuit', { jour: n, qualite: r.nuit.qualite });
    d.close();
    toast('Nuit enregistrée');
    render(current);
  };
}

/* ---------------- Journal des 21 nuits ---------------- */
function journalEcran() {
  stopTimers();
  if (!depart()) { view.innerHTML = '<p class="empty">Commence par ton point de départ (onglet Programme) pour ouvrir ton journal.</p>'; return; }
  const J = journal();
  const max = complet() ? 21 : FREE_DAYS;
  const rows = [];
  for (let k = 1; k <= max; k++) {
    const v = J[k];
    const lit = v ? auLit(v.couche, v.leve) : null;
    rows.push(`<tr><th scope="row">J${k}</th><td>${v?.couche || '—'}</td><td>${v?.endormi ?? '—'}</td><td>${v?.reveils ?? '—'}</td><td>${v?.leve || '—'}</td><td>${lit ? `${Math.floor(lit / 60)} h ${String(lit % 60).padStart(2, '0')}` : '—'}</td><td>${v?.qualite ?? '—'}</td><td>${v?.energie ?? '—'}</td><td>${v?.action ? '✓' : ''}</td></tr>`);
  }
  const bars = Array.from({ length: 21 }, (_, i) => { const q = J[i + 1]?.qualite || 0; return `<rect x="${i * 14 + 2}" y="${100 - q * 18}" width="10" height="${q * 18}" rx="2" class="${q >= 4 ? 'g' : q ? 'm' : ''}"><title>Jour ${i + 1} : ${q || '—'}/5</title></rect>`; }).join('');
  view.innerHTML = `<h2>Mon journal des 21 nuits</h2>
    <svg class="chart" viewBox="0 0 296 104" role="img" aria-label="Qualité de chaque nuit, de 1 à 5">${bars}<line x1="0" y1="100" x2="296" y2="100"/></svg>
    <p class="c0-small">Qualité de chaque nuit (barre dorée : 4 ou 5 sur 5).</p>
    ${complet() ? `<div class="c0-card"><b>Tes moyennes par semaine</b><div class="weeks">${moyennes(J).map((m) => `<div><span>Semaine ${m.semaine}</span><b>${m.qualite ?? '—'}</b><small>qualité · ${m.endormi ?? '—'} min</small></div>`).join('')}</div></div>` : ''}
    <div class="tablewrap"><table class="jt"><thead><tr><th></th><th>Couché</th><th>Endormi (min)</th><th>Réveils</th><th>Levé</th><th>Au lit</th><th>Qualité</th><th>Énergie</th><th>Action</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
    ${complet() ? '' : '<div class="c0-card"><p class="c0-small">Version gratuite : journal des 3 premières nuits. La version complète ouvre les 21 nuits et tes moyennes semaine par semaine.</p><button class="c0-btn c0-gold" id="off">Débloquer les 21 nuits</button></div>'}`;
  view.querySelector('#off')?.addEventListener('click', () => offer('Le journal des 21 nuits fait partie de la version complète.'));
}

/* ---------------- Outils du soir ---------------- */
function outilsEcran(sub) {
  stopTimers();
  if (sub === 'resp') return respiration();
  if (sub === 'rel') return relachement();
  if (sub === 'inf') return infusions();
  if (sub === '20') return regle20();
  view.innerHTML = `<h2>Outils du soir</h2><div class="list">
    <button class="c0-tile" data-t="resp"><span class="ico" aria-hidden="true">🌬️</span><b>Respiration 4-6 guidée</b><small>5 minutes · gratuit</small></button>
    <button class="c0-tile" data-t="20"><span class="ico" aria-hidden="true">⏱️</span><b>La règle des 20 minutes</b><small>Si tu ne dors pas · gratuit</small></button>
    <button class="c0-tile" data-t="rel"><span class="ico" aria-hidden="true">🧘</span><b>Relâchement musculaire guidé</b><small>Des pieds au visage${complet() ? '' : ' · complet'}</small></button>
    <button class="c0-tile" data-t="inf"><span class="ico" aria-hidden="true">🍵</span><b>3 boissons chaudes du soir</b><small>Sans caféine${complet() ? '' : ' · complet'}</small></button></div>`;
  view.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => outilsEcran(b.dataset.t));
}
const retour = () => '<button class="c0-btn" id="back" style="margin-top:1rem">← Outils du soir</button>';
const bindRetour = () => { view.querySelector('#back').onclick = () => outilsEcran(); };

function respiration() {
  view.innerHTML = `<h2>Respiration 4-6</h2><p class="c0-muted">Allongé, une main sur le ventre. Inspire par le nez pendant 4 secondes, expire doucement par la bouche pendant 6 secondes.</p>
    <div class="breath"><div class="orb" id="orb"></div><p class="phase" id="ph" aria-live="polite">Prêt ?</p><p class="c0-small" id="left"></p></div>
    <div class="row-btns"><button class="c0-btn" data-min="2">2 min</button><button class="c0-btn c0-gold" data-min="5">5 min</button></div>
    <button class="c0-btn" id="stop" hidden>Arrêter</button>
    <p class="c0-small">Si compter t'agace, suis simplement le mouvement de ta main qui monte et descend.</p>${retour()}`;
  bindRetour();
  const orb = view.querySelector('#orb'); const ph = view.querySelector('#ph'); const left = view.querySelector('#left');
  const stop = () => { stopTimers(); orb.className = 'orb'; ph.textContent = 'Terminé. Bonne nuit.'; view.querySelector('#stop').hidden = true; };
  view.querySelector('#stop').onclick = stop;
  view.querySelectorAll('[data-min]').forEach((b) => b.onclick = () => {
    stopTimers();
    const cycles = Math.round((+b.dataset.min * 60) / 10);
    track('sommeil_respiration', { minutes: +b.dataset.min });
    view.querySelector('#stop').hidden = false;
    let i = 0;
    const cycle = () => {
      if (i >= cycles) return stop();
      left.textContent = `Cycle ${i + 1} sur ${cycles}`;
      orb.className = 'orb in'; ph.textContent = 'Inspire… 4';
      timers.push(setTimeout(() => { orb.className = 'orb out'; ph.textContent = 'Expire… 6'; }, 4000));
      timers.push(setTimeout(() => { i++; cycle(); }, 10000));
    };
    cycle();
  });
}

function regle20() {
  view.innerHTML = `<h2>La règle des 20 minutes</h2>
    <div class="c0-card"><ol class="steps"><li>Tu ne dors pas après environ 20 minutes ? <b>Ne regarde pas l'heure</b> : lève-toi.</li>
    <li>Va dans une autre pièce, <b>lumière douce</b>, activité calme et ennuyeuse (lire du papier, plier du linge).</li>
    <li>Reviens au lit <b>seulement quand le sommeil revient</b>.</li></ol>
    <p class="c0-small">Rester longtemps éveillé au lit à s'énerver associe le lit à l'agitation. Se lever un moment casse ce cercle. Tu n'« abandonnes » pas : tu aides ton corps.</p></div>
    <p class="tip">« Un réveil est normal, le sommeil va revenir. »</p>${retour()}`;
  bindRetour();
}

function relachement() {
  if (!complet()) { verrou('Relâchement musculaire guidé', 'Contracte puis relâche chaque groupe de muscles, des pieds au visage, guidé seconde par seconde.', 'Le relâchement guidé fait partie de la version complète.'); view.insertAdjacentHTML('beforeend', retour()); bindRetour(); return; }
  const G = DATA.relachement;
  view.innerHTML = `<h2>Relâchement musculaire</h2><p class="c0-muted">Contracte 5 secondes, relâche 10 secondes. On remonte des pieds jusqu'au visage, puis 3 respirations lentes.</p>
    <div class="breath"><p class="phase big" id="grp">${esc(G[0])}</p><p class="phase" id="ph" aria-live="polite">Prêt ?</p><div class="prog"><div id="bar" style="width:0"></div></div></div>
    <button class="c0-btn c0-gold" id="go">Commencer (2 minutes)</button>${retour()}`;
  bindRetour();
  view.querySelector('#go').onclick = () => {
    stopTimers(); track('sommeil_relachement', {});
    let t = 0;
    G.forEach((g, i) => {
      timers.push(setTimeout(() => { view.querySelector('#grp').textContent = g; view.querySelector('#ph').textContent = 'Contracte… 5 secondes'; view.querySelector('#bar').style.width = `${(i / G.length) * 100}%`; }, t));
      timers.push(setTimeout(() => { view.querySelector('#ph').textContent = 'Relâche… 10 secondes'; }, t + 5000));
      t += 15000;
    });
    timers.push(setTimeout(() => { view.querySelector('#grp').textContent = 'Tout le corps'; view.querySelector('#ph').textContent = '3 respirations lentes, puis laisse venir le sommeil.'; view.querySelector('#bar').style.width = '100%'; }, t));
  };
}

function infusions() {
  if (!complet()) { verrou('3 boissons chaudes du soir', 'Une boisson chaude et sans caféine fait un excellent signal de fin de journée : 3 recettes simples, avec leurs précautions.', 'Les recettes du soir font partie de la version complète.'); view.insertAdjacentHTML('beforeend', retour()); bindRetour(); return; }
  view.innerHTML = `<h2>3 boissons chaudes du soir</h2><p class="c0-muted">Une boisson chaude et sans caféine fait un excellent signal de fin de journée.</p>
    ${DATA.recettes.map((r) => `<div class="c0-card"><b>${esc(r.titre)}</b><p class="c0-small">${esc(r.sous)}</p><ul>${r.ingredients.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>${esc(r.prep)}</p></div>`).join('')}
    <p class="c0-warn c0-small">${esc(DATA.precautions)}</p>
    <div class="c0-card"><p class="c0-small">Envie d'autres recettes ? <a href="/livres/" data-cta="appli-sommeil-livre">Les Élixirs Nuits Profondes</a>, 40 élixirs du soir.</p></div>${retour()}`;
  bindRetour();
}

/* ---------------- Mon plan : routine du soir, plan sommeil, bilan final ---------------- */
function planEcran(sub) {
  stopTimers();
  if (!complet()) { verrou('Mon plan sommeil', 'Compose ta routine du soir (gestes, ordre et heures), écris ton plan sommeil et fais ton bilan final comparé à ton point de départ.', 'Le plan sommeil et le bilan final font partie de la version complète.'); return; }
  if (sub === 'bilan') return bilanFinal();
  const p = s.get('plan', {});
  const routine = s.get('routine', []);
  view.innerHTML = `<h2>Ma routine du soir</h2><p class="c0-muted">Choisis 3 à 4 gestes calmes, toujours dans le même ordre, sur 30 minutes.</p>
    <div class="c0-chips" id="g">${DATA.gestes.map((g) => `<button class="c0-chip" aria-pressed="${routine.some((r) => r.geste === g)}">${esc(g)}</button>`).join('')}</div>
    <ol class="routine">${routine.map((r, i) => `<li><input type="time" data-h="${i}" value="${esc(r.heure || '')}" aria-label="Heure"><span>${esc(r.geste)}</span>
      <button class="mini" data-up="${i}" aria-label="Monter" ${i ? '' : 'disabled'}>↑</button></li>`).join('')}</ol>
    <h2>Mon plan sommeil</h2>
    <form id="pl"><div class="two">
      <div class="field"><label for="p-lever">Heure de lever</label><input id="p-lever" name="lever" type="time" value="${esc(p.lever || '')}"></div>
      <div class="field"><label for="p-coucher">Heure de coucher</label><input id="p-coucher" name="coucher" type="time" value="${esc(p.coucher || '')}"></div>
      <div class="field"><label for="p-caf">Dernière caféine</label><input id="p-caf" name="cafeine" type="time" value="${esc(p.cafeine || '14:00')}"></div>
      <div class="field"><label for="p-ecr">Écrans coupés à</label><input id="p-ecr" name="ecrans" type="time" value="${esc(p.ecrans || '')}"></div></div>
      <div class="field"><label for="p-hab">Mes 3 habitudes clés à garder</label><textarea id="p-hab" name="habitudes" maxlength="400">${esc(p.habitudes || '')}</textarea></div>
      <div class="field"><label for="p-dif">Si une nuit est difficile, je…</label><textarea id="p-dif" name="difficile" maxlength="300" placeholder="ex. : je garde mon heure de lever et j'applique la règle des 20 minutes">${esc(p.difficile || '')}</textarea></div></form>
    <button class="c0-btn c0-gold" id="copy">Copier mon plan</button>
    <button class="c0-btn" id="bilan">🏁 Mon bilan final</button>`;
  view.querySelectorAll('#g button').forEach((b) => b.onclick = () => {
    let r = s.get('routine', []);
    const g = b.textContent;
    r = r.some((x) => x.geste === g) ? r.filter((x) => x.geste !== g) : [...r, { geste: g, heure: '' }];
    s.set('routine', r); planEcran();
  });
  view.querySelectorAll('[data-h]').forEach((inp) => inp.onchange = () => { const r = s.get('routine', []); r[+inp.dataset.h].heure = inp.value; s.set('routine', r); });
  view.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const r = s.get('routine', []); const i = +b.dataset.up; [r[i - 1], r[i]] = [r[i], r[i - 1]]; s.set('routine', r); planEcran(); });
  const form = view.querySelector('#pl');
  form.addEventListener('input', () => s.set('plan', Object.fromEntries(new FormData(form))));
  view.querySelector('#copy').onclick = async () => {
    const txt = planTexte(s.get('plan', {}), s.get('routine', []));
    track('sommeil_plan_copie', {});
    try { await navigator.clipboard.writeText(txt); toast('Plan copié : colle-le dans tes notes'); } catch { sheet('Mon plan', `<pre class="out">${esc(txt)}</pre>`); }
  };
  view.querySelector('#bilan').onclick = () => bilanFinal();
}

function bilanFinal() {
  const dep = depart();
  if (!dep) { view.innerHTML = '<p class="empty">Commence par ton point de départ (onglet Programme).</p>'; return; }
  const fin = s.get('fin', null);
  if (!fin) {
    const go = ({ reponses }) => { s.set('fin', { date: today(), reponses, score: score(reponses) }); track('sommeil_bilan', { avant: dep.score, apres: score(reponses) }); bilanFinal(); };
    view.dataset.mode = 'fin';
    return questionnaire('fin', 'Jour 21 · Mon bilan final', 'Où en est ton sommeil maintenant ?', go);
  }
  const cmp = comparer(dep.reponses, fin.reponses, DATA.questions);
  const gain = dep.score - fin.score;
  view.innerHTML = `<h2>Mon bilan final</h2>
    <div class="stats"><div><b>${dep.score}</b><span>gêne au départ /16</span></div><div><b>${fin.score}</b><span>gêne aujourd'hui /16</span></div><div><b>${gain > 0 ? '−' + gain : gain < 0 ? '+' + (-gain) : '='}</b><span>évolution</span></div></div>
    <ul class="cmp">${cmp.map((c) => `<li class="${c.sens}"><span>${esc(c.q)}</span><small>${esc(c.avant)} → <b>${esc(c.apres)}</b></small></li>`).join('')}</ul>
    <p class="c0-warn c0-small">${esc(DATA.fin)}</p>
    <button class="c0-btn" id="redo">Refaire mon bilan</button>
    <button class="c0-btn" id="back">← Mon plan</button>`;
  view.querySelector('#redo').onclick = () => { s.del('fin'); bilanFinal(); };
  view.querySelector('#back').onclick = () => planEcran();
}

/* ---------------- Aide ---------------- */
function aideEcran() {
  stopTimers();
  view.innerHTML = `<h2>Comment ça marche</h2>
    <ol class="steps"><li><b>Jour 0</b> : ton point de départ, 8 questions et ton heure de lever fixe.</li>
    <li><b>Chaque jour</b> : une action simple, tirée des recommandations d'hygiène du sommeil. Coche ce que tu as fait.</li>
    <li><b>Chaque matin</b> : ton journal de la nuit, en 1 minute.</li>
    <li><b>Jour 21</b> : ton bilan final et ton plan sommeil à garder.</li></ol>
    <div class="c0-card"><b>Gratuit ou complet</b><p class="c0-small">Gratuit : le point de départ, les ${FREE_DAYS} premiers jours, leur journal, la respiration 4-6 guidée et la règle des 20 minutes. Complet (${PRICE}, une seule fois) : les 21 jours, le journal des 21 nuits avec tes moyennes, le relâchement guidé, ta routine du soir, ton plan sommeil, le bilan final et 3 boissons du soir.</p>
    ${complet() ? '<p class="c0-msg ok">✔ Version complète active sur cet appareil.</p>' : '<button class="c0-btn c0-gold" id="off">J\'ai une clé / acheter</button>'}</div>
    <div class="c0-card"><b>Hors connexion</b><p class="c0-small">Après la première ouverture, l'appli fonctionne sans internet. Tes réponses restent sur ton téléphone.</p>
    <button class="c0-btn" id="install" hidden>📲 Installer sur mon téléphone</button></div>
    <div class="c0-card"><b>Version imprimable</b><p class="c0-small">Tu préfères le papier ? Le programme existe aussi en PDF de 32 pages à imprimer : <a href="https://fitfrenzy00.gumroad.com/l/reset-sommeil" target="_blank" rel="noopener" data-cta="appli-sommeil-pdf">Reset Sommeil 21 jours (PDF)</a>.</p></div>
    <p class="c0-warn c0-small">${esc(DATA.avertissement)}</p>
    ${depart() ? '<button class="c0-btn" id="reset">Recommencer le programme à zéro</button>' : ''}
    <p class="c0-small"><a href="/apps/conditions/">Conditions et confidentialité des applis</a> · Contact : <a href="mailto:chest0232&#64;gmail.com">chest0232&#64;gmail.com</a></p>`;
  view.querySelector('#off')?.addEventListener('click', () => offer(''));
  view.querySelector('#reset')?.addEventListener('click', () => {
    const d = sheet('Recommencer ?', '<p>Ton point de départ, ton journal, tes actions cochées et ton bilan seront effacés de ce téléphone. Ta routine et ton plan sont gardés.</p><button class="c0-btn c0-gold" id="yes">Oui, recommencer</button>');
    d.querySelector('#yes').onclick = () => {
      ['depart', 'journal', 'fin'].forEach((k) => s.del(k));
      for (let k = 1; k <= 21; k++) s.del(`faits.${k}`);
      vu = null; d.close(); toast('Programme remis à zéro'); render('jour');
    };
  });
  setupInstall(view.querySelector('#install'));
}

/* ---------------- Navigation ---------------- */
const SCREENS = { jour: jourEcran, journal: journalEcran, outils: outilsEcran, plan: planEcran, aide: aideEcran };
function render(name, sub) {
  current = name;
  delete view.dataset.mode;
  document.querySelectorAll('.c0-nav button').forEach((b) => { if (b.dataset.go === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  SCREENS[name](sub);
  window.scrollTo(0, 0);
}
document.querySelectorAll('.c0-nav button').forEach((b) => b.onclick = () => {
  if (b.dataset.go === 'jour') vu = null;
  render(b.dataset.go);
});

(async function start() {
  registerSW();
  try { DATA = await (await fetch('./sommeil.json')).json(); } catch {
    view.innerHTML = '<p class="empty">Impossible de charger le programme. Vérifie ta connexion puis recharge la page.</p>'; return;
  }
  badge();
  render('jour');
  lic.recheck().then(badge);
})();
