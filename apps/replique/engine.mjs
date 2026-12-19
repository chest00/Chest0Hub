/* La bonne réplique — moteur (sans interface), testé automatiquement. */

export const MIN_PAR_COMBI = 3;

/** Types de situations proposés pour un interlocuteur (au moins 3 situations). */
export function quoiPour(data, qui) {
  const n = {};
  for (const s of data.situations) if (s.qui.includes(qui)) n[s.q] = (n[s.q] || 0) + 1;
  return data.quoi.filter((q) => (n[q.id] || 0) >= MIN_PAR_COMBI);
}

/** Interlocuteurs proposés (au moins un type de situation disponible). */
export function quiDisponibles(data) {
  return data.qui.filter((q) => quoiPour(data, q.id).length > 0);
}

function hash(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Ordre stable pour une graine donnée (même jour = mêmes propositions). */
export function ordonner(list, graine) {
  return list.map((x) => [hash(graine + x.id), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

/**
 * Répliques pour qui / quoi / ton.
 * complet : toutes les situations ; sinon les situations gratuites d'abord, les autres verrouillées.
 * page : 0, 1, 2… pour « 3 autres répliques ».
 */
export function repliques(data, { qui, quoi, ton, complet = false, page = 0, graine = '' }) {
  const toutes = ordonner(data.situations.filter((s) => s.q === quoi && s.qui.includes(qui)), graine + qui + quoi + ton);
  const carte = (s, verrou) => ({
    id: s.id, verrou, phrase: s.phrase, piege: s.piege, eviter: s.eviter,
    texte: s.r[ton].t, pourquoi: s.r[ton].p, livre: s.livre, src: s.src, ton,
  });
  if (complet) {
    const debut = (page * 3) % Math.max(toutes.length, 1);
    const tour = [...toutes.slice(debut), ...toutes.slice(0, debut)].slice(0, 3);
    return { cartes: tour.map((s) => carte(s, false)), total: toutes.length };
  }
  // Version gratuite : une réplique ouverte par résultat (une situation gratuite si possible),
  // les deux autres sont visibles mais verrouillées. Le quota du jour s'applique en plus.
  const premiere = toutes.find((s) => s.g) || toutes[0];
  const autres = toutes.filter((s) => s !== premiere);
  const cartes = [carte(premiere, false), ...autres.map((s) => carte(s, true))].slice(0, 3);
  return { cartes, total: toutes.length, verrouillees: autres.length };
}

/** Une question de quiz : la phrase et 3 réponses mélangées (calme / agressive / soumise). */
export function question(s, graine = '') {
  const opts = [
    { k: 'ok', t: s.r.calme.t },
    { k: 'agr', t: s.agr },
    { k: 'sou', t: s.soum },
  ];
  return { id: s.id, phrase: s.phrase, piege: s.piege, bonne: s.r.calme.t, pourquoi: s.r.calme.p, options: ordonner(opts.map((o) => ({ ...o, id: o.k })), graine + s.id) };
}

/** Série de quiz : gratuite = 5 questions parmi les situations gratuites ; complète = 10 parmi toutes. */
export function serieQuiz(data, { complet = false, graine = '' }) {
  const pool = complet ? data.situations : data.situations.filter((s) => s.g);
  return ordonner(pool, 'quiz' + graine).slice(0, complet ? 10 : 5).map((s) => question(s, graine));
}

/** Progression du quiz (enregistrée sur l'appareil). */
export function majProgression(p, bonne) {
  const n = { total: 0, bonnes: 0, serie: 0, record: 0, ...(p || {}) };
  n.total += 1;
  if (bonne) { n.bonnes += 1; n.serie += 1; n.record = Math.max(n.record, n.serie); } else n.serie = 0;
  return n;
}

/** Fiche « préparer une conversation difficile » en 5 étapes. */
export function fiche({ avec = '', sujet = '', faits = '', besoin = '', demande = '', sortie = '' }) {
  const t = (x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
  const ouverture = [
    sujet && `Je voudrais te parler de ${t(sujet)}.`,
    faits && `${t(faits)[0].toUpperCase()}${t(faits).slice(1)}.`,
    besoin && `J'ai besoin de ${t(besoin)}.`,
    demande && `Je te propose ${t(demande)}.`,
  ].filter(Boolean).join(' ');
  return {
    titre: `Conversation avec ${t(avec) || '…'}`,
    ouverture,
    sortie: t(sortie) ? `${t(sortie)}.` : 'Je préfère qu\'on reprenne cette discussion plus tard, au calme.',
  };
}
