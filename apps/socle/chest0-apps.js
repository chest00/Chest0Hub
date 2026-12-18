/* Chest0 — socle commun des applis compagnons.
   Licence Gumroad (3 appareils), quotas gratuits, installation, mesure d'audience,
   aide intégrée. Aucune donnée personnelle ne quitte l'appareil, sauf la clé de
   licence envoyée au vérificateur. */

export const LICENSE_API = 'https://chest0-apps-license.jmssosse.workers.dev/api/license';
const RECHECK_DAYS = 7;

/* ---------- Stockage local (tolérant aux navigateurs qui le refusent) ---------- */
export function store(app) {
  const p = `chest0.${app}.`;
  const mem = new Map();
  return {
    get(k, def = null) {
      try {
        const v = localStorage.getItem(p + k);
        return v === null ? def : JSON.parse(v);
      } catch {
        return mem.has(k) ? mem.get(k) : def;
      }
    },
    set(k, v) {
      mem.set(k, v);
      try { localStorage.setItem(p + k, JSON.stringify(v)); } catch { /* mémoire seule */ }
    },
    del(k) {
      mem.delete(k);
      try { localStorage.removeItem(p + k); } catch { /* rien */ }
    },
  };
}

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- Mesure d'audience (PostHog chargé par /assets/js/analytics.js) ---------- */
export function track(event, props = {}) {
  try { window.posthog?.capture?.(event, props); } catch { /* jamais bloquant */ }
}

/* ---------- Licence ---------- */
export function license(app, { fetchImpl = (...a) => fetch(...a), now = () => Date.now() } = {}) {
  const s = store(app);
  const state = () => s.get('licence', null);

  async function call(key, activate) {
    const r = await fetchImpl(LICENSE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app, license_key: key, activate }),
    });
    let data = {};
    try { data = await r.json(); } catch { /* corps vide */ }
    return { status: r.status, ...data };
  }

  return {
    isUnlocked: () => state()?.valid === true,

    /** Première saisie de la clé. Renvoie { ok, message }. */
    async activate(raw) {
      const key = String(raw || '').trim();
      if (!/^[A-Za-z0-9_-]{6,256}$/.test(key)) {
        return { ok: false, message: 'Cette clé ne ressemble pas à une clé Gumroad. Copiez-la depuis l\'e-mail de Gumroad, sans espace.' };
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { ok: false, message: 'Pas de connexion internet. Reconnectez-vous une minute pour valider la clé (une seule fois).' };
      }
      try {
        const r = await call(key, true);
        if (r.valid === true) {
          s.set('licence', { valid: true, key, checkedAt: now() });
          track('licence_activee', { app });
          return { ok: true, message: 'Version complète débloquée sur cet appareil. Merci !' };
        }
        if (r.code === 'too_many_devices') {
          return { ok: false, message: 'Cette clé est déjà utilisée sur 3 appareils. Écrivez à chest0232@gmail.com si vous avez changé de téléphone.' };
        }
        if (r.status === 429) return { ok: false, message: 'Trop d\'essais d\'affilée. Patientez une minute puis réessayez.' };
        if (r.status >= 500 || r.status === 0) return { ok: false, message: 'Le service de vérification ne répond pas. Réessayez dans quelques minutes.' };
        track('licence_refusee', { app });
        return { ok: false, message: 'Clé non reconnue pour cette appli. Vérifiez que vous avez acheté la bonne appli.' };
      } catch {
        return { ok: false, message: 'Le service de vérification ne répond pas. Réessayez dans quelques minutes.' };
      }
    },

    /** Revérification discrète : ne bloque jamais hors connexion ni en cas de panne. */
    async recheck() {
      const st = state();
      if (!st?.valid) return;
      if (now() - (st.checkedAt || 0) < RECHECK_DAYS * 864e5) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        const r = await call(st.key, false);
        if (r.status === 200 && r.valid === false && !r.code) {
          s.del('licence'); // clé remboursée ou annulée
          track('licence_revoquee', { app });
        } else if (r.valid === true) {
          s.set('licence', { ...st, checkedAt: now() });
        }
      } catch { /* on garde le déblocage */ }
    },

    forget() { s.del('licence'); },
  };
}

