/**
 * interactions.js | Halo et anneau du curseur, inclinaison 3D, reflets, boutons magnétiques,
 * retours tactiles, fiches des cartes Expertise et Technologies.
 */
(() => {
  "use strict";
  const HBH = window.HBH;
  const { $, $$, reduced, fine } = HBH;
  const root = document.documentElement;
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; };

  /* Reflet holographique ajouté aux cartes concernées */
  $$(".cert, .project, .tool, .cap").forEach((c) => { const h = el("span", "holo"); h.setAttribute("aria-hidden", "true"); c.append(h); });

  const aim = (c, x, y) => {
    const r = c.getBoundingClientRect(), px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    c.style.setProperty("--mx", `${px * 100}%`);
    c.style.setProperty("--my", `${py * 100}%`);
    return [px - 0.5, py - 0.5];
  };

  if (fine && !reduced) {
    /* ------------------------------------------------- Souris */
    const halo = $(".halo"), ring = $(".cursor");
    const m = { x: 0, y: 0, hx: 0, hy: 0, rx: 0, ry: 0, on: false };
    let raf = 0;
    // La boucle s'arrête d'elle-même quand le halo a rejoint le pointeur.
    const follow = () => {
      m.hx += (m.x - m.hx) * 0.11; m.hy += (m.y - m.hy) * 0.11;
      m.rx += (m.x - m.rx) * 0.24; m.ry += (m.y - m.ry) * 0.24;
      halo.style.transform = `translate(${m.hx}px, ${m.hy}px)`;
      ring.style.transform = `translate(${m.rx}px, ${m.ry}px)`;
      raf = Math.abs(m.x - m.hx) + Math.abs(m.y - m.hy) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    let tilted = null, magnet = null;
    const release = () => { if (tilted) { ["--rx", "--ry"].forEach((v) => tilted.style.removeProperty(v)); tilted = null; } };
    const free = () => { if (magnet) { magnet.style.translate = ""; magnet = null; } };

    addEventListener("pointermove", (e) => {
      m.x = e.clientX; m.y = e.clientY;
      if (!m.on) { m.on = true; m.hx = m.rx = m.x; m.hy = m.ry = m.y; root.classList.add("has-pointer"); }
      if (!raf) raf = requestAnimationFrame(follow);
      const t = e.target.closest ? e.target : root;

      const glow = t.closest("[data-glow]");
      const card = t.closest("[data-tilt]");
      if (glow) aim(glow, m.x, m.y);
      if (card !== tilted) release();
      if (card) {
        tilted = card;
        const [px, py] = aim(card, m.x, m.y), k = card.dataset.tilt === "soft" ? 5 : 11;
        card.style.setProperty("--rx", `${-py * k}deg`);
        card.style.setProperty("--ry", `${px * k}deg`);
      }

      const b = t.closest(".btn, .to-top, .socials a, .logo, .sheet-close");
      if (b !== magnet) free();
      if (b) {
        magnet = b;
        const [px, py] = aim(b, m.x, m.y);
        b.style.translate = `${px * 12}px ${py * 9}px`;
      }
      ring.classList.toggle("is-link", !!t.closest("a, button, [data-tilt], #globe"));
    }, { passive: true });
    root.addEventListener("pointerleave", () => { m.on = false; root.classList.remove("has-pointer"); release(); free(); });
  } else if (!reduced) {
    /* ------------------------------------------------- Tactile */
    // La lumière naît sous le doigt ; la carte au centre de l'écran s'éclaire pendant la lecture.
    addEventListener("pointerdown", (e) => {
      const c = e.target.closest("[data-glow]");
      if (!c) return;
      aim(c, e.clientX, e.clientY);
      c.classList.add("is-touched");
      setTimeout(() => c.classList.remove("is-touched"), 700);
    }, { passive: true });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-focus", e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
    $$("[data-tilt]").forEach((c) => io.observe(c));
  }

  /* Onde lumineuse au clic sur les boutons */
  if (!reduced) document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn, .filters button, .seg button");
    if (!b || !e.clientX) return;
    const r = b.getBoundingClientRect(), s = el("span", "ripple");
    s.style.left = `${e.clientX - r.left}px`;
    s.style.top = `${e.clientY - r.top}px`;
    b.append(s);
    s.addEventListener("animationend", () => s.remove());
  });

  $$("[data-cv]").forEach((a) => a.addEventListener("click", () => HBH.toast("Téléchargement du CV lancé", "ok")));

  /* ------------------------------------------------- Fiches Expertise et Technologies */
  const sheet = $("#card-sheet"), swap = $("#card-swap"), data = HBH.details || {};
  const cardOf = (k) => { const b = $(`[data-card="${k}"]`); return b && b.closest("[data-tilt]"); };
  const nameOf = (k) => $("h3, strong", cardOf(k)).textContent;

  const fill = (key) => {
    const d = data[key], card = cardOf(key), tool = key.startsWith("t-");
    const logo = $(".cap-icon, .tool-logo", card).cloneNode(true);
    const title = el("h2", "", nameOf(key));
    title.id = "card-title";
    title.tabIndex = -1;
    const head = el("div", "card-head");
    head.append(logo, title);
    const nodes = [head, el("p", "sheet-lead", d.text)];
    if (d.points) {
      const ul = el("ul", "ticks");
      d.points.forEach((p) => ul.append(el("li", "", p)));
      nodes.push(el("h3", "", "Ce que cela implique"), ul);
    }
    if (d.code) {
      const pre = el("pre", "code"), code = el("code", "", d.code);
      pre.tabIndex = 0;
      pre.append(code);
      nodes.push(el("h3", "", "Exemple de requête : échecs de connexion répétés"), pre);
    }
    if (d.proof) nodes.push(el("h3", "", "Dans mon parcours"), el("p", "proof", d.proof));
    const tags = el("div", "links");
    d.links.filter(cardOf).forEach((k) => {
      const b = el("button", "link-tag", nameOf(k));
      b.type = "button";
      b.addEventListener("click", () => go(k));
      tags.append(b);
    });
    nodes.push(el("h3", "", tool ? "Expertises associées" : "Technologies associées"), tags);
    swap.replaceChildren(...nodes);
    nodes.forEach((n, i) => n.style.setProperty("--i", i));
    return title;
  };
  /** Passe d'une fiche à une autre sans fermer la fenêtre. */
  const go = (key) => {
    const show = () => { const t = fill(key); sheet._origin = cardOf(key); sheet.scrollTop = 0; t.focus(); };
    if (reduced || !swap.animate) { show(); return; }
    swap.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-24px)" }], { duration: 160, easing: "ease-in" }).onfinish = show;
  };
  $$("[data-card]").forEach((b) => {
    if (!data[b.dataset.card]) { b.remove(); return; }
    b.addEventListener("click", () => { fill(b.dataset.card); HBH.openSheet(sheet, cardOf(b.dataset.card)); });
  });
})();
