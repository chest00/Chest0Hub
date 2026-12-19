// Tests automatiques — moteur « La bonne réplique » (node replique_engine.test.mjs <repliques.json>)
import fs from 'node:fs';
import { quoiPour, quiDisponibles, repliques, serieQuiz, majProgression, fiche, MIN_PAR_COMBI } from '../../apps/replique/engine.mjs';
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let ok = 0, ko = 0;
const t = (n, c, info = '') => { if (c) { ok++; console.log('OK  ', n); } else { ko++; console.log('ÉCHEC', n, info); } };

// Couverture : chaque combinaison proposée qui / quoi / ton renvoie au moins 3 répliques.
let combis = 0, manque = [];
for (const qui of quiDisponibles(data)) for (const quoi of quoiPour(data, qui.id)) for (const ton of data.tons) {
  combis++;
  const r = repliques(data, { qui: qui.id, quoi: quoi.id, ton: ton.id, complet: true });
  if (r.cartes.length < 3 || r.total < MIN_PAR_COMBI) manque.push(`${qui.id}/${quoi.id}/${ton.id}`);
}
t(`couverture : ${combis} combinaisons qui/quoi/ton, toutes avec au moins 3 répliques`, manque.length === 0, manque.join(', '));
const toutes = data.situations.flatMap((s) => Object.values(s.r).map((x) => x.t));
t(`aucune réplique de plus de 200 caractères (${toutes.length} répliques)`, toutes.every((x) => x.length <= 200));
t('aucune réplique en double', new Set(toutes).size === toutes.length);
t('chaque réplique a un « pourquoi ça marche » et un « à éviter »', data.situations.every((s) => s.eviter && Object.values(s.r).every((x) => x.p)));
t('chaque situation renvoie à un tome (lien Amazon)', data.situations.every((s) => /amazon\.fr\/dp\//.test(s.livre.url)));
const r1 = repliques(data, { qui: 'c', quoi: 'blessant', ton: 'calme', complet: false, graine: 'x' });
t('gratuit : réplique gratuite d\'abord, les autres verrouillées', !r1.cartes[0].verrou && r1.cartes.slice(1).every((c) => c.verrou));
const a = repliques(data, { qui: 'c', quoi: 'blessant', ton: 'humour', complet: true, page: 0, graine: 'x' }).cartes.map((c) => c.id);
const b = repliques(data, { qui: 'c', quoi: 'blessant', ton: 'humour', complet: true, page: 1, graine: 'x' }).cartes.map((c) => c.id);
t('« 3 autres répliques » propose d\'autres situations', a.join() !== b.join());
t('quiz gratuit : 5 questions parmi les situations gratuites', serieQuiz(data, { graine: 'x' }).length === 5);
t('quiz complet : 10 questions, 3 réponses chacune', serieQuiz(data, { complet: true, graine: 'x' }).every((q) => q.options.length === 3) && serieQuiz(data, { complet: true }).length === 10);
let p = null; for (const r of [true, true, false, true]) p = majProgression(p, r);
t('progression : total, bonnes réponses et meilleure série', p.total === 4 && p.bonnes === 3 && p.record === 2 && p.serie === 1);
const f = fiche({ avec: 'mon chef', sujet: 'ma charge de travail', faits: 'j\'ai trois dossiers urgents cette semaine', besoin: 'prioriser', demande: 'qu\'on choisisse ensemble lequel décaler' });
t('fiche : phrase d\'ouverture construite', f.ouverture === "Je voudrais te parler de ma charge de travail. J'ai trois dossiers urgents cette semaine. J'ai besoin de prioriser. Je te propose qu'on choisisse ensemble lequel décaler.", f.ouverture);
console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
