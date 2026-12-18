import { candidates, filterRecipes, shoppingList, weekProgram, pickOfDay, scale, reasonsFor } from '../../apps/elixir/engine.mjs';
import fs from 'node:fs';
const data = JSON.parse(fs.readFileSync(process.argv[2] || new URL('./fixture.json', import.meta.url), 'utf8'));
let ok = 0, ko = 0;
const t = (n, c) => { if (c) { ok++; console.log('OK  ', n); } else { ko++; console.log('ÉCHEC', n); } };
// Règle de sécurité sur TOUTE la base : pour chaque situation, aucune recette proposée n'utilise une plante contre-indiquée.
const SITS = ['grossesse','allaitement','enfant','anticoagulants','hypertension','diabete','medicaments'];
for (const s of SITS) {
  const { ok: list } = filterRecipes(data, { situations: [s], allergies: [] });
  const bad = list.filter(r => (r.contre||[]).includes(s) || r.ingredients.some(i => i.plante && ((data.plantes[i.plante]?.contre||[]).includes(s) || (s==='medicaments' && data.plantes[i.plante]?.interactions))));
  t(`profil « ${s} » : aucune recette à risque proposée (${list.length} autorisées)`, bad.length === 0);
}
const g = reasonsFor(data.recettes.find(r=>r.id==='r1') || data.recettes[0], data, { situations: ['anticoagulants'], allergies: [] });
if (process.argv[2] === undefined) {
  t('raison lisible « gingembre + anticoagulants »', g.includes('gingembre + anticoagulants'));
  const a = filterRecipes(data, { situations: [], allergies: ['kiwi'] });
  t('allergie kiwi écarte le smoothie', a.excluded.some(e => e.recette.id === 'r4'));
  const c = candidates(data, { situations: [] , allergies: []}, { objectif: 'energie' });
  t('gratuit : recettes premium cachées', !c.recettes.some(r => !r.gratuit) && c.verrouillees === 1);
  t('complet : recettes premium visibles', candidates(data, { situations: [] }, { objectif: 'energie', complet: true }).recettes.length === 5);
  t('famille fruits filtre', candidates(data, { situations: [] }, { objectif: 'energie', familles: ['plantes'] }).recettes.every(r => r.ingredients.some(i => i.famille === 'plantes')));
  t('choix du jour stable', pickOfDay(data.recettes, '2026-12-18energie') === pickOfDay(data.recettes, '2026-12-18energie'));
  t('portions x2', scale({ quantite: 0.5, unite: '' }, 2) === '1');
  const sl = shoppingList([data.recettes[0], data.recettes[2]], 1);
  t('liste de courses additionne le citron (0,5 + 1 = 1,5)', sl.find(x => x.nom === 'Citron').quantite === '1,5');
  const w = weekProgram(data, { situations: [] }, 'energie', new Date('2026-12-18'));
  t('programme 7 jours', w.length === 7 && new Set(w.slice(0, 5).map(d => d.recette.id)).size === 5);
}
console.log(`\n${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
