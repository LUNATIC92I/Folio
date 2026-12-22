/**
 * particles.js | Fond animé de tout le site : grille numérique, impulsions de données
 * horizontales et verticales, particules sur plusieurs plans et halos colorés.
 * Surveille aussi la cadence d'affichage et abaisse la qualité si l'appareil peine.
 */
(() => {
  "use strict";
  const HBH = window.HBH;
  const { $, loop, fit, reduced, lite, fine } = HBH;
  const canvas = $("#backdrop");
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CELL = 96;

  /* Halos : éléments composés par le GPU, animés en CSS. La section active règle leur couleur. */
  const auras = document.createElement("div");
  auras.className = "auras";
  auras.setAttribute("aria-hidden", "true");
  auras.innerHTML = "<i></i><i></i><i></i>";
  canvas.before(auras);

  const mouse = { x: -999, y: -999, nx: 0, ny: 0, sx: 0, sy: 0 };
  if (fine) addEventListener("pointermove", (e) => {
    Object.assign(mouse, { x: e.clientX, y: e.clientY, nx: e.clientX / innerWidth - 0.5, ny: e.clientY / innerHeight - 0.5 });
  }, { passive: true });
  else addEventListener("pointerdown", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; setTimeout(() => { mouse.x = -999; }, 900); }, { passive: true });

  // z : profondeur, de 0,25 (lointain) à 1 (proche). Elle règle taille, vitesse, éclat et parallaxe.
  const dots = Array.from({ length: lite ? 44 : 104 }, (_, i) => {
    const z = i % 3 === 0 ? rnd(0.75, 1) : rnd(0.25, 0.7);
    return { x: Math.random(), y: Math.random(), z, vx: rnd(-13, 13) * z, vy: rnd(-13, 13) * z, ox: 0, oy: 0, violet: Math.random() < 0.14 };
  });
  const pulse = (p = {}) => Object.assign(p, { h: Math.random() < 0.5, line: Math.random(), at: rnd(-0.4, 0.2), v: rnd(0.1, 0.34), len: rnd(60, 230), back: Math.random() < 0.4 });
  const pulses = Array.from({ length: lite ? 6 : 16 }, () => { const p = pulse(); p.at = Math.random(); return p; });
  const cells = Array.from({ length: lite ? 3 : 7 }, () => ({ x: Math.random(), y: Math.random(), t: rnd(0, 4) }));

  /* Cadence : au-delà de 42 ms par image en moyenne, la qualité baisse une fois pour toutes. */
  let frames = 0, spent = 0;
  const watch = (dt) => {
    if (HBH.quality <= 0.5 || !HBH.started) return;
    spent += dt;
    if (++frames < 90) return;
    if (spent / frames > 0.042) { HBH.quality = 0.5; document.documentElement.classList.add("low-fx"); document.dispatchEvent(new Event("hbh:quality")); }
    frames = spent = 0;
  };

  loop(canvas, (t, dt) => {
    watch(dt);
    const low = HBH.quality <= 0.5;
    const { ctx, w, h } = fit(canvas, lite || low ? 1 : 1.5);
    ctx.clearRect(0, 0, w, h);
    mouse.sx += (mouse.nx - mouse.sx) * 0.06;
    mouse.sy += (mouse.ny - mouse.sy) * 0.06;
    const scroll = reduced ? 0 : scrollY;

    /* Grille */
    const gx = (((-mouse.sx * 26) % CELL) + CELL) % CELL, gy = (((-scroll * 0.05 - mouse.sy * 26) % CELL) + CELL) % CELL;
    const cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1;
    ctx.fillStyle = "rgba(110,150,230,.045)";
    for (let i = 0; i < cols; i++) ctx.fillRect(Math.round(gx + (i - 1) * CELL + CELL), 0, 1, h);
    for (let j = 0; j < rows; j++) ctx.fillRect(0, Math.round(gy + (j - 1) * CELL + CELL), w, 1);
    for (const c of cells) {
      c.t += dt * 0.35;
      if (c.t > 4) Object.assign(c, { t: 0, x: Math.random(), y: Math.random() });
      const a = c.t < 1 ? Math.sin(c.t * Math.PI) * 0.09 : 0;
      if (a <= 0) continue;
      ctx.fillStyle = `rgba(0,170,255,${a})`;
      ctx.fillRect(Math.round(gx + Math.floor(c.x * cols - 1) * CELL), Math.round(gy + Math.floor(c.y * rows - 1) * CELL), CELL, CELL);
    }

    /* Impulsions qui suivent les lignes de la grille */
    for (const p of pulses) {
      p.at += p.v * dt;
      if (p.at > 1.3) pulse(p);
      const L = p.h ? w : h, k = p.back ? 1 - p.at : p.at, head = k * L, tail = head + (p.back ? p.len : -p.len);
      const at = Math.round((p.h ? gy : gx) + Math.floor(p.line * (p.h ? rows : cols)) * CELL);
      const g = p.h ? ctx.createLinearGradient(tail, 0, head, 0) : ctx.createLinearGradient(0, tail, 0, head);
      g.addColorStop(0, "rgba(23,107,255,0)");
      g.addColorStop(1, "rgba(0,212,255,.6)");
      ctx.fillStyle = g;
      const a = Math.min(head, tail);
      if (p.h) ctx.fillRect(a, at, p.len, 1); else ctx.fillRect(at, a, 1, p.len);
      ctx.fillStyle = "rgba(190,240,255,.8)";
      ctx.fillRect(p.h ? head - 1 : at - 1, p.h ? at - 1 : head - 1, 3, 3);
    }

    /* Particules : attirées par le curseur, reliées entre voisines de même plan */
    const n = low ? dots.length >> 1 : dots.length, pts = [];
    for (let i = 0; i < n; i++) {
      const p = dots[i];
      p.x = (p.x + (p.vx * dt) / w + 1) % 1;
      p.y = (p.y + (p.vy * dt) / h + 1) % 1;
      const X = p.x * w - mouse.sx * 70 * p.z, Y = (((p.y * h - scroll * 0.13 * p.z * p.z) % h) + h) % h - mouse.sy * 70 * p.z;
      const dx = mouse.x - X, dy = mouse.y - Y, d = Math.hypot(dx, dy), pull = d < 210 ? (1 - d / 210) * 0.26 : 0;
      p.ox += (dx * pull - p.ox) * 0.08;
      p.oy += (dy * pull - p.oy) * 0.08;
      pts.push([X + p.ox, Y + p.oy, p.z, pull, p.violet]);
    }
    const LINK = lite ? 100 : 138;
    ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      for (let j = i + 1; j < n; j++) {
        const b = pts[j];
        if (Math.abs(a[2] - b[2]) > 0.3) continue;
        const dx = a[0] - b[0], dy = a[1] - b[1];
        if (dx > LINK || dx < -LINK || dy > LINK || dy < -LINK) continue;
        const d = Math.hypot(dx, dy);
        if (d > LINK) continue;
        ctx.strokeStyle = `rgba(80,150,255,${(1 - d / LINK) * (0.22 * a[2] + (a[3] + b[3]) * 1.1)})`;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      const r = 0.5 + a[2] * 1.5 + a[3] * 3;
      ctx.fillStyle = a[4] ? `rgba(165,145,255,${0.15 + a[2] * 0.42 + a[3]})` : `rgba(140,205,255,${0.12 + a[2] * 0.42 + a[3]})`;
      ctx.beginPath();
      ctx.arc(a[0], a[1], r, 0, 6.284);
      ctx.fill();
      if (a[2] > 0.9 && !low) {
        ctx.fillStyle = "rgba(0,170,255,.07)";
        ctx.beginPath();
        ctx.arc(a[0], a[1], r * 4.5, 0, 6.284);
        ctx.fill();
      }
    }
  }, 60);

  /* Onde de télémétrie : visualisation simulée, annoncée comme telle à l'écran. */
  const wave = $("#wave");
  loop(wave, (t) => {
    const { ctx, w, h } = fit(wave);
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(23,107,255,0)");
    g.addColorStop(0.35, "#176BFF");
    g.addColorStop(1, "#00D4FF");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let y = 0;
    for (let x = 0; x <= w - 4; x += 2) {
      const u = x * 0.045 + t * 2.4, peak = Math.exp(-7 * (((u * 0.55) % 6) - 3) ** 2);
      y = h / 2 + Math.sin(u) * 2.5 + Math.sin(u * 2.7) * 2 - peak * Math.sin(u * 5) * h * 0.42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.beginPath();
    ctx.arc(w - 4, y, 2.5, 0, 6.284);
    ctx.fill();
  }, 40);
})();
