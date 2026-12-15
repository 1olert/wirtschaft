/* ==========================================================================
   Projektarbeit Altersvorsorge – Interaktion
   Keine Abhängigkeiten, kein Tracking, läuft offline.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- Helfer ---------------------------------------------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const nf0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const eur = (v, d) => (d === 1 ? nf1.format(v) : d === 2 ? nf2.format(v) : nf0.format(Math.round(v))) + "\u00a0€";
  const pct = (v, d) => (d === 2 ? nf2.format(v) : nf1.format(v)) + "\u00a0%";

  /* ---------- Navigation ------------------------------------------------ */
  const nav = $("#nav");
  const navToggle = $(".nav-toggle");
  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* Aktuellen Menüpunkt markieren */
  const path = location.pathname.split("/").pop() || "index.html";
  $$("#nav a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href === path) a.setAttribute("aria-current", "page");
  });

  /* ---------- Lesefortschritt ------------------------------------------ */
  const bar = $("#progressBar");
  if (bar) {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0) + "%";
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener("resize", update, { passive: true });
    update();
  }

  /* ---------- Einblenden ------------------------------------------------ */
  const revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Zahlen hochzählen ---------------------------------------- */
  function animateNumber(el) {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.dec || "0", 10);
    const suffix = el.dataset.suffix || "";
    const dur = 1150;
    const start = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { el.textContent = (dec ? nf1.format(target) : nf0.format(target)) + suffix; return; }
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      const v = target * e;
      el.textContent = (dec ? nf1.format(v) : nf0.format(Math.round(v))) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { animateNumber(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach((el) => cio.observe(el));
  } else {
    counters.forEach(animateNumber);
  }

  /* ---------- Accordion ------------------------------------------------- */
  $$(".acc").forEach((acc) => {
    const buttons = $$(".acc-btn", acc);
    buttons.forEach((btn) => {
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        buttons.forEach((b) => {
          b.setAttribute("aria-expanded", "false");
          const p = document.getElementById(b.getAttribute("aria-controls"));
          if (p) p.classList.remove("open");
        });
        if (!open) {
          btn.setAttribute("aria-expanded", "true");
          if (panel) panel.classList.add("open");
        }
      });
    });
  });

  /* ---------- Diagramm -------------------------------------------------- */
  function niceMax(v) {
    if (v <= 0) return 1;
    const exp = Math.floor(Math.log10(v));
    const base = Math.pow(10, exp);
    const f = v / base;
    const step = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return step * base;
  }

  function renderChart(host, cfg) {
    const W = cfg.width || 760, H = cfg.height || 320;
    const P = { t: 16, r: 14, b: 32, l: 64 };
    const labels = cfg.labels;
    const series = cfg.series;
    const maxV = Math.max.apply(null, series.map((s) => Math.max.apply(null, s.values)));
    const yMax = niceMax(maxV * 1.05);
    const n = labels.length - 1;
    const X = (i) => P.l + (i / n) * (W - P.l - P.r);
    const Y = (v) => H - P.b - (v / yMax) * (H - P.t - P.b);

    const ticks = 5;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const v = (yMax / ticks) * i;
      const yy = Y(v);
      grid += `<line class="grid-line" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/>`;
      grid += `<text class="axis-text" x="${P.l - 10}" y="${yy + 4}" text-anchor="end">${v >= 1000 ? nf0.format(v / 1000) + " Tsd." : nf0.format(v)}</text>`;
    }

    let xTicks = "";
    const stepI = Math.max(1, Math.round(labels.length / 9));
    labels.forEach((lab, i) => {
      if (i % stepI === 0 || i === labels.length - 1) {
        xTicks += `<text class="axis-text" x="${X(i)}" y="${H - P.b + 20}" text-anchor="middle">${lab}</text>`;
      }
    });

    let paths = "";
    series.forEach((s, si) => {
      const pts = s.values.map((v, i) => `${i === 0 ? "M" : "L"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
      if (s.area) {
        const area = `${pts} L${X(s.values.length - 1).toFixed(1)},${Y(0)} L${X(0).toFixed(1)},${Y(0)} Z`;
        paths += `<path d="${area}" fill="url(#grad${si})" opacity="${s.opacity || 0.5}"/>`;
      }
      paths += `<path class="series-line" d="${pts}" stroke="${s.color}" ${s.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
    });

    let defs = "<defs>";
    series.forEach((s, si) => {
      if (s.area) {
        defs += `<linearGradient id="grad${si}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${s.color}" stop-opacity=".28"/>
          <stop offset="100%" stop-color="${s.color}" stop-opacity="0"/>
        </linearGradient>`;
      }
    });
    defs += "</defs>";

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${cfg.aria || "Diagramm"}">
        ${defs}
        ${grid}
        ${xTicks}
        <line class="grid-line" x1="${P.l}" x2="${W - P.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#c9c0b2"/>
        ${paths}
        <line class="crosshair" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}"/>
        <circle class="dot" r="4" fill="#fffdf9" stroke-width="2" opacity="0" cx="0" cy="0"/>
        <rect id="hit" x="${P.l}" y="${P.t}" width="${W - P.l - P.r}" height="${H - P.t - P.b}" fill="transparent"/>
      </svg>
      <div class="chart-tip" role="status" aria-live="polite"></div>`;

    const svg = host.querySelector("svg");
    const tip = host.querySelector(".chart-tip");
    const cross = host.querySelector(".crosshair");
    const dot = host.querySelector(".dot");
    const hit = host.querySelector("#hit");

    function show(evt) {
      const rect = svg.getBoundingClientRect();
      const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
      const rel = ((clientX - rect.left) / rect.width) * W;
      let i = Math.round(((rel - P.l) / (W - P.l - P.r)) * n);
      i = Math.max(0, Math.min(n, i));
      const px = (X(i) / W) * rect.width;
      const py = (Y(series[0].values[i]) / H) * rect.height;
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.style.opacity = 1;
      dot.setAttribute("cx", X(i)); dot.setAttribute("cy", Y(series[series.length - 1].values[i]));
      dot.style.opacity = 1;
      tip.style.left = px + "px";
      tip.style.top = py + "px";
      tip.style.opacity = 1;
      tip.innerHTML =
        `<div style="opacity:.65;margin-bottom:.25rem">${labels[i]}</div>` +
        series.map((s) => `<div class="t-row"><span>${s.name}</span><b>${eur(s.values[i])}</b></div>`).join("");
    }
    function hide() {
      cross.style.opacity = 0; dot.style.opacity = 0; tip.style.opacity = 0;
    }
    hit.addEventListener("pointermove", show);
    hit.addEventListener("pointerdown", show);
    hit.addEventListener("pointerleave", hide);
    svg.addEventListener("touchmove", (e) => { show(e); }, { passive: true });
    svg.addEventListener("touchend", hide);
  }

  /* ---------- Zinseszins-Mathematik ------------------------------------ */
  const TAX_RATE = 0.7 * 0.26375;   // 30 % Teilfreistellung, 26,375 % Abgeltungsteuer inkl. Soli
  const ALLOWANCE = 1000;           // Sparerpauschbetrag (Ledige)

  function simulate(o) {
    const netAnnual = (1 + o.rate / 100) * (1 - o.ter / 100) - 1;
    const m = Math.pow(1 + netAnnual, 1 / 12) - 1;
    const months = o.years * 12;
    const growth = Math.pow(1 + m, months);
    const fvStart = o.start * Math.pow(1 + netAnnual, o.years);
    const fvRate = m > 0 ? o.rate_m * (growth - 1) / m : o.rate_m * months;
    const fv = fvStart + fvRate;
    const paid = o.start + o.rate_m * months;
    const gain = Math.max(0, fv - paid);
    const taxable = Math.max(0, gain - ALLOWANCE);
    const tax = o.tax ? taxable * TAX_RATE : 0;
    return { fv, paid, gain, tax, net: fv - tax, netAnnual, m, months };
  }

  /* Chartdaten Jahr für Jahr */
  function yearly(o) {
    const labels = [], paid = [], value = [];
    const r = simulate(o);
    for (let y = 0; y <= o.years; y++) {
      labels.push(y === 0 ? "Start" : y + ". J.");
      const months = y * 12;
      const g = Math.pow(1 + r.m, months);
      const fv = o.start * Math.pow(1 + r.netAnnual, y) + (r.m > 0 ? o.rate_m * (g - 1) / r.m : o.rate_m * months);
      value.push(fv);
      paid.push(o.start + o.rate_m * months);
    }
    return { labels, paid, value, r };
  }

  /* ---------- Rechner auf rechner.html und index.html ------------------ */
  function initCalculator(rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;

    const inputs = {
      rate_m: $("#c-monthly", root),
      start: $("#c-start", root),
      years: $("#c-years", root),
      rate: $("#c-rate", root),
      ter: $("#c-ter", root),
      tax: $("#c-tax", root)
    };

    const out = {
      fv: $("#o-fv", root),
      paid: $("#o-paid", root),
      gain: $("#o-gain", root),
      tax: $("#o-tax", root),
      net: $("#o-net", root),
      share: $("#o-share", root),
      chart: $("#c-chart", root),
      scen: document.getElementById("c-scenarios"),
      early: document.getElementById("c-early")
    };

    function readOpts() {
      return {
        rate_m: +inputs.rate_m.value,
        start: +inputs.start.value,
        years: +inputs.years.value,
        rate: +inputs.rate.value,
        ter: +inputs.ter.value,
        tax: inputs.tax.checked
      };
    }

    const fmtSigned = (v) => (v >= 0 ? "+" : "−") + eur(Math.abs(v));

    function update() {
      const o = readOpts();

      // Ausgabewerte an den Reglern
      $("#v-monthly", root).textContent = eur(o.rate_m);
      $("#v-start", root).textContent = eur(o.start);
      $("#v-years", root).textContent = o.years + " Jahre";
      $("#v-rate", root).textContent = pct(o.rate);
      $("#v-ter", root).textContent = pct(o.ter, 2);

      const r = simulate(o);
      out.fv.textContent = eur(r.fv);
      out.paid.textContent = eur(r.paid);
      out.gain.textContent = fmtSigned(r.gain);
      out.tax.textContent = "−" + eur(r.tax);
      out.net.textContent = eur(r.net);

      const netFactor = r.fv > 0 ? r.net / r.fv : 1;
      const pPaid = (r.paid / r.fv) * 100;
      const pTax = (r.tax / r.fv) * 100;
      const pGain = 100 - pPaid - pTax;
      out.share.innerHTML =
        `<span class="s-paid" style="width:${pPaid.toFixed(2)}%">${pPaid > 9 ? "Einzahlungen " + Math.round(pPaid) + " %" : ""}</span>` +
        `<span class="s-gain" style="width:${Math.max(0, pGain).toFixed(2)}%">${pGain > 13 ? "Erträge " + Math.round(pGain) + " %" : ""}</span>` +
        `<span class="s-tax" style="width:${Math.max(0, pTax).toFixed(2)}%">${pTax > 11 ? "Steuer " + Math.round(pTax) + " %" : ""}</span>`;

      const d = yearly(o);
      renderChart(out.chart, {
        labels: d.labels,
        aria: "Entwicklung von Einzahlungen und Depotwert über " + o.years + " Jahre",
        series: [
          { name: "Eingezahlt", color: "#5f7069", values: d.paid, area: true, opacity: 0.45 },
          { name: "Depotwert", color: "#b04e26", values: d.value, area: true, opacity: 0.35 }
        ]
      });

      // Szenariotabelle
      if (out.scen) {
        const rows = [10, 20, 30, 40, 45].filter((y) => y <= 50).map((y) => {
          const s = simulate(Object.assign({}, o, { years: y }));
          const q = s.paid > 0 ? s.fv / s.paid : 0;
          return `<tr><td>${y} Jahre</td><td class="r">${eur(s.paid)}</td><td class="r"><strong>${eur(s.fv)}</strong></td>
            <td class="r">${nf1.format(q)}×</td><td class="r">${eur(s.gain)}</td></tr>`;
        });
        out.scen.innerHTML =
          `<table><caption>Endwerte bei gleicher Sparrate, nur die Dauer variiert · Modellrechnung, Stand November 2026</caption>
           <thead><tr><th>Anlagedauer</th><th class="r">Eingezahlt</th><th class="r">Depotwert</th><th class="r">Faktor</th><th class="r">Ertrag</th></tr></thead>
           <tbody>${rows.join("")}</tbody></table>`;
      }

      // Früh vs. spät
      if (out.early) {
        const short = simulate(Object.assign({}, o, { rate_m: o.rate_m * 1.5, years: Math.max(1, o.years - 15) }));
        const long = r;
        const diff = long.fv - short.fv;
        out.early.innerHTML = `
          <div class="grid g2" style="gap:1rem">
            <div>
              <div class="muted" style="font-size:.76rem;letter-spacing:.1em;text-transform:uppercase">Früh beginnen</div>
              <p class="num" style="margin:.2rem 0 0"><strong>${eur(long.paid)}</strong> eingezahlt</p>
              <p style="margin:.1rem 0 0"><span style="font-family:var(--serif);font-size:1.6rem">${eur(long.fv)}</span></p>
              <p class="muted" style="font-size:.8rem;margin-top:.1rem">${o.rate_m} €/Monat · ${o.years} Jahre</p>
            </div>
            <div>
              <div class="muted" style="font-size:.76rem;letter-spacing:.1em;text-transform:uppercase">Spät beginnen</div>
              <p class="num" style="margin:.2rem 0 0"><strong>${eur(short.paid)}</strong> eingezahlt</p>
              <p style="margin:.1rem 0 0"><span style="font-family:var(--serif);font-size:1.6rem">${eur(short.fv)}</span></p>
              <p class="muted" style="font-size:.8rem;margin-top:.1rem">${Math.round(o.rate_m * 1.5)} €/Monat · ${Math.max(1, o.years - 15)} Jahre</p>
            </div>
          </div>
          <p class="note teal" style="margin:1.1rem 0 0"><span class="n-label">Gleicher Betrag, 15 Jahre später</span>
          Wer 15 Jahre später beginnt, muss 50 % mehr einzahlen und hat trotzdem <strong>${eur(diff)}</strong> weniger im Depot.
          Zeit lässt sich nicht nachkaufen.</p>`;
      }
    }

    Object.values(inputs).forEach((el) => {
      el.addEventListener("input", update);
      el.addEventListener("change", update);
    });
    update();
  }

  window.initCalculator = initCalculator;

  /* ---------- Kleines statisches Diagramm (Startseite) ---------------- */
  function initMiniChart() {
    const host = $("#mini-chart");
    if (!host) return;
    const o = { rate_m: 100, start: 0, years: 45, rate: 5, ter: 0, tax: false };
    const d = yearly(o);
    renderChart(host, {
      labels: d.labels,
      width: 500,
      height: 300,
      aria: "Modellrechnung: 100 Euro monatlich über 45 Jahre bei 5 Prozent Jahresrendite",
      series: [
        { name: "Eingezahlt", color: "#5f7069", values: d.paid, area: true, opacity: 0.5 },
        { name: "Depotwert", color: "#b04e26", values: d.value, area: true, opacity: 0.4 }
      ]
    });
  }

  /* ---------- Förderrechner (vergleich.html) -------------------------- */
  function initSubsidy() {
    const input = $("#s-year");
    if (!input) return;
    const own = () => +input.value;
    const allowance = (v) => Math.min(v, 360) * 0.5 + Math.max(0, Math.min(v, 1800) - 360) * 0.25;
    function update() {
      const v = own();
      const z = allowance(v);
      $("#v-year").textContent = eur(v);
      $("#s-out").textContent = eur(v + z);
      $("#s-zulage").textContent = eur(z);
      $("#s-quote").textContent = v > 0 ? pct((z / v) * 100) : "–";
      const p = v > 0 ? (z / (v + z)) * 100 : 0;
      $("#s-bar").style.width = p.toFixed(1) + "%";
      $("#s-bar-label").textContent = v > 0 ? "Staatsanteil " + Math.round(p) + " %" : "";
    }
    input.addEventListener("input", update);
    update();
  }

  /* ---------- Produktvergleich (vergleich.html) ----------------------- */
  function initCompare() {
    const tbody = $("#cmp-body");
    if (!tbody) return;

    const YEARS = 40;
    const OWN = 1800;

    function fvAnnuity(contrib, netRate, years) {
      if (netRate === 0) return contrib * years;
      return contrib * (Math.pow(1 + netRate, years) - 1) / netRate;
    }
    // effektive Netto-Rendite p.a. über Bisection
    function irr(finalValue, contrib, years) {
      let lo = -0.5, hi = 0.3;
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2;
        const v = fvAnnuity(contrib, mid, years);
        if (v < finalValue) lo = mid; else hi = mid;
      }
      return ((lo + hi) / 2) * 100;
    }

    const etfRate = (1.05 * 0.998) - 1;          // 5 % brutto − 0,2 % Kosten
    const avdRate = (1.05 * 0.99) - 1;           // 5 % brutto − 1,0 % Kostendeckel
    const zulage = 540;
    const avdContrib = OWN + zulage;

    const etfGross = fvAnnuity(OWN, etfRate, YEARS);
    const etfGain = etfGross - OWN * YEARS;
    const etfTax = Math.max(0, etfGain - ALLOWANCE) * TAX_RATE;
    const etfNet = etfGross - etfTax;

    const avdGross = fvAnnuity(avdContrib, avdRate, YEARS);
    const avdNet = (rateTax) => avdGross * (1 - rateTax);

    const rows = [
      ["Eigene Einzahlung", eur(OWN * YEARS), eur(OWN * YEARS)],
      ["Staatliche Zulage", eur(0), eur(zulage * YEARS)],
      ["Wert nach 40 Jahren (brutto)", eur(etfGross), eur(avdGross)],
      ["Steuerlast bei Auszahlung", eur(etfTax), "15 %: " + eur(avdGross - avdNet(0.15)) + "<br>25 %: " + eur(avdGross - avdNet(0.25)) + "<br>35 %: " + eur(avdGross - avdNet(0.35))],
      ["Netto-Auszahlung", "<strong>" + eur(etfNet) + "</strong>", "15 %: <strong>" + eur(avdNet(0.15)) + "</strong><br>25 %: <strong>" + eur(avdNet(0.25)) + "</strong><br>35 %: <strong>" + eur(avdNet(0.35)) + "</strong>"],
      ["Verfügbarkeit", "jederzeit", "frühestens mit 65"],
      ["Kosten", "ca. 0,2 % p. a.", "max. 1,0 % p. a. (Standarddepot)"]
    ];

    tbody.innerHTML = rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");

    const irrEtf = irr(etfNet, OWN, YEARS);
    const irrAvd25 = irr(avdNet(0.25), OWN, YEARS);
    const irrAvd15 = irr(avdNet(0.15), OWN, YEARS);
    const irrAvd35 = irr(avdNet(0.35), OWN, YEARS);
    const cell = $("#cmp-irr");
    if (cell) {
      cell.innerHTML = `ETF: <strong>${pct(irrEtf)}</strong><br>
        Depot (15 %): <strong>${pct(irrAvd15)}</strong><br>
        Depot (25 %): <strong>${pct(irrAvd25)}</strong><br>
        Depot (35 %): <strong>${pct(irrAvd35)}</strong>`;
    }
  }

  /* ---------- Streuungs-Punktraster ------------------------------------ */
  $$(".dotgrid").forEach((grid) => {
    const mode = grid.dataset.dots;
    let html = "";
    for (let i = 0; i < 100; i++) {
      if (mode === "one") {
        html += `<span class="${i === 47 ? "on" : ""}"></span>`;
      } else {
        html += `<span class="${i % 9 === 4 ? "soft mid" : "soft"}"></span>`;
      }
    }
    grid.innerHTML = html;
  });

  /* ---------- Start ----------------------------------------------------- */
  initMiniChart();
  initCalculator("calc");
  initSubsidy();
  initCompare();
})();
