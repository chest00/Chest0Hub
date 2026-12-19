import test from 'node:test';
import assert from 'node:assert/strict';
import { jourCourant, accessible, score, comparer, nuit, auLit, moyennes, planTexte } from '../apps/sommeil/engine.mjs';

test('jourCourant', () => {
  assert.equal(jourCourant(null, '2026-12-19'), 0);
  assert.equal(jourCourant('2026-12-19', '2026-12-19'), 1);
  assert.equal(jourCourant('2026-12-19', '2026-12-21'), 3);
  assert.equal(jourCourant('2026-12-01', '2027-03-01'), 21);
  assert.equal(jourCourant('2026-12-20', '2026-12-19'), 1);
  assert.equal(jourCourant('2027-03-27', '2027-03-29'), 3); // passage à l'heure d'été
});
test('accessible', () => {
  assert.equal(accessible(1, { complet: false, courant: 1 }), true);
  assert.equal(accessible(3, { complet: false, courant: 10 }), true);
  assert.equal(accessible(4, { complet: false, courant: 10 }), false);
  assert.equal(accessible(4, { complet: true, courant: 3 }), false);
  assert.equal(accessible(21, { complet: true, courant: 21 }), true);
  assert.equal(accessible(0, { complet: true, courant: 5 }), false);
});
test('score et comparer', () => {
  assert.equal(score(['jamais', 'parfois', 'souvent']), 3);
  assert.equal(score([]), 0);
  const c = comparer(['souvent', 'parfois', 'jamais'], ['parfois', 'parfois', 'souvent'], ['a', 'b', 'c']);
  assert.deepEqual(c.map((x) => x.sens), ['mieux', 'egal', 'moins']);
});
test('nuit', () => {
  assert.equal(nuit({}).ok, false);
  const r = nuit({ couche: '23:15', leve: '07:00', endormi: '25', reveils: '2', qualite: '4', energie: '3', action: 'on', note: 'x' });
  assert.deepEqual(r.nuit, { couche: '23:15', leve: '07:00', endormi: 25, reveils: 2, qualite: 4, energie: 3, action: true, note: 'x' });
  assert.equal(nuit({ qualite: '9' }).ok, false);
  assert.equal(nuit({ qualite: '3', couche: '25:00', endormi: '-3' }).nuit.couche, '');
  assert.equal(nuit({ qualite: '3', endormi: '-3' }).nuit.endormi, null);
});
test('auLit', () => {
  assert.equal(auLit('23:00', '07:00'), 480);
  assert.equal(auLit('01:00', '07:30'), 390);
  assert.equal(auLit('', '07:00'), null);
});
test('moyennes', () => {
  const m = moyennes({ 1: { qualite: 2, energie: 3, endormi: 40 }, 2: { qualite: 4, energie: 3, endormi: 20 }, 9: { qualite: 5, energie: 4, endormi: 10 }, 30: { qualite: 1 } });
  assert.deepEqual(m[0], { semaine: 1, nuits: 2, qualite: 3, energie: 3, endormi: 30 });
  assert.equal(m[1].qualite, 5);
  assert.equal(m[2].nuits, 0);
});
test('planTexte', () => {
  const t = planTexte({ lever: '07:00', difficile: 'je me lève' }, [{ geste: 'Douche tiède', heure: '22:00' }]);
  assert.match(t, /Heure de lever : 07:00/);
  assert.match(t, /1\. 22:00 · Douche tiède/);
  assert.doesNotMatch(t, /coucher/);
});