/* ---------- Quota gratuit journalier ---------- */
export function dailyQuota(app, name, limit, { day = today } = {}) {
  const s = store(app);
  const read = () => {
    const q = s.get(`quota.${name}`, null);
    return q && q.day === day() ? q : { day: day(), used: [] };
  };
  return {
    /** id déjà vu aujourd'hui → gratuit ; sinon consomme une place si possible. */
    take(id) {
      const q = read();
      if (q.used.includes(id)) return true;
      if (q.used.length >= limit) return false;
      q.used.push(id);
      s.set(`quota.${name}`, q);
      return true;
    },
    left: () => Math.max(0, limit - read().used.length),
    seen: () => read().used.slice(),
  };
}

/* ---------- Installation sur l'écran d'accueil ---------- */
export function setupInstall(button) {
  if (!button) return;
  let deferred = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) { button.hidden = true; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; button.hidden = false; });
  if (ios) button.hidden = false;
  button.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      const r = await deferred.userChoice;
      track('appli_installation', { choix: r.outcome });
      deferred = null;
      button.hidden = true;
    } else {
      sheet('Installer l\'appli', `
        <ol class="steps">
          <li>Touchez le bouton <b>Partager</b> de Safari (le carré avec une flèche vers le haut).</li>
          <li>Faites défiler et touchez <b>« Sur l'écran d'accueil »</b>.</li>
          <li>Touchez <b>Ajouter</b>. L'appli s'ouvre ensuite comme une vraie appli, même sans internet.</li>
        </ol>`);
    }
  });
}

/* ---------- Service worker ---------- */
export function registerSW(url = './sw.js') {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.__c0sw = navigator.serviceWorker.register(url)
      .then((reg) => { try { navigator.storage?.persist?.(); } catch { /* facultatif */ } return reg; })
      .catch((e) => { window.__c0swError = String(e && e.message || e); return null; });
  }
}

/* ---------- Petits éléments d'interface ---------- */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function toast(msg) {
  let t = document.querySelector('.c0-toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'c0-toast';
    t.setAttribute('role', 'status');
    document.body.append(t);
  }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 2600);
}

export function sheet(title, html) {
  const d = document.createElement('dialog');
  d.className = 'c0-sheet';
  d.innerHTML = `<div class="c0-sheet-head"><h2>${esc(title)}</h2>
    <button class="c0-close" aria-label="Fermer">✕</button></div><div class="c0-sheet-body">${html}</div>`;
  d.querySelector('.c0-close').onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal();
  return d;
}

/** Fenêtre « Débloquer la version complète » commune à toutes les applis. */
export function unlockSheet({ app, lic, buyUrl, price, perks, onUnlock, reason = '' }) {
  track('offre_vue', { app, raison: reason });
  if (!buyUrl) {
    // Fiche Gumroad pas encore créée : on annonce sans lien d'achat.
    return sheet('Version complète', `
    ${reason ? `<p class="c0-reason">${esc(reason)}</p>` : ''}
    <p><b>La version complète arrive très bientôt.</b> Elle comprendra :</p>
    <ul class="c0-perks">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    <a class="c0-btn c0-gold" href="/guide/" data-cta="appli-${esc(app)}-attente">Être prévenu (guide gratuit offert)</a>`);
  }
  const d = sheet('Version complète', `
    ${reason ? `<p class="c0-reason">${esc(reason)}</p>` : ''}
    <ul class="c0-perks">${perks.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    <a class="c0-btn c0-gold" href="${esc(buyUrl)}" target="_blank" rel="noopener" data-cta="appli-${esc(app)}-achat">Acheter — ${esc(price)}, paiement unique</a>
    <p class="c0-small">Après l'achat, Gumroad vous envoie une <b>clé de licence</b> par e-mail. Collez-la ci-dessous (une seule fois par appareil, 3 appareils maximum).</p>
    <form class="c0-key">
      <label for="c0-key-in">Ma clé de licence</label>
      <input id="c0-key-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX">
      <button class="c0-btn" type="submit">Valider ma clé</button>
      <p class="c0-msg" aria-live="polite"></p>
    </form>`);
  const form = d.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = form.querySelector('.c0-msg');
    const btn = form.querySelector('button');
    btn.disabled = true;
    msg.textContent = 'Vérification…';
    const r = await lic.activate(form.querySelector('input').value);
    btn.disabled = false;
    msg.textContent = r.message;
    msg.className = 'c0-msg ' + (r.ok ? 'ok' : 'err');
    if (r.ok) setTimeout(() => { d.close(); onUnlock?.(); }, 900);
  });
  return d;
}
