(() => {
  "use strict";
  const form = document.getElementById("calc-form");
  const out = document.getElementById("calc-results");
  const list = document.getElementById("calc-list");
  const title = document.getElementById("calc-title");
  const hint = document.getElementById("calc-hint");
  const timeLabel = document.getElementById("time-label");
  const timeInput = document.getElementById("calc-time");

  const pad = n => String(n).padStart(2, "0");
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const norm = m => ((m % 1440) + 1440) % 1440;
  const show = m => { m = norm(m); return `${Math.floor(m / 60)} h ${pad(m % 60)}`; };
  const dur = m => `${Math.floor(m / 60)} h${m % 60 ? " " + pad(m % 60) : ""}`;

  function mode() { return form.elements.namedItem("mode").value; }

  function syncLabel() {
    if (mode() === "lever") {
      timeLabel.firstChild.textContent = "Je dois me lever à ";
      if (!timeInput.dataset.touched) timeInput.value = "07:00";
    } else {
      timeLabel.firstChild.textContent = "Je me couche à ";
      if (!timeInput.dataset.touched) {
        const d = new Date();
        timeInput.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
    }
  }

  function calc(e) {
    if (e) e.preventDefault();
    if (!timeInput.value) { timeInput.focus(); return; }
    const t = toMin(timeInput.value);
    const lat = Number(form.elements.namedItem("latence").value);
    const cyc = Number(form.elements.namedItem("cycle").value);
    const plan = [
      { n: 6, tag: "Nuit longue" },
      { n: 5, tag: "Repère pour la plupart des adultes" },
      { n: 4, tag: "Nuit courte, à éviter de répéter" }
    ];
    let html = "";
    if (mode() === "lever") {
      title.textContent = `Pour un lever à ${show(t)}, couchez-vous vers :`;
      plan.forEach(p => {
        const bed = t - p.n * cyc - lat;
        html += `<li class="calc-item${p.n === 5 ? " calc-best" : ""}"><span class="calc-time">${show(bed)}</span><span class="calc-detail">${p.n} cycles · environ ${dur(p.n * cyc)} de sommeil<br><em>${p.tag}</em></span></li>`;
      });
    } else {
      title.textContent = `Si vous vous couchez à ${show(t)}, visez un réveil vers :`;
      plan.slice().reverse().forEach(p => {
        const wake = t + lat + p.n * cyc;
        html += `<li class="calc-item${p.n === 5 ? " calc-best" : ""}"><span class="calc-time">${show(wake)}</span><span class="calc-detail">${p.n} cycles · environ ${dur(p.n * cyc)} de sommeil<br><em>${p.tag}</em></span></li>`;
      });
    }
    list.innerHTML = html;
    hint.textContent = `Calcul : ${cyc} minutes par cycle et ${lat} minutes pour vous endormir. Ce sont des moyennes : vos propres cycles peuvent être plus courts ou plus longs.`;
    out.hidden = false;
    if (window.posthog && typeof window.posthog.capture === "function") {
      try { window.posthog.capture("calculateur_sommeil", { mode: mode(), cycle: cyc, latence: lat }); } catch (err) { /* mesure facultative */ }
    }
    if (e) out.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  form.addEventListener("change", ev => {
    if (ev.target.name === "mode") { delete timeInput.dataset.touched; syncLabel(); }
    if (!out.hidden) calc();
  });
  timeInput.addEventListener("input", () => { timeInput.dataset.touched = "1"; });
  form.addEventListener("submit", calc);
  syncLabel();
})();
