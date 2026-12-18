// Tests automatiques du Worker de licences (node test.mjs). Gumroad est simulé.
import worker from '../../workers/apps-license/worker.mjs';

const PID = 'PRODUIT_ELIXIR==';
let gumroad = null;
globalThis.fetch = async (url, opt) => {
  const p = new URLSearchParams(opt.body);
  return gumroad(p);
};
const env = { PRODUCTS: JSON.stringify({ elixir: PID }), LICENSE_RATE_LIMITER: { limit: async () => ({ success: true }) } };
const call = (body, extra = {}) =>
  worker.fetch(new Request('https://w.example/api/license', {
    method: 'POST',
    headers: { Origin: 'https://chest0.fr', 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4', ...extra.headers },
    body: JSON.stringify(body),
  }), extra.env || env).then(async (r) => ({ status: r.status, ...(await r.json()) }));

const ok = (uses, more = {}) => async (p) => new Response(JSON.stringify({ success: true, uses, purchase: { product_id: p.get('product_id'), refunded: false, ...more } }), { status: 200 });
let pass = 0, failN = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('OK  ', name); } catch (e) { failN++; console.log('ÉCHEC', name, '→', e.message); } };
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)); };

await t('clé valide acceptée (1er appareil)', async () => { gumroad = ok(1); const r = await call({ app: 'elixir', license_key: 'ABCD-1234', activate: true }); eq([r.valid, r.devices_left], [true, 2]); });
await t('3e appareil accepté', async () => { gumroad = ok(3); eq((await call({ app: 'elixir', license_key: 'ABCD-1234', activate: true })).valid, true); });
await t('4e appareil refusé', async () => { gumroad = ok(4); const r = await call({ app: 'elixir', license_key: 'ABCD-1234', activate: true }); eq([r.valid, r.code], [false, 'too_many_devices']); });
await t('revérification ne compte pas d\'appareil', async () => { let inc; gumroad = async (p) => { inc = p.get('increment_uses_count'); return ok(4)(p); }; const r = await call({ app: 'elixir', license_key: 'ABCD-1234', activate: false }); eq([r.valid, inc], [true, 'false']); });
await t('activation incrémente le compteur', async () => { let inc; gumroad = async (p) => { inc = p.get('increment_uses_count'); return ok(1)(p); }; await call({ app: 'elixir', license_key: 'ABCD-1234', activate: true }); eq(inc, 'true'); });
await t('fausse clé refusée (404 Gumroad)', async () => { gumroad = async () => new Response('{}', { status: 404 }); eq((await call({ app: 'elixir', license_key: 'FAUSSE-CLE', activate: true })).valid, false); });
await t('clé remboursée refusée', async () => { gumroad = ok(1, { refunded: true }); eq((await call({ app: 'elixir', license_key: 'ABCD-1234' })).valid, false); });
await t('clé d\'un autre produit refusée', async () => { gumroad = async () => new Response(JSON.stringify({ success: true, uses: 1, purchase: { product_id: 'AUTRE', refunded: false } }), { status: 200 }); eq((await call({ app: 'elixir', license_key: 'ABCD-1234' })).valid, false); });
await t('appli inconnue refusée', async () => { gumroad = ok(1); const r = await call({ app: 'inconnue', license_key: 'ABCD-1234' }); eq([r.valid, r.code], [false, 'unknown_app']); });
await t('origine étrangère refusée (403)', async () => { gumroad = ok(1); eq((await call({ app: 'elixir', license_key: 'ABCD-1234' }, { headers: { Origin: 'https://pirate.example' } })).status, 403); });
await t('champ inattendu refusé (400)', async () => { eq((await call({ app: 'elixir', license_key: 'ABCD-1234', x: 1 })).status, 400); });
await t('sans limiteur : vérification quand même', async () => { gumroad = ok(1); eq((await call({ app: 'elixir', license_key: 'ABCD-1234' }, { env: {} })).valid, true); });
await t('produit par défaut = vrai identifiant Gumroad', async () => { let pid; gumroad = async (p) => { pid = p.get('product_id'); return ok(1)(p); }; await call({ app: 'elixir', license_key: 'ABCD-1234' }, { env: {} }); eq(pid, '-l10xTtrV3yOJicgX5iErA=='); });
await t('limite de débit atteinte → 429', async () => { eq((await call({ app: 'elixir', license_key: 'ABCD-1234' }, { env: { ...env, LICENSE_RATE_LIMITER: { limit: async () => ({ success: false }) } } })).status, 429); });
await t('Gumroad en panne → 503', async () => { gumroad = async () => new Response('x', { status: 500 }); eq((await call({ app: 'elixir', license_key: 'ABCD-1234' })).status, 503); });

console.log(`\n${pass} réussis, ${failN} échoués`);
process.exit(failN ? 1 : 0);
