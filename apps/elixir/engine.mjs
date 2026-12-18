/* Mon élixir du jour — moteur (sans interface), testé automatiquement.
   Données : elixirs.json, généré depuis BIBLIOTHEQUE_ELIXIRS_MASTER.xlsm. */

export const OBJECTIFS = [
  { id: 'energie', label: 'Énergie', ico: '⚡' },
  { id: 'stress', label: 'Stress', ico: '🌿' },
  { id: 'sommeil', label: 'Sommeil', ico: '🌙' },
  { id: 'immunite', label: 'Immunité et respiration', ico: '🛡️' },
  { id: 'digestion', label: 'Digestion', ico: '🍃' },
  { id: 'detox', label: 'Détox', ico: '💧' },
  { id: 'memoire', label: 'Mémoire et concentration', ico: '🧠' },
  { id: 'sport', label: 'Sport', ico: '🏃' },
  { id: 'poids', label: 'Poids et glycémie', ico: '⚖️' },
  { id: 'articulations', label: 'Articulations', ico: '🦴' },
  { id: 'circulation', label: 'Circulation', ico: '❤️' },
  { id: 'beaute', label: 'Beauté de la peau', ico: '✨' },
  { id: 'feminin', label: 'Équilibre féminin', ico: '🌸' },
  { id: 'masculin', label: 'Vitalité masculine', ico: '🔥' },
];

/* Situations du profil de sécurité (toujours gratuit). */
export const SITUATIONS = [
  { id: 'grossesse', label: 'Je suis enceinte' },
  { id: 'allaitement', label: 'J\'allaite' },
  { id: 'enfant', label: 'C\'est pour un enfant de moins de 12 ans' },
  { id: 'anticoagulants', label: 'Je prends un anticoagulant ou un antiagrégant (ex. : Kardégic, Xarelto, Previscan)' },
  { id: 'hypertension', label: 'J\'ai de l\'hypertension ou je prends un traitement pour la tension' },
  { id: 'diabete', label: 'J\'ai un diabète ou je prends un traitement pour la glycémie' },
  { id: 'medicaments', label: 'Je prends un autre traitement au long cours' },
];

export const SITUATION_COURTE = {
  grossesse: 'grossesse', allaitement: 'allaitement', enfant: 'enfant de moins de 12 ans',
  anticoagulants: 'anticoagulants', hypertension: 'hypertension', diabete: 'diabète',
  medicaments: 'traitement au long cours',
};

export const PREUVE = {
  solide: 'Preuves scientifiques solides',
  moderee: 'Quelques études encourageantes',
  faible: 'Preuves limitées',
  traditionnel: 'Usage traditionnel, peu étudié',
};

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Indique pourquoi une recette est écartée pour un profil (liste vide = autorisée).
 * Règles : contre-indications de la recette + de chaque plante utilisée + allergies.
 * Une situation inconnue des données n'autorise jamais rien par défaut :
 * « medicaments » écarte toute plante marquée « interactions ».
 */
export function reasonsFor(recipe, data, profile) {
  const sit = new Set(profile.situations || []);
  const reasons = [];
  const plantes = data.plantes || {};
  for (const c of recipe.contre || []) {
    if (sit.has(c)) reasons.push(`recette déconseillée : ${SITUATION_COURTE[c] || c}`);
  }
  for (const ing of recipe.ingredients || []) {
    const p = ing.plante ? plantes[ing.plante] : null;
    if (p) {
      for (const c of p.contre || []) {
        if (sit.has(c)) reasons.push(`${p.nom} + ${SITUATION_COURTE[c] || c}`);
      }
      if (sit.has('medicaments') && p.interactions) reasons.push(`${p.nom} + traitement au long cours (risque d'interaction)`);
    }
  }
  const allergies = (profile.allergies || []).map(norm).filter((a) => a.length >= 3);
  for (const ing of recipe.ingredients || []) {
    const n = norm(ing.nom);
    for (const a of allergies) if (n.includes(a)) reasons.push(`allergie déclarée : ${ing.nom}`);
  }
  return [...new Set(reasons)];
}

export function filterRecipes(data, profile) {
  const ok = [];
  const excluded = [];
  for (const r of data.recettes) {
    const why = reasonsFor(r, data, profile);
    if (why.length) excluded.push({ recette: r, raisons: why });
    else ok.push(r);
  }
  return { ok, excluded };
}

/** Recettes pour un objectif et des familles d'ingrédients (vide = peu importe). */
export function candidates(data, profile, { objectif, familles = [], complet = false }) {
  const { ok, excluded } = filterRecipes(data, profile);
  const fam = new Set(familles);
  const match = (r) =>
    (!objectif || r.objectifs.includes(objectif)) &&
    (!fam.size || r.ingredients.some((i) => fam.has(i.famille)));
  return {
    recettes: ok.filter(match).filter((r) => complet || r.gratuit),
    ecartees: excluded.filter((e) => match(e.recette)),
    verrouillees: complet ? 0 : ok.filter(match).filter((r) => !r.gratuit).length,
  };
}

/** Choix du jour stable : même date + même objectif = même première proposition. */
export function pickOfDay(list, seed) {
  if (!list.length) return null;
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return list[(h >>> 0) % list.length];
}

/** Quantités pour n portions (base : 1 portion). */
export function scale(ing, portions) {
  const q = Number(ing.quantite);
  if (!q || portions === 1) return ing.quantite_texte || formatQ(q, ing.unite);
  return formatQ(q * portions, ing.unite);
}

function formatQ(q, unite = '') {
  if (!q) return unite || '';
  const v = Math.round(q * 100) / 100;
  return `${String(v).replace('.', ',')}${unite ? ' ' + unite : ''}`;
}

/** Liste de courses : additionne les ingrédients de plusieurs recettes. */
export function shoppingList(recettes, portions = 1) {
  const m = new Map();
  for (const r of recettes) {
    for (const i of r.ingredients) {
      const k = norm(i.nom) + '|' + (i.unite || '');
      const cur = m.get(k) || { nom: i.nom, unite: i.unite || '', quantite: 0, texte: [] };
      if (Number(i.quantite)) cur.quantite += Number(i.quantite) * portions;
      else if (i.quantite_texte) cur.texte.push(i.quantite_texte);
      m.set(k, cur);
    }
  }
  return [...m.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((x) => ({
    nom: x.nom,
    quantite: x.quantite ? formatQ(x.quantite, x.unite) : [...new Set(x.texte)].join(', '),
  }));
}

/** Programme 7 jours : une recette différente par jour, en suivant l'objectif choisi. */
export function weekProgram(data, profile, objectif, startDate = new Date()) {
  const { recettes } = candidates(data, profile, { objectif, complet: true });
  const out = [];
  const pool = [...recettes];
  for (let d = 0; d < 7 && pool.length; d++) {
    const date = new Date(startDate.getTime() + d * 864e5);
    const r = pickOfDay(pool, date.toISOString().slice(0, 10) + objectif);
    out.push({ date, recette: r });
    pool.splice(pool.indexOf(r), 1);
    if (!pool.length) pool.push(...recettes.filter((x) => x !== r));
  }
  return out;
}
