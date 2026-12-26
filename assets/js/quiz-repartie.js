(() => {
  "use strict";
  const AMZ = "https://www.amazon.fr/dp/";
  const Q = [
    ["En réunion, un collègue vous coupe la parole pour la troisième fois.", [
      ["S", "Vous laissez tomber et finissez par ne plus rien dire."],
      ["V", "Vous haussez le ton : « Tu me laisses finir, oui ? »"],
      ["C", "Vous vous excusez et lui laissez la parole."],
      ["A", "Vous levez la main : « Je termine mon idée, ensuite je t'écoute. »"]]],
    ["Devant tout le monde, on vous lance une pique sur votre tenue.", [
      ["A", "« Merci, je l'ai choisie exprès », avec le sourire, et vous passez à autre chose."],
      ["S", "Vous ne répondez rien ; la bonne phrase vous revient le soir."],
      ["V", "Vous répliquez par une pique encore plus blessante."],
      ["C", "Vous riez avec les autres, même si cela vous a blessé."]]],
    ["Un proche vous demande, encore une fois, un service qui vous dérange.", [
      ["C", "Vous dites oui, puis vous le regrettez."],
      ["A", "« Cette fois, je ne peux pas. Je te propose plutôt autre chose. »"],
      ["S", "Vous ne répondez pas au message en espérant qu'il oublie."],
      ["V", "« Tu me prends vraiment pour ton larbin ! »"]]],
    ["Votre responsable critique votre travail de façon vague : « Ce n'est pas terrible. »", [
      ["V", "Vous vous défendez vivement, point par point."],
      ["C", "Vous vous excusez longuement et promettez de tout refaire."],
      ["A", "« Qu'est-ce qui ne va pas précisément, pour que je l'améliore ? »"],
      ["S", "Vous hochez la tête sans rien dire, puis vous ruminez."]]],
    ["Quelqu'un vous pose une question piège devant un groupe.", [
      ["S", "Vous bafouillez et changez de sujet."],
      ["A", "« Bonne question. Que voulez-vous dire exactement ? »"],
      ["V", "« Vous cherchez à me piéger, c'est ça ? »"],
      ["C", "Vous répondez trop vite, en donnant beaucoup trop de détails."]]],
    ["Un vendeur insiste lourdement pour que vous achetiez.", [
      ["C", "Vous finissez par acheter pour ne pas le décevoir."],
      ["V", "Vous partez en lui disant ce que vous pensez de ses méthodes."],
      ["A", "« Non merci, ma décision est prise », et vous le répétez calmement."],
      ["S", "Vous prétextez un appel et vous filez."]]],
    ["Après une dispute, l'autre vous lance : « Avec toi, on ne peut jamais rien dire. »", [
      ["A", "« Je veux bien t'écouter. Qu'est-ce que tu aurais voulu me dire ? »"],
      ["V", "« C'est toi qui dis ça ? Sérieusement ? »"],
      ["C", "« Tu as raison, je suis désolé, c'est ma faute. »"],
      ["S", "Vous quittez la pièce sans répondre."]]],
    ["Quand vous repensez à une conversation tendue, le plus souvent…", [
      ["S", "Vous trouvez enfin la bonne réplique… trop tard."],
      ["V", "Vous regrettez d'être allé trop loin."],
      ["C", "Vous vous reprochez de ne pas vous être affirmé."],
      ["A", "Vous êtes plutôt satisfait de vos mots, même si tout n'était pas parfait."]]],
    ["Un ami fait une blague humiliante sur vous pendant une soirée.", [
      ["V", "Vous répondez par une blague encore plus dure."],
      ["S", "Vous riez jaune et n'en reparlez jamais."],
      ["A", "Plus tard, en tête-à-tête : « Ta blague m'a blessé, je préfère que tu évites. »"],
      ["C", "Vous vous demandez si vous n'êtes pas trop susceptible."]]],
    ["On vous demande votre avis franc sur un projet que vous trouvez faible.", [
      ["C", "Vous dites que c'est très bien, pour ne froisser personne."],
      ["A", "Vous citez un point fort, puis une piste précise d'amélioration."],
      ["V", "« Franchement ? C'est raté. »"],
      ["S", "« Je ne sais pas trop… », et vous évitez de répondre."]]]
  ];
  const P = {
    S: { slug: "silencieux", name: "Le Silencieux", emoji: "🤐",
      text: "Vous préférez éviter le conflit. Sur le moment, les mots ne viennent pas, et la bonne réplique arrive souvent… dans l'escalier. Votre force : vous écoutez et vous gardez votre calme. Votre piège : ruminer et laisser les autres décider à votre place.",
      tips: ["Gagnez du temps avec une phrase prête : demander une précision vous laisse quelques secondes pour réfléchir.", "Préparez trois phrases courtes pour les situations qui reviennent (pique, critique, interruption).", "Entraînez-vous à voix haute : la phrase vient plus facilement quand elle a déjà été dite une fois."],
      phrase: "« Je veux être sûr d'avoir compris : que voulez-vous dire exactement ? »",
      book: ["L'Art de la Répartie", AMZ + "B0HQ1F7Q17", "Tome 1 de la série Intelligence relationnelle : la méthode PAUSE et des dizaines de situations concrètes pour trouver la bonne phrase au bon moment."],
      read: ["Comment avoir de la répartie : la méthode PAUSE", "../../blog/comment-avoir-de-la-repartie-methode-pause.html"],
      extra: ["Les mots justes · 60 cartes pour savoir quoi répondre", "https://fitfrenzy00.gumroad.com/l/mots-justes"] },
    V: { slug: "volcan", name: "Le Volcan", emoji: "🌋",
      text: "Vous réagissez vite et fort. Vous ne vous laissez pas marcher sur les pieds, mais il vous arrive de dépasser votre pensée et de le regretter ensuite. Votre force : la franchise et l'énergie. Votre piège : une réponse qui vous fait perdre la bataille que vous aviez raison de mener.",
      tips: ["Respirez une fois avant de répondre : ce simple délai change le ton de toute la phrase.", "Décrivez les faits plutôt que la personne : « tu m'as coupé trois fois » plutôt que « tu es insupportable ».", "Choisissez votre objectif avant de parler : comprendre, poser une limite ou clore l'échange."],
      phrase: "« Je reviens vers toi dans cinq minutes, je veux te répondre calmement. »",
      book: ["L'Art de la Répartie", AMZ + "B0HQ1F7Q17", "Tome 1 de la série Intelligence relationnelle : la méthode PAUSE pour garder votre force de réponse sans exploser."],
      read: ["On vous coupe la parole : 5 façons de reprendre la main", "../../blog/couper-la-parole-reunion-reagir.html"] },
    C: { slug: "conciliant", name: "Le Conciliant", emoji: "🤝",
      text: "Vous tenez à la paix et aux relations. Vous dites souvent oui, vous vous justifiez beaucoup et vous culpabilisez quand vous refusez. Votre force : l'empathie. Votre piège : vous oublier, accumuler de la fatigue et un ressentiment silencieux.",
      tips: ["Dites non en une phrase courte, sans vous justifier longuement.", "Si l'on insiste, répétez calmement la même phrase : pas besoin de nouveaux arguments.", "Proposez une alternative quand vous le souhaitez, jamais par obligation."],
      phrase: "« Non, ce ne sera pas possible pour moi. »",
      book: ["Les Limites du respect", AMZ + "B0HQNVJ4J2", "Tome 2 de la série Intelligence relationnelle : poser vos limites avec calme, sans culpabilité et sans agressivité."],
      read: ["Dire non sans culpabiliser", "../../pages/dire-non-sans-culpabiliser.html"],
      extra: ["Les mots justes · 60 cartes pour dire non", "https://fitfrenzy00.gumroad.com/l/mots-justes"] },
    A: { slug: "assertif", name: "L'Assertif", emoji: "🎯",
      text: "Vous répondez avec calme et justesse : vous dites ce que vous pensez sans écraser l'autre. Votre force : l'équilibre. Votre piège : les situations plus subtiles, où quelqu'un manipule la conversation sans que cela se voie tout de suite.",
      tips: ["Repérez les échanges qui se répètent toujours de la même façon : c'est souvent le signe d'un « jeu » relationnel.", "Nommez calmement ce que vous observez, sans accuser.", "Aidez les autres : votre calme peut désamorcer une réunion tendue."],
      phrase: "« Je remarque que cette discussion revient souvent au même point. Qu'est-ce qu'on fait pour en sortir ? »",
      book: ["Décrypter les jeux psychologiques", AMZ + "B0HR1GZYQR", "Tome 3 de la série Intelligence relationnelle : repérer les manipulations et les scénarios qui se répètent, et en sortir."],
      read: ["On vous coupe la parole : 5 façons de reprendre la main", "../../blog/couper-la-parole-reunion-reagir.html"] }
  };
  const ORDER = ["S", "V", "C", "A"];
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const box = document.getElementById("questions");
  Q.forEach((q, i) => {
    const f = document.createElement("fieldset");
    f.innerHTML = `<legend><span>Situation ${i + 1}/${Q.length}</span>${esc(q[0])}</legend>`;
    q[1].forEach(o => f.insertAdjacentHTML("beforeend", `<label class="answer"><input type="radio" name="q${i}" value="${o[0]}" required> <span>${esc(o[1])}</span></label>`));
    box.appendChild(f);
  });
  const URL0 = "https://chest0.fr/outils/quiz-repartie/";
  function show(key, counts) {
    const p = P[key];
    const res = document.getElementById("results");
    let bars = "";
    if (counts) {
      bars = '<div class="rp-bars">' + ORDER.map(k => {
        const pct = Math.round(100 * counts[k] / Q.length);
        return `<div class="rp-bar"><span>${P[k].emoji} ${P[k].name}</span><div class="rp-track"><div class="rp-fill" style="width:${pct}%"></div></div><b>${pct} %</b></div>`;
      }).join("") + "</div>";
    }
    const extra = p.extra ? `<p>Pour vous entraîner au quotidien : <a href="${p.extra[1]}" target="_blank" rel="noopener">${esc(p.extra[0])}</a>.</p>` : "";
    document.getElementById("profile").innerHTML =
      `<p class="tool-kicker">Votre profil de répartie</p><h2 class="rp-name">${p.emoji} ${p.name}</h2><p>${esc(p.text)}</p>${bars}` +
      `<div class="priority-box"><h3>3 pistes pour progresser</h3><ul>${p.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` +
      `<h3>Une phrase à essayer cette semaine</h3><p class="rp-phrase">${esc(p.phrase)}</p></div>` +
      `<div class="rp-book"><p class="tool-kicker">Pour aller plus loin</p><h3>${esc(p.book[0])}</h3><p>${esc(p.book[2])}</p><a class="tool-button" href="${p.book[1]}" target="_blank" rel="sponsored noopener">Voir le livre sur Amazon</a></div>` +
      `<p>À lire aussi : <a href="${p.read[1]}">${esc(p.read[0])}</a>.</p>${extra}`;
    res.hidden = false;
    res.dataset.profile = p.slug;
    const hp = document.querySelector('#rp-mail-form input[name="PROFIL_REPARTIE"]'); if (hp) hp.value = p.slug;
    res.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.getElementById("quiz-form").addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const c = { S: 0, V: 0, C: 0, A: 0 };
    Q.forEach((q, i) => { c[d.get("q" + i)]++; });
    const best = ORDER.reduce((a, b) => (c[b] > c[a] ? b : a), ORDER[0]);
    show(best, c);
  });
  document.getElementById("quiz-form").addEventListener("reset", () => { document.getElementById("results").hidden = true; });
  const pre = new URLSearchParams(location.search).get("profil");
  const k = ORDER.find(x => P[x].slug === pre);
  if (k) show(k, null);
  const status = document.getElementById("share-status");
  const link = () => URL0 + "?profil=" + (document.getElementById("results").dataset.profile || "");
  document.getElementById("share-tool").addEventListener("click", async () => {
    const p = document.getElementById("results").dataset.profile;
    const name = (ORDER.map(x => P[x]).find(x => x.slug === p) || {}).name || "";
    const text = `Mon profil de répartie : ${name}. Et toi ?`;
    try {
      if (navigator.share) await navigator.share({ title: "Quel est votre profil de répartie ?", text, url: link() });
      else { await navigator.clipboard.writeText(text + " " + link()); status.textContent = "Lien copié."; }
    } catch (err) { if (err.name !== "AbortError") status.textContent = "Le partage n'a pas pu être lancé."; }
  });
  document.getElementById("copy-tool").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); status.textContent = "Lien copié."; }
    catch { status.textContent = "Copiez ce lien : " + link(); }
  });
  const RP_FORM = "https://6e7448cc.sibforms.com/serve/MUIFAHnFx44n6JTw3Wnzn_EOCoDf4YKhT1hAncfL9WDWsrXgR6JKQVyKIOjvnfIu7p9AkxGNdP_nkSCopPNXwzpkY2-Bxji2GDWnRPnc9_q4KXUNWfZcF8E5daY14QLCLkPQc_GD_p6yGFhzbO_-1OouXg03fiifmhAfuL3MJemQ2R6LLI-xJHvrKEFeI_tWcQRlxwJ_dN13jvNVSA==";
  const mailForm = document.getElementById("rp-mail-form");
  // Case anti-robot Google reCAPTCHA (même clé que les autres formulaires du site).
  let rpCaptcha = null;
  (function renderCaptcha(tries) {
    const box = document.getElementById("rp-captcha");
    if (!box || rpCaptcha !== null) return;
    if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
      try { rpCaptcha = window.grecaptcha.render(box, { sitekey: "6LcrmVEuAAAAANNoI8fgPmYdXA-VtJk3W5UIfUNS" }); } catch (_) {}
    } else if (tries < 60) setTimeout(() => renderCaptcha(tries + 1), 500);
  })(0);
  const captchaReset = () => { try { if (rpCaptcha !== null) window.grecaptcha.reset(rpCaptcha); } catch (_) {} };
  if (mailForm) mailForm.addEventListener("submit", async e => {
    e.preventDefault();
    const st = document.getElementById("rp-mail-status");
    const email = document.getElementById("rp-mail-email").value.trim();
    const profil = document.getElementById("results").dataset.profile || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { st.textContent = "Cette adresse e-mail n'est pas valide. Vérifiez-la et réessayez."; return; }
    if (!profil) { st.textContent = "Répondez d'abord au quiz pour obtenir votre profil."; return; }
    let jeton = "";
    try { if (rpCaptcha !== null) jeton = window.grecaptcha.getResponse(rpCaptcha); } catch (_) {}
    if (!jeton) { st.textContent = "Cochez d'abord la case « Je ne suis pas un robot »."; return; }
    const btn = mailForm.querySelector("button"); btn.disabled = true; st.textContent = "Envoi en cours…";
    const fd = new FormData(mailForm); fd.set("PROFIL_REPARTIE", profil); fd.set("locale", "fr"); fd.set("g-recaptcha-response", jeton);
    try {
      const r = await fetch(RP_FORM + "?isAjax=1", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (j && j.success) {
        st.textContent = "C'est envoyé ! Votre résultat arrive dans votre boîte mail (pensez à regarder dans les promotions ou les indésirables).";
        mailForm.querySelector("#rp-mail-email").disabled = true;
        try { window.posthog && window.posthog.capture("quiz_resultat_email"); } catch (_) {}
      } else { st.textContent = "L'envoi n'a pas fonctionné. Cochez à nouveau la case anti-robot, puis réessayez."; btn.disabled = false; captchaReset(); }
    } catch (err) { st.textContent = "L'envoi n'a pas fonctionné. Vérifiez votre connexion, cochez à nouveau la case anti-robot et réessayez."; btn.disabled = false; captchaReset(); }
  });
})();
