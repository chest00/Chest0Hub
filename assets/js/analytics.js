/* Mesure d'audience Chest0 — PostHog (hébergement UE), sans cookie.
   Aucune donnée personnelle, IP anonymisée, pas d'enregistrement de session.
   Exclusion du propriétaire : ouvrir une fois chest0.fr/?moi=1 sur chaque appareil
   (?moi=0 pour annuler). Seul ce réglage est gardé dans le navigateur concerné. */
(function () {
  var h = location.hostname;
  if (h !== "chest0.fr" && h !== "www.chest0.fr") return; // jamais en local
  try {
    var moi = new URLSearchParams(location.search).get("moi");
    if (moi === "1") localStorage.setItem("chest0_moi", "1");
    if (moi === "0") localStorage.removeItem("chest0_moi");
    if (localStorage.getItem("chest0_moi") === "1") return; // visites du propriétaire non comptées
  } catch (e) {}
  // Robots et navigateurs pilotés (tests automatiques, aperçus de liens) : jamais comptés.
  var ua = navigator.userAgent || "";
  if (navigator.webdriver || /HeadlessChrome|Claude|bot|crawl|spider|slurp|Lighthouse|facebookexternalhit|Prerender/i.test(ua)) return;
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  posthog.init("phc_oryhgAQhwpM4RrefCeGqm59TqXsnQxMEZGw4sD84zYXk", {
    api_host: "https://eu.i.posthog.com",
    cookieless_mode: "always",
    person_profiles: "identified_only",
    disable_session_recording: true,
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: true
  });
  // Univers et rubrique de chaque page : rattachés à tous les événements.
  var path = location.pathname;
  var meta = document.querySelector('meta[name="chest0-rubrique"]');
  var rubrique = meta ? meta.content : "";
  var univers = path === "/" || path === "/index.html" ? "accueil" :
    /^\/pro\//.test(path) ? "pro" :
    (/^\/(outils|jeux|photo-cleaner)\//.test(path) || rubrique === "numerique") ? "outils" : "bien-etre";
  posthog.register({ univers: univers, rubrique: rubrique });
  // Lecture réelle : un vrai lecteur reste sur la page ou la fait défiler. Sans ces deux signaux,
  // une personne qui lit une seule page pendant 3 minutes était comptée comme un départ immédiat.
  var vu15 = false, vuMoitie = false;
  setTimeout(function () {
    if (!vu15 && document.visibilityState === "visible") { vu15 = true; posthog.capture("lecture_15s", { page: path }); }
  }, 15000);
  window.addEventListener("scroll", function () {
    if (vuMoitie) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0 && window.scrollY / h >= 0.5) { vuMoitie = true; posthog.capture("lecture_moitie", { page: path }); }
  }, { passive: true });
  // Page merci vue : ce n'est PAS un compteur d'inscrits (la page peut être rechargée ou revisitée).
  // Les vrais inscrits se comptent dans Brevo. « premiere_visite » = première vue de la page dans ce navigateur.
  if (/^\/guide\/merci\/?/.test(path)) {
    var dejaVue = false;
    try { dejaVue = localStorage.getItem("c0_merci_vue") === "1"; localStorage.setItem("c0_merci_vue", "1"); } catch (e) {}
    posthog.capture("page_merci_vue", { page: path, premiere_visite: !dejaVue });
  }
  // Clics vers les boutiques (Gumroad, Amazon, Kobo, Spotify…) : un événement clair par clic.
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return; }
    var bloc = a.closest("[data-cta]");
    if (url.hostname === location.hostname) {
      if (bloc) posthog.capture("clic_cta", { cta: bloc.getAttribute("data-cta"), destination: url.pathname, page: location.pathname });
      return;
    }
    var d = url.hostname.replace(/^www\./, "");
    var boutique = /gumroad\.com$/.test(d) ? "Gumroad" : /amazon\.|amzn\./.test(d) ? "Amazon" :
      /kobo\.com$/.test(d) ? "Kobo" : /spotify\.com$/.test(d) ? "Spotify" :
      /^chest0-photo-license-verify\./.test(d) ? "Photo Cleaner" : /workers\.dev$/.test(d) ? "Cloudflare Worker" : /payhip\.com$/.test(d) ? "Payhip" :
      /etsy\.com$/.test(d) ? "Etsy" : /comeup\.com$/.test(d) ? "ComeUp" :
      /fiverr\.com$/.test(d) ? "Fiverr" : /itch\.io$/.test(d) ? "itch.io" :
      /play\.google\.com$/.test(d) ? "Google Play" : /podcasts\.apple\.com$/.test(d) ? "Apple Podcasts" :
      /deezer\.com$/.test(d) ? "Deezer" : /producthunt\.com$/.test(d) ? "Product Hunt" : "Autre";
    posthog.capture("clic_sortant", {
      boutique: boutique,
      destination: url.origin + url.pathname,
      texte: (a.textContent || "").trim().slice(0, 80),
      page: location.pathname,
      cta: bloc ? bloc.getAttribute("data-cta") : ""
    });
  }, true);
  // Newsletter (formulaire Brevo) : envoi du formulaire = tentative, pas encore une inscription confirmée.
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (!f || f.id !== "sib-form") return;
    posthog.capture("newsletter_formulaire_envoye", { page: location.pathname }); // tentative : les inscriptions confirmées se comptent dans Brevo
  }, true);
})();
