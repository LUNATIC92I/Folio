/**
 * effects.js | Décors de section : pluie numérique (Lab, Contact) et flux de données (Technologies).
 */
(() => {
  "use strict";
  const { $$, loop, fit, reduced, lite } = window.HBH;
  const GLYPH = "0123456789ABCDEF<>/:=+";

  const rain = (cv) => {
    const S = lite ? 16 : 18;
    let cols = [], W = 0, H = 0;
    loop(cv, () => {
      const { ctx, w, h } = fit(cv, 1);
      if (!w) return;
      if (w !== W || h !== H) { W = w; H = h; cols = Array.from({ length: Math.ceil(w / S) }, () => ({ y: Math.random() * (h / S + 20) - 20, v: 0.35 + Math.random() * 0.8, on: Math.random() < 0.55 })); }
      ctx.font = `500 ${S - 5}px "JetBrains Mono", monospace`;
      if (reduced) {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "rgba(60,130,255,.3)";
        cols.forEach((c, i) => { if (c.on) for (let k = 0; k < 9; k++) ctx.fillText(GLYPH[(i * 7 + k * 5) % GLYPH.length], i * S, ((i * 137) % h) + k * S); });
        return;
      }
      // Efface progressivement l'image précédente : la traîne ne coûte qu'un rectangle.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,.13)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      cols.forEach((c, i) => {
        if (!c.on) return;
        const before = Math.floor(c.y);
        c.y += c.v;
        if (Math.floor(c.y) === before) return;
        const y = Math.floor(c.y) * S;
        ctx.fillStyle = i % 5 ? "rgba(48,125,255,.85)" : "rgba(0,212,255,.95)";
        ctx.fillText(GLYPH[(Math.random() * GLYPH.length) | 0], i * S, y);
        if (y > h) { c.y = Math.random() * -30; c.v = 0.35 + Math.random() * 0.8; }
      });
    }, 18);
  };

  const stream = (cv) => {
    const N = lite ? 6 : 13;
    const lanes = Array.from({ length: N }, (_, i) => ({ y: (i + 0.5) / N, a: Math.random() * 6, amp: 0.02 + Math.random() * 0.05, bits: Array.from({ length: 3 }, () => ({ p: Math.random(), v: 0.05 + Math.random() * 0.1 })) }));
    loop(cv, (t, dt) => {
      const { ctx, w, h } = fit(cv, 1);
      ctx.clearRect(0, 0, w, h);
      for (const l of lanes) {
        const at = (p) => (l.y + Math.sin(p * 5 + l.a + t * 0.12) * l.amp) * h;
        ctx.strokeStyle = "rgba(60,130,255,.17)";
        ctx.beginPath();
        for (let x = 0; x <= w; x += 28) ctx.lineTo(x, at(x / w));
        ctx.stroke();
        for (const b of l.bits) {
          b.p += b.v * dt;
          if (b.p > 1.08) b.p = -0.02;
          for (let k = 0; k < 9; k++) {
            const p = b.p - k * 0.0055;
            ctx.fillStyle = `rgba(0,212,255,${0.75 * (1 - k / 9)})`;
            ctx.fillRect(p * w, at(p) - 1, 5, 2);
          }
        }
      }
    }, 40);
  };

  $$("[data-fx]").forEach((cv) => (cv.dataset.fx === "rain" ? rain : stream)(cv));
})();
