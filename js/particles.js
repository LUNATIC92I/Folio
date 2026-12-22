/**
 * particles.js | Fond du site : particules reliées, légèrement attirées par le curseur,
 * et lignes de données verticales. Plus l'onde de télémétrie du hero.
 */
(() => {
  "use strict";
  const { $, loop, fit, reduced, lite, fine } = window.HBH;
  const canvas = $("#backdrop");
  const N = lite ? 34 : 76, LINES = lite ? 5 : 12, LINK = lite ? 95 : 130;
  const mouse = { x: -999, y: -999 };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Positions normalisées : un redimensionnement ne vide jamais une partie de l'écran.
  const dots = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), vx: rnd(-6, 6), vy: rnd(-6, 6), ox: 0, oy: 0, r: rnd(0.6, 1.7) }));
  const lines = Array.from({ length: LINES }, (_, i) => ({ x: (i + rnd(0.2, 0.8)) / LINES, y: Math.random(), v: rnd(0.05, 0.16), len: rnd(70, 200) }));
  if (fine) addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  loop(canvas, (t, dt) => {
    const { ctx, w, h } = fit(canvas, lite ? 1 : 1.5);
    ctx.clearRect(0, 0, w, h);
    const lift = reduced ? 0 : scrollY * 0.06;

    for (const l of lines) {
      l.y += l.v * dt;
      if (l.y > 1.25) { l.y = -0.05; l.v = rnd(0.05, 0.16); }
      const x = Math.round(l.x * w) + 0.5, y = l.y * h;
      ctx.fillStyle = "rgba(146,170,220,.035)";
      ctx.fillRect(x, 0, 1, h);
      const g = ctx.createLinearGradient(0, y - l.len, 0, y);
      g.addColorStop(0, "rgba(23,107,255,0)");
      g.addColorStop(1, "rgba(0,212,255,.42)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y - l.len, 1, l.len);
    }

    const pts = dots.map((p) => {
      p.x = (p.x + (p.vx * dt) / w + 1) % 1;
      p.y = (p.y + (p.vy * dt) / h + 1) % 1;
      const X = p.x * w, Y = (((p.y * h - lift * p.r) % h) + h) % h;
      const dx = mouse.x - X, dy = mouse.y - Y, d = Math.hypot(dx, dy);
      const pull = d < 190 ? (1 - d / 190) * 0.2 : 0;
      p.ox += (dx * pull - p.ox) * 0.07;
      p.oy += (dy * pull - p.oy) * 0.07;
      return [X + p.ox, Y + p.oy, p.r];
    });
    ctx.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], d = Math.hypot(dx, dy);
        if (d > LINK) continue;
        ctx.strokeStyle = `rgba(80,140,255,${0.17 * (1 - d / LINK)})`;
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(150,195,255,.5)";
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], pts[i][2], 0, 6.284);
      ctx.fill();
    }
  }, 40);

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
      const u = x * 0.045 + t * 2.4, pulse = Math.exp(-7 * (((u * 0.55) % 6) - 3) ** 2);
      y = h / 2 + Math.sin(u) * 2.5 + Math.sin(u * 2.7) * 2 - pulse * Math.sin(u * 5) * h * 0.42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.beginPath();
    ctx.arc(w - 4, y, 2.5, 0, 6.284);
    ctx.fill();
  }, 40);
})();
