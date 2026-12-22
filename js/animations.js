/**
 * animations.js | Animations liées au défilement et au pointeur (GSAP, ScrollTrigger).
 * Rien n'est masqué si GSAP est absent ou si le visiteur réduit les animations.
 */
(() => {
  "use strict";
  const { $, $$, reduced, fine } = window.HBH;

  /* Lumière qui suit le pointeur sur les cartes */
  if (fine) {
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest("[data-glow]");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`);
      c.style.setProperty("--my", `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  if (reduced || !window.gsap || !window.ScrollTrigger) {
    $$(".job").forEach((j) => j.classList.add("is-lit"));
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 0.9 });
  document.documentElement.classList.add("motion");

  /* ------------------------------------------------- Introduction */
  $$("h1 .line").forEach((l) => {
    l.replaceChildren(...[...l.textContent].map((c) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = c;
      return s;
    }));
  });
  const intro = gsap.timeline({ paused: true })
    .from("h1 .ch", { yPercent: 110, stagger: 0.028, duration: 1.1, ease: "expo.out" }, 0.1)
    .from(".status, .hero-role, .roller, .hero-text, .hero-actions", { y: 22, opacity: 0, stagger: 0.09 }, 0.45)
    .from(".hud-item", { y: 16, opacity: 0, stagger: 0.1 }, 0.9)
    .from(".globe", { opacity: 0, scale: 0.92, duration: 1.8, ease: "power2.out" }, 0.1)
    .from(".topbar-in", { y: -24, opacity: 0, clearProps: "all" }, 0.5);
  if (window.HBH.started) intro.play();
  else document.addEventListener("hbh:start", () => intro.play(), { once: true });

  /* ------------------------------------------------- Apparitions au défilement */
  gsap.set("[data-reveal]", { y: 34 });
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 90%", once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, stagger: 0.09, overwrite: true, clearProps: "transform" })
  });
  const cascade = (sel, from, stagger = 0.045) => {
    gsap.set(sel, { opacity: 0, ...from });
    ScrollTrigger.batch(sel, {
      start: "top 92%", once: true,
      onEnter: (els) => gsap.to(els, { duration: 0.65, opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0, stagger, overwrite: true, clearProps: "all" })
    });
  };
  cascade(".cap", { y: 26 });
  cascade(".tool", { y: 30, rotationX: -14, transformPerspective: 900 });
  cascade(".cert", { y: 40, rotationX: -10, transformPerspective: 900 });
  cascade(".project", { y: 50 }, 0.12);
  cascade(".path li", { y: 24 }, 0.14);
  cascade(".job-org", { x: -30 });
  cascade(".job-card", { x: 30 });

  /* ------------------------------------------------- Frises et compteurs */
  gsap.fromTo(".path", { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: ".path", start: "top 85%", end: "top 40%", scrub: 0.6 } });
  gsap.fromTo("#timeline", { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: "#timeline", start: "top 60%", end: "bottom 60%", scrub: 0.4 } });
  $$(".job").forEach((j) => ScrollTrigger.create({ trigger: j, start: "top 60%", onToggle: (s) => j.classList.toggle("is-lit", s.isActive || s.progress === 1), end: "max" }));

  $$("[data-count]").forEach((el) => {
    const end = +el.textContent, o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  });

  /* ------------------------------------------------- Parallaxe */
  if (innerWidth > 860) gsap.to(".hero-copy", { y: -70, opacity: 0.15, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "bottom 15%", scrub: true } });
  $$(".project-art").forEach((a) => gsap.fromTo(a, { backgroundPositionY: "0%" }, { backgroundPositionY: "100%", ease: "none", scrollTrigger: { trigger: a, scrub: true, toggleClass: { targets: a.parentElement, className: "in-view" } } }));

  /* ------------------------------------------------- Profondeur 3D et curseur */
  if (fine) {
    $$("[data-tilt]").forEach((el) => {
      let rx, ry;
      el.addEventListener("pointerenter", () => {
        gsap.set(el, { transformPerspective: 800 });
        rx = gsap.quickTo(el, "rotationX", { duration: 0.5 });
        ry = gsap.quickTo(el, "rotationY", { duration: 0.5 });
      });
      el.addEventListener("pointermove", (e) => {
        if (!rx) return;
        const r = el.getBoundingClientRect();
        rx(-((e.clientY - r.top) / r.height - 0.5) * 9);
        ry(((e.clientX - r.left) / r.width - 0.5) * 11);
      });
      el.addEventListener("pointerleave", () => { if (rx) { rx(0); ry(0); } });
    });

    const ring = $(".cursor");
    const x = gsap.quickTo(ring, "x", { duration: 0.35 }), y = gsap.quickTo(ring, "y", { duration: 0.35 });
    addEventListener("pointermove", (e) => {
      if (!ring.classList.contains("is-on")) { gsap.set(ring, { x: e.clientX, y: e.clientY }); ring.classList.add("is-on"); }
      x(e.clientX);
      y(e.clientY);
      ring.classList.toggle("is-link", !!(e.target.closest && e.target.closest("a, button, summary, .tool, .cert")));
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => ring.classList.remove("is-on"));
  }

  addEventListener("load", () => ScrollTrigger.refresh());
})();
