// Chest0 — vérification des licences des applis compagnons (fail-closed).
// Indépendant du Worker de Photo Cleaner (aucun changement pour le produit déjà vendu).
//
// POST /api/license  { "app": "elixir", "license_key": "XXXX-...", "activate": true|false }
//   activate=true  : première saisie de la clé sur un appareil → compte un appareil (max 3)
//   activate=false : revérification périodique → ne compte rien
// Réponse : { valid, app, devices_left?, code? }
//
// Identifiants de produits Gumroad des applis (une appli absente = refusée).
// Peut être remplacé par la variable d'environnement PRODUCTS (JSON) dans Cloudflare.
const DEFAULT_PRODUCTS = {
  elixir: '-l10xTtrV3yOJicgX5iErA==',
  replique: 'loOzC0vEYSRLvz5xpQLEcw==',
  sommeil: 'i5OGH-FBpdCO-BhKKKLohw==',
};

const SITE = 'https://chest0.fr';
const ALLOWED_ORIGINS = new Set([SITE, 'https://www.chest0.fr']);
const API = 'https://api.gumroad.com/v2/licenses/verify';
const MAX_DEVICES = 3;
const APP_RE = /^[a-z][a-z0-9-]{1,30}$/;
const KEY_RE = /^[A-Za-z0-9_-]{6,256}$/;

function json(body, status, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return new Response(JSON.stringify(body), { status, headers });
}

function products(env) {
  try {
    const p = env.PRODUCTS ? JSON.parse(env.PRODUCTS) : DEFAULT_PRODUCTS;
    return p && typeof p === 'object' ? p : DEFAULT_PRODUCTS;
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

async function readBody(request) {
  if (Number(request.headers.get('Content-Length') || 0) > 1024) return { error: 413 };
  if (!request.body) return { error: 400 };
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1024) {
        await reader.cancel();
        return { error: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { data: JSON.parse(text) };
  } catch {
    return { error: 400 };
  }
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const fail = (status, code, extra = {}) => json({ valid: false, ...(code ? { code } : {}), ...extra }, status, origin);

    if (url.pathname !== '/api/license') return fail(404, 'not_found');

    if (request.method === 'OPTIONS') {
      if (!ALLOWED_ORIGINS.has(origin)) return fail(403);
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        },
      });
    }
    if (request.method !== 'POST') return fail(405);
    if (!ALLOWED_ORIGINS.has(origin)) return fail(403);
    if ((request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415);

    // Limitation de débit facultative (liaison LICENSE_RATE_LIMITER si configurée).
    // Les clés Gumroad (32 caractères aléatoires) ne se devinent pas par essais successifs.
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip) return fail(403);
    if (env.LICENSE_RATE_LIMITER?.limit) {
      try {
        const decision = await env.LICENSE_RATE_LIMITER.limit({ key: ip });
        if (!decision?.success) return fail(429, 'too_many_requests');
      } catch { /* limiteur indisponible : on continue */ }
    }

    const { data: body, error } = await readBody(request);
    if (error) return fail(error);
    const keys = body && typeof body === 'object' ? Object.keys(body) : [];
    if (
      !body ||
      typeof body.app !== 'string' || !APP_RE.test(body.app) ||
      typeof body.license_key !== 'string' || !KEY_RE.test(body.license_key) ||
      ('activate' in body && typeof body.activate !== 'boolean') ||
      keys.some((k) => !['app', 'license_key', 'activate'].includes(k))
    ) return fail(400, 'bad_request');

    const productId = products(env)[body.app];
    if (!productId) return fail(200, 'unknown_app', { app: body.app });

    try {
      const payload = new URLSearchParams({
        product_id: productId,
        license_key: body.license_key,
        increment_uses_count: body.activate === true ? 'true' : 'false',
      });
      const upstream = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString(),
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });
      if ([400, 404, 422].includes(upstream.status)) return json({ valid: false, app: body.app }, 200, origin);
      if (!upstream.ok) {
        console.warn(JSON.stringify({ event: 'gumroad_http_error', status: upstream.status }));
        return fail(503, 'upstream_unavailable');
      }
      const result = await upstream.json();
      const sale = result?.purchase;
      const paid =
        result?.success === true &&
        sale?.product_id === productId &&
        sale?.refunded === false &&
        sale?.disputed !== true &&
        sale?.chargebacked !== true &&
        sale?.chargedback !== true;
      if (!paid) return json({ valid: false, app: body.app }, 200, origin);
      const uses = Number(result?.uses || 0);
      if (body.activate === true && uses > MAX_DEVICES) {
        return json({ valid: false, app: body.app, code: 'too_many_devices' }, 200, origin);
      }
      return json({ valid: true, app: body.app, devices_left: Math.max(0, MAX_DEVICES - uses) }, 200, origin);
    } catch (e) {
      console.warn(JSON.stringify({ event: 'gumroad_request_error', kind: e?.name }));
      return fail(503, 'upstream_unavailable');
    }
  },
};
