/**
 * dashboard.js | Cybersecurity Lab.
 * Simulation locale : toutes les données sont fictives. Les adresses IP viennent des
 * plages réservées à la documentation (RFC 5737) et les hôtes portent le préfixe DEMO.
 */
(() => {
  "use strict";
  const { $, $$, loop, fit, reduced, toast, openSheet } = window.HBH;
  const COL = { info: "#2F7BFF", susp: "#00A6CC", crit: "#F0506A", ink: "#F5F7FA", mute: "#929BAD", line: "rgba(146,170,220,.14)", bg: "#0D1424" };
  const NAME = { info: "Informatif", susp: "Suspect", crit: "Critique", soc: "Analyste" };
  const KEYS = ["info", "susp", "crit"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const box = $("#console");

  const HOSTS = 72, BINS = 36, BAD = 41;
  const host = (n) => `DEMO-WS-${String(n + 1).padStart(3, "0")}`;
  const ip = () => pick(["192.0.2.", "198.51.100.", "203.0.113."]) + int(2, 250);

  const state = {
    bins: [], total: { info: 0, susp: 0, crit: 0 }, paused: false, stage: 0, attack: 0, since: 0,
    tactics: { "Initial Access": 0, Execution: 0, "Credential Access": 0, Discovery: 0, "Lateral Movement": 0, "Command and Control": 0 },
    nodes: {}
  };

  /* ------------------------------------------------- Catalogue d'événements fictifs */
  const FEED = {
    info: [
      () => ["Connexion réussie, facteur supplémentaire validé", host(int(0, HOSTS - 1))],
      () => ["Mise à jour des signatures terminée", host(int(0, HOSTS - 1))],
      () => [`Flux autorisé vers ${ip()}:443`, "DEMO-FW-01"],
      () => ["Message analysé, aucune menace", "DEMO-MAIL"],
      () => ["Synchronisation des journaux", "DEMO-SIEM"]
    ],
    susp: [
      () => ["Échecs de connexion répétés (T1110)", "DEMO-IDP", "Credential Access"],
      () => ["Lien suspect mis en quarantaine (T1566.002)", "DEMO-MAIL", "Initial Access"],
      () => ["Énumération de comptes du domaine (T1087)", host(int(0, HOSTS - 1)), "Discovery"],
      () => ["PowerShell avec commande encodée (T1059.001)", host(int(0, HOSTS - 1)), "Execution"],
      () => [`Balayage de ports depuis ${ip()} (T1046)`, "DEMO-FW-01", "Discovery"],
      () => [`Requêtes périodiques vers ${ip()} (T1071)`, "DEMO-FW-01", "Command and Control"]
    ]
  };

  /* Contacts du radar, alimentés par le flux */
  const blips = [];
  const contact = (sev, src) => {
    blips.push({ a: Math.random() * 6.2832, r: 0.2 + Math.random() * 0.72, sev, src, born: performance.now(), seen: false });
    if (blips.length > 16) blips.shift();
  };

  /* ------------------------------------------------- Flux */
  const stream = $("#stream");
  const log = (sev, msg, src, tactic) => {
    const li = document.createElement("li");
    li.className = `${sev} new`;
    const cell = (tag, txt) => { const n = document.createElement(tag); n.textContent = txt; li.append(n); };
    cell("time", new Date().toLocaleTimeString("fr-FR"));
    cell("strong", NAME[sev]);
    cell("p", msg);
    cell("em", src);
    stream.prepend(li);
    while (stream.children.length > 70) stream.lastChild.remove();
    if (tactic) state.tactics[tactic]++;
    if (sev === "susp" || sev === "crit") contact(sev, src);
  };
  $$("[data-sev]").forEach((b) => b.addEventListener("click", () => {
    $$("[data-sev]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    stream.dataset.show = b.dataset.sev;
  }));

  /* ------------------------------------------------- Tactiques et indicateurs */
  const list = $("#tactics"), rows = {};
  Object.keys(state.tactics).forEach((k) => {
    const li = document.createElement("li"), s = document.createElement("span"), b = document.createElement("b"), i = document.createElement("i");
    s.textContent = k;
    s.lang = "en";
    li.append(s, b, i);
    list.append(li);
    rows[k] = { b, i };
  });
  const paint = () => {
    const max = Math.max(8, ...Object.values(state.tactics));
    for (const [k, v] of Object.entries(state.tactics)) {
      rows[k].b.textContent = v;
      rows[k].i.style.setProperty("--w", `${(v / max) * 100}%`);
    }
    const t = state.total;
    KPI[0].to = t.info + t.susp + t.crit;
    KPI[1].to = t.susp;
    KPI[2].to = t.crit;
    if (reduced) rollKpi(1);
  };
  /* Compteurs : la valeur affichée rejoint la valeur réelle en douceur */
  const KPI = ["#k-total", "#k-susp", "#k-crit"].map((s) => ({ el: $(s), now: 0, to: 0, shown: -1 }));
  const rollKpi = (k) => KPI.forEach((c) => {
    c.now = Math.abs(c.to - c.now) < 0.6 ? c.to : c.now + (c.to - c.now) * k;
    const v = Math.round(c.now);
    if (v !== c.shown) { c.el.textContent = v.toLocaleString("fr-FR"); c.shown = v; }
  });

  /* ------------------------------------------------- Indicateurs simulés (domaines .example, RFC 2606) */
  const iocs = $("#iocs");
  const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[int(0, 15)]).join("");
  const addIoc = () => {
    const [type, value] = pick([() => ["IP", ip()], () => ["Domaine", `${pick(["login", "update", "cdn", "secure"])}-${hex(4)}.example`], () => ["SHA-256", `${hex(8)}…${hex(6)}`], () => ["URL", `hxxps://${hex(5)}.example/${pick(["a", "doc", "verify"])}`]])();
    const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("code"), c = document.createElement("em");
    a.textContent = type;
    b.textContent = value;
    c.textContent = pick(["Bloqué", "Surveillé", "Surveillé", "À qualifier"]);
    li.className = "new";
    li.append(a, b, c);
    iocs.prepend(li);
    while (iocs.children.length > 7) iocs.lastChild.remove();
  };
  const tabs = $$("[role=tab]", box);
  const select = (tab, focus) => {
    tabs.forEach((x) => {
      const on = x === tab, view = document.getElementById(x.getAttribute("aria-controls"));
      x.setAttribute("aria-selected", on);
      x.tabIndex = on ? 0 : -1;
      view.hidden = !on;
      if (on && !reduced && view.animate) view.animate([{ opacity: 0, transform: `translateX(${tabs.indexOf(x) ? 26 : -26}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    });
    if (focus) tab.focus();
  };
  tabs.forEach((x, i) => {
    x.addEventListener("click", () => select(x));
    x.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); } });
  });

  /* ------------------------------------------------- Radar */
  const rad = $("#c-radar"), radNote = $("#radar-note");
  const drawRadar = (t) => {
    const { ctx, w, h } = fit(rad);
    if (!w) return;
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 12, sw = reduced ? 5.2 : (t * 1.15) % 6.2832, now = performance.now();
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    bg.addColorStop(0, "rgba(23,107,255,.26)");
    bg.addColorStop(1, "rgba(23,107,255,.05)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 6.2832);
    ctx.fill();
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(sw, cx, cy);
      g.addColorStop(0, "rgba(0,212,255,0)");
      g.addColorStop(0.78, "rgba(0,212,255,0)");
      g.addColorStop(1, "rgba(0,212,255,.5)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.2832);
      ctx.fill();
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(110,170,255,.3)";
    [1 / 3, 2 / 3, 1].forEach((k) => { ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, 6.2832); ctx.stroke(); });
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.stroke();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 6.2832, l = i % 6 ? 4 : 9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.lineTo(cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l));
      ctx.stroke();
    }
    ctx.strokeStyle = "#7DEBFF";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sw) * R, cy + Math.sin(sw) * R);
    ctx.stroke();
    for (let i = blips.length - 1; i >= 0; i--) {
      const b = blips[i], age = (now - b.born) / 1000;
      if (age > 26) { blips.splice(i, 1); continue; }
      const since = ((sw - b.a + 6.2832) % 6.2832) / 1.15;
      if (!b.seen && since < 0.2) b.seen = true;
      if (!b.seen && !reduced) continue;
      const lit = reduced ? 1 : Math.max(0.22, 1 - since / 4.2) * Math.min(1, (26 - age) / 4);
      const x = cx + Math.cos(b.a) * b.r * R, y = cy + Math.sin(b.a) * b.r * R, crit = b.sev === "crit";
      ctx.globalAlpha = lit;
      ctx.fillStyle = crit ? COL.crit : "#4FDCF7";
      ctx.beginPath();
      if (crit) { ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); } else ctx.arc(x, y, 3.5, 0, 6.2832);
      ctx.fill();
      if (since < 1 && !reduced) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.globalAlpha = (1 - since) * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, 6 + since * 16, 0, 6.2832);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const n = blips.filter((b) => b.seen || reduced).length, text = `${n} contact${n > 1 ? "s" : ""}`;
    if (radNote.textContent !== text && !radNote.dataset.lock) radNote.textContent = text;
  };
  rad.addEventListener("pointermove", (e) => {
    const w = rad.clientWidth, h = rad.clientHeight, R = Math.min(w, h) / 2 - 12;
    const b = blips.find((q) => (q.seen || reduced) && Math.hypot(w / 2 + Math.cos(q.a) * q.r * R - e.offsetX, h / 2 + Math.sin(q.a) * q.r * R - e.offsetY) < 14);
    if (b) { radNote.dataset.lock = "1"; radNote.textContent = `${NAME[b.sev]}, ${b.src}`; } else delete radNote.dataset.lock;
  });
  rad.addEventListener("pointerleave", () => { delete radNote.dataset.lock; });

  /* ------------------------------------------------- Endpoints */
  const grid = $("#endpoints"), cells = Array.from({ length: HOSTS }, () => grid.appendChild(document.createElement("i")));
  const epNote = $("#ep-note"), epText = epNote.textContent;
  const stateOf = (c) => c.classList.contains("bad") ? "compromis" : c.classList.contains("iso") ? "isolé" : c.className ? "actif" : "calme";
  grid.addEventListener("pointerover", (e) => { const i = cells.indexOf(e.target); epNote.textContent = i < 0 ? epText : `${host(i)}, ${stateOf(cells[i])}`; });
  grid.addEventListener("pointerleave", () => { epNote.textContent = epText; });
  const flicker = () => {
    for (let k = 0; k < 9; k++) {
      const c = pick(cells);
      if (!c.classList.contains("bad") && !c.classList.contains("iso")) c.className = pick(["", "", "a1", "a1", "a2"]);
    }
  };

  /* ------------------------------------------------- Graphique des événements */
  const cv = $("#c-events"), tip = $("#tip-events");
  let hover = -1, shift = 0;
  const geo = (w) => { const L = 34, bw = (w - L) / BINS; return { L, bw }; };
  const drawEvents = (dt = 0) => {
    const { ctx, w, h } = fit(cv);
    if (!w) return;
    const { L, bw } = geo(w), top = 8, H = h - top - 22;
    const sum = (b) => b.info + b.susp + b.crit;
    const peak = Math.max(40, ...state.bins.map(sum)), max = Math.ceil(peak / 20) * 20;
    shift = Math.max(0, shift - dt * 3.2);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '12px "Manrope", sans-serif';
    ctx.textBaseline = "middle";
    for (let g = 0; g <= 2; g++) {
      const y = top + H - (H * g) / 2;
      ctx.fillStyle = COL.line;
      ctx.fillRect(L, Math.round(y), w - L, 1);
      ctx.fillStyle = COL.mute;
      ctx.textAlign = "right";
      ctx.fillText((max * g) / 2, L - 8, y);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, 0, w - L, h - 21);
    ctx.clip();
    state.bins.forEach((b, i) => {
      const x = L + (i + shift) * bw + 1.5, W = Math.max(2, Math.min(bw - 3, 20));
      let y = top + H;
      ctx.globalAlpha = hover < 0 || hover === i ? 1 : 0.45;
      KEYS.forEach((k) => {
        if (!b[k]) return;
        const v = Math.max((b[k] / max) * H, 2);
        ctx.fillStyle = COL[k];
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y - v, W, v, k === "crit" ? [3, 3, 0, 0] : 1); else ctx.rect(x, y - v, W, v);
        ctx.fill();
        y -= v + 2;
      });
    });
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL.mute;
    ctx.textAlign = "left";
    ctx.fillText("il y a 1 min", L, h - 7);
    ctx.textAlign = "right";
    ctx.fillText("maintenant", w, h - 7);
  };
  const showTip = () => {
    const b = state.bins[hover];
    if (!b) { tip.hidden = true; return; }
    tip.replaceChildren(...KEYS.map((k) => { const d = document.createElement("div"), n = document.createElement("b"); n.textContent = b[k]; d.append(`${NAME[k]} : `, n); return d; }));
    tip.hidden = false;
    const { L, bw } = geo(cv.clientWidth), x = L + (hover + 1) * bw + 8;
    tip.style.transform = `translate(${Math.max(0, x + tip.offsetWidth > cv.clientWidth ? x - bw - tip.offsetWidth - 16 : x)}px, 8px)`;
  };
  const setHover = (i) => { hover = i; showTip(); if (reduced || state.paused) drawEvents(); };
  cv.addEventListener("pointermove", (e) => { const { L, bw } = geo(cv.clientWidth), i = Math.floor((e.offsetX - L) / bw); setHover(i >= 0 && i < BINS ? i : -1); });
  cv.addEventListener("pointerleave", () => setHover(-1));
  cv.addEventListener("blur", () => setHover(-1));
  cv.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(BINS - 1, hover < 0 ? BINS - 1 : hover + d)));
  });

  /* ------------------------------------------------- Carte réseau */
  const net = $("#c-network"), note = $("#net-note"), noteText = window.HBH.fine ? note.textContent : "Touchez un nœud";
  note.textContent = noteText;
  const NODES = {
    web: ["Internet", 0.09, 0.5], fw: ["Pare-feu", 0.29, 0.5], mail: ["Messagerie", 0.5, 0.15], idp: ["Identités", 0.5, 0.85],
    siem: ["SIEM", 0.53, 0.5], cloud: ["Cloud", 0.76, 0.14], srv: ["Serveurs", 0.88, 0.5], ws: ["Postes", 0.76, 0.86]
  };
  const EDGES = [["web", "fw"], ["fw", "mail"], ["fw", "siem"], ["fw", "idp"], ["mail", "cloud"], ["mail", "ws", 1], ["idp", "ws"], ["siem", "srv"], ["siem", "cloud"], ["siem", "ws"], ["cloud", "srv"], ["srv", "ws"]];
  let packets = [], over = null;
  const drawNet = (t, dt = 0) => {
    const { ctx, w, h } = fit(net);
    if (!w) return;
    const at = (k) => [NODES[k][1] * w, 14 + NODES[k][2] * (h - 40)];
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    const hot = (a, b) => state.nodes[a] === "bad" && state.nodes[b] === "bad";
    EDGES.forEach(([a, b]) => {
      const [x, y] = at(a), [u, v] = at(b), cut = [a, b].includes("ws") && state.stage >= 3 && state.stage < 5;
      ctx.strokeStyle = hot(a, b) ? COL.crit : over && (a === over || b === over) ? "rgba(0,212,255,.9)" : "rgba(146,170,220,.24)";
      ctx.setLineDash(cut ? [3, 7] : []);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // Balayage émis par le SIEM : il interroge la topologie en continu.
    if (ctx.createConicGradient && !reduced) {
      const [sx, sy] = at("siem"), a = (t * 0.8) % 6.2832, R = Math.min(w, h) * 0.62, g = ctx.createConicGradient(a, sx, sy);
      g.addColorStop(0, "rgba(0,212,255,0)");
      g.addColorStop(0.82, "rgba(0,212,255,0)");
      g.addColorStop(1, "rgba(0,212,255,.2)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, R, 0, 6.2832);
      ctx.fill();
    }
    if (!state.paused && !reduced && packets.length < 26 && Math.random() < 0.3) {
      const e = pick(EDGES), back = Math.random() < 0.4;
      packets.push({ a: e[back ? 1 : 0], b: e[back ? 0 : 1], p: 0, v: 0.35 + Math.random() * 0.5 });
    }
    packets = packets.filter((p) => (p.p += p.v * dt) < 1);
    for (const p of packets) {
      const [x, y] = at(p.a), [u, v] = at(p.b);
      ctx.fillStyle = hot(p.a, p.b) ? "#FF9AAA" : "#7DDFFF";
      ctx.beginPath();
      ctx.arc(x + (u - x) * p.p, y + (v - y) * p.p, 2.2, 0, 6.284);
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = '600 12.5px "Manrope", sans-serif';
    for (const [k, [label]] of Object.entries(NODES)) {
      const [x, y] = at(k), bad = state.nodes[k] === "bad", iso = state.nodes[k] === "iso", r = k === "siem" ? 13 : 10;
      if (bad && !reduced) {
        const q = (t * 0.9) % 1;
        ctx.strokeStyle = `rgba(240,80,106,${1 - q})`;
        ctx.beginPath();
        ctx.arc(x, y, r + q * 20, 0, 6.284);
        ctx.stroke();
      }
      ctx.fillStyle = bad ? COL.crit : k === "siem" ? "#176BFF" : "#16233F";
      ctx.strokeStyle = bad ? "#FF9AAA" : iso ? COL.ink : over === k ? "#00D4FF" : "rgba(146,170,220,.6)";
      ctx.lineWidth = iso ? 2 : 1.25;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.284);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COL.ink;
      ctx.fillText(label, Math.max(28, Math.min(w - 28, x)), y + r + 5);
    }
  };
  net.addEventListener("pointermove", (e) => {
    const w = net.clientWidth, h = net.clientHeight;
    over = Object.keys(NODES).find((k) => Math.hypot(NODES[k][1] * w - e.offsetX, 14 + NODES[k][2] * (h - 40) - e.offsetY) < 26) || null;
    const st = { bad: "activité malveillante simulée", iso: "segment isolé" }[state.nodes[over]] || "activité normale";
    note.textContent = over ? `${NODES[over][0]}, ${st}` : noteText;
    if (reduced || state.paused) drawNet(0);
  });
  net.addEventListener("pointerleave", () => { over = null; note.textContent = noteText; if (reduced || state.paused) drawNet(0); });

  /* ------------------------------------------------- Horloge de simulation */
  const bin = () => {
    const base = 17 + Math.sin(state.bins.length * 0.5 + Date.now() / 9000) * 7;
    const hot = state.stage === 1 || state.stage === 2;
    return { info: Math.round(base + Math.random() * 9), susp: int(1, 4) + (hot ? int(8, 16) : 0), crit: hot ? int(4, 11) : 0 };
  };
  const tick = () => {
    const b = bin();
    state.bins.push(b);
    if (state.bins.length > BINS) { state.bins.shift(); if (!reduced) shift = 1; }
    KEYS.forEach((k) => { state.total[k] += b[k]; });
    const sev = Math.random() < 0.3 ? "susp" : "info";
    const [msg, src, tac] = pick(FEED[sev])();
    log(sev, msg, src, tac);
    flicker();
    paint();
    if (Math.random() < 0.6) addIoc();
    if (hover >= 0) showTip();
    if (reduced) { drawEvents(); drawNet(0); drawRadar(0); }
  };

  /* ------------------------------------------------- Scénario de réponse */
  const run = $("#lab-run"), act = $("#ir-action"), text = $("#ir-text"), clock = $("#ir-clock"), steps = $$("#steps li");
  const T0 = [
    ["susp", "Message avec lien suspect remis à un utilisateur (T1566.002)", "DEMO-MAIL", "Initial Access", () => { state.nodes.mail = "bad"; }],
    ["crit", "PowerShell encodé lancé depuis le navigateur (T1059.001)", host(BAD), "Execution", () => { state.nodes.ws = "bad"; cells[BAD].className = "bad"; }],
    ["crit", "Lecture de la mémoire LSASS (T1003.001)", host(BAD), "Credential Access"],
    ["crit", "Balise sortante régulière vers 203.0.113.66 (T1071.001)", "DEMO-FW-01", "Command and Control"]
  ];
  const STAGES = {
    1: ["", "Une chaîne d'attaque se dessine : phishing, exécution de code, puis accès aux identifiants. Corrélation des signaux en cours."],
    2: [`Isoler ${host(BAD)}`, `Alerte qualifiée : ${host(BAD)} est compromis et communique avec l'extérieur. La priorité est de couper cette communication.`, "Alerte qualifiée comme incident, priorité haute"],
    3: ["Éradiquer la menace", "Poste isolé : la balise sortante est coupée et les preuves en mémoire sont préservées. Il reste à retirer la persistance et à révoquer les sessions.", `${host(BAD)} isolé du réseau`],
    4: ["Rétablir le poste", "Processus arrêtés, adresse bloquée au pare-feu, sessions révoquées et mot de passe réinitialisé. Le poste peut être remis en service sous surveillance.", "Menace éradiquée, sessions révoquées"],
    5: ["Rejouer le scénario", "Incident clos. Dernière étape d'un bon SOC : transformer ce cas en règle de détection pour repérer le prochain plus tôt.", `${host(BAD)} rétabli, surveillance renforcée`]
  };
  const go = (s) => {
    state.stage = s;
    const [btn, msg, entry] = STAGES[s];
    text.textContent = msg;
    act.hidden = !btn;
    act.textContent = btn || act.textContent;
    if (entry) log("soc", entry, "DEMO-SOC");
    steps.forEach((li, i) => {
      li.className = i < s - 1 || s === 5 ? "done" : i === s - 1 ? "live" : "";
      if (i === s - 1 && s < 5) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    box.classList.toggle("is-alert", s === 1 || s === 2);
    run.disabled = s < 5;
    run.textContent = s < 5 ? "Scénario en cours" : "Rejouer le scénario";
    if (s === 3) { state.nodes = { ws: "iso" }; cells[BAD].className = "iso"; }
    if (s === 5) { state.nodes = {}; cells[BAD].className = "a1"; toast("Incident de démonstration clos", "ok"); }
    paint();
    if (reduced || state.paused) drawNet(0);
  };
  let timers = [];
  const start = () => {
    timers.forEach(clearTimeout);
    if (state.paused) pause(false);
    state.since = Date.now();
    toast("Scénario de démonstration lancé");
    go(1);
    timers = T0.map(([sev, msg, src, tac, fx], i) => setTimeout(() => {
      log(sev, msg, src, tac);
      if (fx) fx();
      paint();
      if (reduced) drawNet(0);
    }, 500 + i * 1500));
    timers.push(setTimeout(() => go(2), 7200));
  };
  run.addEventListener("click", () => {
    start();
    // Sur petit écran, la suite se joue dans le panneau de réponse.
    if (innerWidth < 1081) $(".p-response").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  });
  act.addEventListener("click", () => { if (state.stage === 0 || state.stage === 5) start(); else go(state.stage + 1); });

  const pauseBtn = $("#lab-pause");
  const pause = (on) => {
    state.paused = on;
    pauseBtn.setAttribute("aria-pressed", on);
    $("span", pauseBtn).textContent = on ? "Reprendre" : "Pause";
    $("use", pauseBtn).setAttribute("href", on ? "#i-play" : "#i-pause");
  };
  pauseBtn.addEventListener("click", () => pause(!state.paused));

  /* ------------------------------------------------- Investigation d'une alerte de démonstration */
  const ALERTS = [
    { sev: "crit", title: "Phishing suivi d'une exécution de code", host: "DEMO-WS-019", tech: "T1566.002, T1059.001", src: "Messagerie et EDR", real: true,
      steps: [["Examiner le message", "Le domaine expéditeur a été créé deux jours plus tôt. Le lien mène à une fausse page de connexion."], ["Analyser le processus", "powershell.exe a été lancé depuis le navigateur avec une commande encodée."], ["Vérifier le réseau", "L'hôte contacte 203.0.113.24 toutes les 60 secondes, une adresse jamais vue auparavant."]],
      why: "Le message, le processus et la balise réseau forment une chaîne cohérente. Il faut isoler le poste et révoquer les sessions." },
    { sev: "susp", title: "Connexions depuis deux pays en dix minutes", host: "DEMO-IDP", tech: "T1078", src: "Identités", real: false,
      steps: [["Comparer les adresses", "La seconde adresse, 198.51.100.7, appartient à la passerelle VPN de l'organisation fictive."], ["Contrôler l'appareil", "Les deux connexions viennent du même appareil, connu et conforme."], ["Relire l'activité", "Aucune action sensible ni changement de paramètre après la connexion."]],
      why: "Le VPN explique le changement de pays. L'alerte est close et la règle peut exclure la passerelle connue." },
    { sev: "crit", title: "Lecture massive de fichiers sensibles", host: "DEMO-FS-02", tech: "T1039, T1560", src: "Sécurité des données", real: true,
      steps: [["Mesurer l'écart", "Le compte a ouvert 4 200 fichiers en vingt minutes, contre une trentaine par jour d'habitude."], ["Identifier le compte", "Il s'agit d'un compte de service, utilisé hors de sa plage horaire et depuis un poste inhabituel."], ["Suivre les données", "Une archive protégée par mot de passe a été créée dans un dossier temporaire."]],
      why: "Volume, horaire et archive indiquent une collecte avant exfiltration. Il faut désactiver le compte et préserver les traces." },
    { sev: "susp", title: "Balayage de ports sur le réseau interne", host: "DEMO-SRV-07", tech: "T1046", src: "Pare-feu", real: false,
      steps: [["Identifier la source", "DEMO-SRV-07 héberge le scanner de vulnérabilités de l'environnement fictif."], ["Vérifier le calendrier", "L'horaire correspond à l'analyse hebdomadaire planifiée."], ["Contrôler l'hôte", "Aucun processus inconnu et aucune connexion externe."]],
      why: "L'activité est légitime et planifiée. La source peut être ajoutée aux exceptions documentées." }
  ];
  const queue = $("#queue"), sheet = $("#alert-sheet"), body = $("#alert-body"), qNote = $("#queue-note");
  const make = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; };
  const count = () => { const n = ALERTS.filter((a) => a.done).length; qNote.textContent = `${n} sur ${ALERTS.length}`; return n; };

  const verdict = (a, said, zone, row) => {
    a.done = true;
    const ok = said === a.real;
    zone.replaceChildren(make("p", `verdict ${ok ? "ok" : "ko"}`, `${ok ? "Bonne analyse." : "Pas tout à fait."} ${a.real ? "Incident confirmé." : "Faux positif."}`), make("p", "", a.why));
    row.classList.add("is-done");
    $("em", row).textContent = a.real ? "Incident confirmé" : "Faux positif";
    log("soc", `${a.title} : ${a.real ? "incident confirmé" : "faux positif"}`, a.host);
    if (count() === ALERTS.length) toast("Toutes les alertes de démonstration sont traitées", "ok");
  };
  const openAlert = (a, row) => {
    const title = make("h2", "", a.title), facts = make("dl", "alert-facts"), list = make("ol", "probe"), zone = make("div", "alert-zone");
    title.id = "alert-title";
    zone.setAttribute("aria-live", "polite");
    [["Sévérité", NAME[a.sev]], ["Hôte", a.host], ["Techniques", a.tech], ["Source", a.src]].forEach(([k, v]) => { const d = make("div"); d.append(make("dt", "", k), make("dd", "", v)); facts.append(d); });
    let at = 0;
    const next = make("button", "btn btn-primary", a.steps[0][0]);
    next.type = "button";
    a.steps.forEach(([name]) => list.append(make("li", "", name)));
    next.addEventListener("click", () => {
      const li = list.children[at];
      li.classList.add("is-open");
      li.append(make("p", "", a.steps[at][1]));
      at++;
      if (at < a.steps.length) { next.textContent = a.steps[at][0]; return; }
      const yes = make("button", "btn", "Incident confirmé"), no = make("button", "btn", "Faux positif"), row2 = make("div", "alert-choice");
      yes.type = no.type = "button";
      yes.addEventListener("click", () => verdict(a, true, zone, row));
      no.addEventListener("click", () => verdict(a, false, zone, row));
      row2.append(yes, no);
      zone.replaceChildren(make("p", "", "Les éléments sont réunis. Quelle est votre conclusion ?"), row2);
      yes.focus();
    });
    zone.append(next);
    body.replaceChildren(make("p", "alert-demo", "Alerte de démonstration"), title, facts, make("h3", "", "Étapes d'investigation"), list, zone);
    openSheet(sheet, row);
  };
  ALERTS.forEach((a) => {
    const li = make("li"), b = make("button", `alert ${a.sev}`);
    b.type = "button";
    b.setAttribute("aria-haspopup", "dialog");
    b.append(make("strong", "", a.title), make("span", "", `${NAME[a.sev]}, ${a.host}`), make("em", "", "Investiguer"));
    b.addEventListener("click", () => openAlert(a, b));
    li.append(b);
    queue.append(li);
  });
  count();

  /* ------------------------------------------------- Démarrage */
  Object.keys(state.tactics).forEach((k) => { state.tactics[k] = int(1, 5); });
  for (let i = 0; i < 6; i++) addIoc();
  for (let i = 0; i < BINS; i++) { const b = bin(); state.bins.push(b); KEYS.forEach((k) => { state.total[k] += b[k]; }); }
  for (let i = 0; i < 12; i++) { const s = i % 3 === 1 ? "susp" : "info", [m, src, tac] = pick(FEED[s])(); log(s, m, src, tac); }
  $$(".new", stream).forEach((n) => n.classList.remove("new"));
  for (let i = 0; i < 6; i++) flicker();
  paint();

  let visible = false;
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; }).observe(box);
  setInterval(() => {
    if (!visible || document.hidden) return;
    if (state.stage > 0 && state.stage < 5) clock.textContent = `En cours depuis ${Math.round((Date.now() - state.since) / 1000)} s`;
    else clock.textContent = state.stage === 5 ? "Incident clos" : "En veille";
  }, 500);
  setInterval(() => { if (visible && !state.paused && !document.hidden) tick(); }, reduced ? 4000 : 1700);
  loop(cv, (t, dt) => { if (!reduced) rollKpi(1 - Math.exp(-dt * 7)); drawEvents(dt); }, 40);
  loop(rad, (t) => { if (!state.paused || reduced) drawRadar(t); }, 40);
  loop(net, (t, dt) => drawNet(t, state.paused ? 0 : dt), 40);
  new ResizeObserver(() => { drawEvents(); drawNet(0); if (reduced) drawRadar(0); }).observe(box);
})();
