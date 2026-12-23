/**
 * animations.js | Animations synchronisées au défilement (GSAP, ScrollTrigger).
 * Rien n'est masqué si GSAP est absent ou si le visiteur réduit les animations.
 */
(() => {
  "use strict";
  const { $, $$, reduced, fine } = window.HBH;
  if (reduced || !window.gsap || !window.ScrollTrigger) {
    $$(".job").forEach((j) => j.classList.add("is-lit"));
    return;
  }

  const { gsap, ScrollTrigger } = window;
  const wide = innerWidth > 860;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 0.9 });
  document.documentElement.classList.add("motion");

  /** Découpe un texte en mots, puis en caractères si demandé. Le texte lu reste intact. */
  const split = (node, chars) => {
    const text = node.textContent;
    if (chars) node.setAttribute("aria-label", text);
    node.replaceChildren(...text.trim().split(/\s+/).flatMap((w, i) => {
      const s = document.createElement("span");
      s.className = "w";
      if (chars) {
        s.setAttribute("aria-hidden", "true");
        s.append(...[...w].map((c) => { const n = document.createElement("span"); n.className = "ch"; n.textContent = c; return n; }));
      } else s.textContent = w;
      return i ? [" ", s] : [s];
    }));
    return $$(chars ? ".ch" : ".w", node);
  };
  /** Déchiffre chaque caractère à partir de signes aléatoires. */
  const SIGNS = "ABCDEFGHKMNPRSTUVXYZ0123456789";
  const decode = (chars, delay = 0) => chars.forEach((c, i) => {
    const end = c.textContent, o = { v: 0 };
    gsap.to(o, { v: 7, duration: 0.42, delay: delay + i * 0.035, ease: "none", onUpdate: () => { c.textContent = o.v >= 7 ? end : SIGNS[(Math.random() * SIGNS.length) | 0]; }, onComplete: () => { c.textContent = end; } });
  });

  /* ------------------------------------------------- Introduction */
  const letters = $$("h1 .line").flatMap((l) => {
    const cs = [...l.textContent].map((c) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; return s; });
    l.replaceChildren(...cs);
    return cs;
  });
  const intro = gsap.timeline({ paused: true, onComplete: () => gsap.set(letters, { clearProps: "all" }) })
    .fromTo(letters, { yPercent: 115, rotationX: -80, color: "#00D4FF" }, { yPercent: 0, rotationX: 0, stagger: 0.04, duration: 1.15, ease: "expo.out" }, 0.15)
    .to(letters, { color: "#F5F7FA", stagger: 0.04, duration: 0.9 }, 0.55)
    .from(".status, .hero-role, .roller, .hero-text, .hero-actions", { y: 26, opacity: 0, stagger: 0.1, clearProps: "transform" }, 0.7)
    .from(".hud-item", { y: 16, opacity: 0, stagger: 0.1 }, 1.2)
    .from(".globe", { opacity: 0, scale: 0.72, duration: 2.2, ease: "power3.out", clearProps: "transform" }, 0)
    .from(".topbar-in > *", { y: -26, opacity: 0, stagger: 0.07, clearProps: "all" }, 0.6);
  const play = () => { intro.play(); decode(letters, 0.2); };
  if (window.HBH.started) play();
  else document.addEventListener("hbh:start", play, { once: true });

  /* Parallaxe du hero : souris, puis défilement */
  if (fine && wide) {
    const layers = [["h1", 16], [".hero-role", 10], [".hero-text", 6], [".hud", -10]].map(([s, k]) => ({ k, x: gsap.quickTo(s, "x", { duration: 0.9 }), y: gsap.quickTo(s, "y", { duration: 0.9 }) }));
    const hero = $(".hero");
    hero.addEventListener("pointermove", (e) => {
      if (intro.isActive()) return;
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => { l.x(-px * l.k); l.y(-py * l.k); });
    }, { passive: true });
  }
  if (wide) {
    gsap.to(".hero-copy", { y: -90, opacity: 0.1, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "bottom 15%", scrub: true } });
    gsap.to("#globe-canvas", { scale: 1.12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ------------------------------------------------- Titres : une entrée propre à chaque section */
  const TITLE = {
    about: { y: 40, opacity: 0, stagger: 0.03 },
    expertise: { z: -400, scale: 0.4, opacity: 0, stagger: { each: 0.02, from: "random" } },
    technologies: { x: -60, opacity: 0, stagger: 0.018 },
    experience: { yPercent: 100, rotationX: -90, opacity: 0, stagger: 0.02 },
    certifications: { rotationY: 90, opacity: 0, stagger: 0.022 },
    projects: { yPercent: -80, opacity: 0, stagger: 0.022 },
    lab: { opacity: 0, stagger: 0.03 },
    contact: { yPercent: 110, rotationZ: 9, opacity: 0, stagger: 0.022, duration: 1.1 }
  };
  Object.entries(TITLE).forEach(([id, from]) => {
    const h = $(`#${id} h2`);
    h.removeAttribute("data-reveal");
    const chars = split(h, true);
    gsap.from(chars, { ease: "expo.out", transformPerspective: 700, ...from, clearProps: "transform,opacity", scrollTrigger: { trigger: h, start: "top 86%", once: true, onEnter: () => { if (id === "lab") decode(chars); } } });
  });

  /* Trait lumineux à la jonction de deux sections */
  $$("main > .section").forEach((s) => {
    const seam = document.createElement("i");
    seam.className = "seam";
    seam.setAttribute("aria-hidden", "true");
    s.prepend(seam);
    gsap.fromTo(seam, { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 0.35, ease: "none", scrollTrigger: { trigger: s, start: "top 95%", end: "top 35%", scrub: 0.5 } });
  });

  /* ------------------------------------------------- Apparitions */
  gsap.set("[data-reveal]", { y: 34 });
  ScrollTrigger.batch("[data-reveal]:not(.console)", {
    start: "top 90%", once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, stagger: 0.09, overwrite: true, clearProps: "transform" })
  });
  const cascade = (sel, from, stagger = 0.05) => {
    const all = $$(sel);
    all.forEach((n, i) => gsap.set(n, { opacity: 0, transformPerspective: 900, ...(typeof from === "function" ? from(n, i) : from) }));
    ScrollTrigger.batch(all, {
      start: "top 93%", once: true,
      onEnter: (els) => gsap.to(els, { duration: 0.8, opacity: 1, x: 0, y: 0, z: 0, scale: 1, rotationX: 0, rotationY: 0, stagger, overwrite: true, clearProps: "all" })
    });
  };
  const side = wide ? 70 : 26;
  cascade(".cap", { z: -260, y: 50, rotationX: 24 });
  cascade(".rack", (n, i) => ({ x: i % 2 ? side : -side }), 0.1);
  cascade(".tool", { y: 24, scale: 0.9 }, 0.06);
  cascade(".cert", { rotationY: wide ? -55 : -25, x: 40 }, 0.08);
  cascade(".path li", { y: 24 }, 0.14);
  cascade(".job-org", { x: -side });
  cascade(".job-card", { x: side, rotationY: wide ? -14 : 0 });
  cascade(".job-dates:not([hidden])", { y: 14 });
  cascade(".cap-icon", { scale: 0.4 });

  /* About : le texte s'éclaire mot à mot pendant la lecture */
  const words = split($(".about-lead"), false);
  $(".about-lead").removeAttribute("data-reveal");
  gsap.set(".about-lead", { opacity: 1, y: 0 });
  gsap.fromTo(words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".about-lead", start: "top 88%", end: "bottom 62%", scrub: 0.4 } });

  /* Projets : dévoilement par volet, puis zoom lié au défilement */
  $$(".project").forEach((p, i) => {
    gsap.from(p, { y: 70, opacity: 0, rotationX: 10, transformPerspective: 1200, delay: wide ? (i % 2) * 0.12 : 0, clearProps: "all", scrollTrigger: { trigger: p, start: "top 90%", once: true } });
    const art = $(".project-art", p);
    gsap.fromTo(art, { scale: 1.28, yPercent: -5 }, { scale: 1.04, yPercent: 5, ease: "none", scrollTrigger: { trigger: p, start: "top bottom", end: "bottom top", scrub: true, toggleClass: { targets: p, className: "in-view" } } });
  });

  /* Lab : la console se redresse face au visiteur */
  gsap.set(".console", { opacity: 1, y: 0 });
  gsap.fromTo(".console", { rotationX: wide ? 24 : 8, scale: 0.92, transformPerspective: 1500, transformOrigin: "50% 0%", opacity: 0.35 },
    { rotationX: 0, scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: ".console", start: "top 96%", end: "top 45%", scrub: 0.5 } });
  cascade(".panel-head", { x: -18 });

  /* ------------------------------------------------- Frises et compteurs */
  gsap.fromTo(".path", { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: ".path", start: "top 85%", end: "top 40%", scrub: 0.6 } });
  gsap.fromTo("#timeline", { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: "#timeline", start: "top 60%", end: "bottom 60%", scrub: 0.4 } });
  $$(".job").forEach((j) => ScrollTrigger.create({ trigger: j, start: "top 60%", end: "max", onToggle: (s) => j.classList.toggle("is-lit", s.isActive || s.progress === 1) }));
  $$("[data-count]").forEach((n) => {
    const end = +n.dataset.count || +n.textContent, o = { v: 0 }, last = n.textContent, tail = n.dataset.suffix || "";
    const show = (v) => { n.textContent = String(Math.round(v)).replace(/(\d)(?=(\d{3})+$)/g, "$1\u00a0") + tail; };
    show(0);
    gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => show(o.v), onComplete: () => { n.textContent = last; }, scrollTrigger: { trigger: n, start: "top 92%", once: true } });
  });

  /* Parallaxe entre les couches */
  $$(".head > :last-child").forEach((n) => gsap.fromTo(n, { "--py": "26px" }, { "--py": "-26px", ease: "none", scrollTrigger: { trigger: n, scrub: true } }));
  $$(".fx").forEach((n) => gsap.fromTo(n, { yPercent: -5 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: n.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));

  addEventListener("load", () => ScrollTrigger.refresh());
})();
