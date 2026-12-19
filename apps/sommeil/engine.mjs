// Reset Sommeil 21 jours — logique pure (testable sans navigateur).

export const FREE_DAYS = 3;
export const REPONSES = ['jamais', 'parfois', 'souvent'];

const DAY = 864e5;
const toDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };

/** Jour du programme (1 à 21) d'après la date de départ ; 0 si pas commencé. */
export function jourCourant(depart, aujourdhui) {
  if (!depart) return 0;
  const n = Math.floor((toDate(aujourdhui) - toDate(depart)) / DAY) + 1;
  return Math.min(21, Math.max(1, n));
}

/** Le jour n est-il ouvert ? Gratuit : jours 1 à 3. Complet : jusqu'au jour courant (on peut relire). */
export function accessible(n, { complet, courant }) {
  if (n < 1 || n > 21) return false;
  if (!complet && n > FREE_DAYS) return false;
  return n <= Math.max(courant, 1);
}

/** Score d'un questionnaire (0 = aucune gêne, 16 = gêne maximale). */
export function score(rep = {}) {
  return Object.values(rep).reduce((t, v) => t + Math.max(0, REPONSES.indexOf(v)), 0);
}

/** Compare le point de départ et le bilan final, question par question. */
export function comparer(depart = {}, fin = {}, questions = []) {
  return questions.map((q, i) => {
    const a = REPONSES.indexOf(depart[i]);
    const b = REPONSES.indexOf(fin[i]);
    let sens = 'egal';
    if (a >= 0 && b >= 0) sens = b < a ? 'mieux' : b > a ? 'moins' : 'egal';
    return { q, avant: depart[i] || '—', apres: fin[i] || '—', sens };
  });
}

/** Valide et normalise une nuit du journal. Renvoie { ok, nuit, erreur }. */
export function nuit(raw = {}) {
  const h = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v || '') ? v : '');
  const n = (v, min, max) => { const x = Number(v); return Number.isFinite(x) && x >= min && x <= max ? Math.round(x) : null; };
  const out = {
    couche: h(raw.couche), leve: h(raw.leve),
    endormi: n(raw.endormi, 0, 600), reveils: n(raw.reveils, 0, 30),
    qualite: n(raw.qualite, 1, 5), energie: n(raw.energie, 1, 5),
    action: raw.action === true || raw.action === 'on' || raw.action === 'oui',
    note: String(raw.note || '').slice(0, 500),
  };
  if (out.qualite === null) return { ok: false, erreur: 'Choisis une note de qualité de 1 à 5.' };
  return { ok: true, nuit: out };
}

/** Durée au lit en minutes entre coucher et lever (passe minuit). */
export function auLit(couche, leve) {
  if (!couche || !leve) return null;
  const m = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
  let d = m(leve) - m(couche);
  if (d <= 0) d += 1440;
  return d;
}

/** Moyennes par semaine du programme (1 à 3) à partir du journal { n: nuit }. */
export function moyennes(journal = {}) {
  const res = [1, 2, 3].map((s) => ({ semaine: s, nuits: 0, qualite: null, energie: null, endormi: null }));
  const acc = res.map(() => ({ q: [], e: [], d: [] }));
  for (const [k, v] of Object.entries(journal)) {
    const j = Number(k);
    if (!(j >= 1 && j <= 21) || !v) continue;
    const i = Math.ceil(j / 7) - 1;
    res[i].nuits++;
    if (v.qualite) acc[i].q.push(v.qualite);
    if (v.energie) acc[i].e.push(v.energie);
    if (v.endormi !== null && v.endormi !== undefined) acc[i].d.push(v.endormi);
  }
  const avg = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);
  res.forEach((r, i) => { r.qualite = avg(acc[i].q); r.energie = avg(acc[i].e); r.endormi = avg(acc[i].d); });
  return res;
}

/** Texte du plan sommeil, prêt à copier. */
export function planTexte(p = {}, routine = []) {
  const l = (k, v) => (v ? `${k} : ${v}` : null);
  return [
    'MON PLAN SOMMEIL',
    l('Heure de lever', p.lever), l('Heure de coucher', p.coucher),
    l('Dernière caféine', p.cafeine), l('Écrans coupés à', p.ecrans),
    routine.length ? `Ma routine du soir :\n${routine.map((r, i) => `${i + 1}. ${r.heure ? r.heure + ' · ' : ''}${r.geste}`).join('\n')}` : null,
    p.habitudes ? `Mes 3 habitudes clés :\n${p.habitudes}` : null,
    p.difficile ? `Si une nuit est difficile, je… ${p.difficile}` : null,
  ].filter(Boolean).join('\n');
}
