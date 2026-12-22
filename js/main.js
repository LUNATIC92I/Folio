/**
 * main.js | Configuration, navigation, filtres, fiches projet, formulaire, chargement.
 * Aucune dépendance : le site reste utilisable si les bibliothèques d'animation manquent.
 */
(() => {
  "use strict";
  const HBH = window.HBH;
  const cfg = HBH.config;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  HBH.$ = $;
  HBH.$$ = $$;
  HBH.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  HBH.fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  /** Appareil modeste : moins de particules et de pixels à calculer. */
  HBH.lite = innerWidth < 861 || (navigator.hardwareConcurrency || 8) <= 4;

  /**
   * Boucle d'animation partagée par les canvas : tourne seulement si l'élément
   * est à l'écran et l'onglet visible. Une seule image si mouvement réduit.
   */
  HBH.loop = (el, draw, fps = 60) => {
    let raf = 0, seen = false, last = 0;
    const gap = 1000 / fps - 2;
    const step = (t) => {
      raf = requestAnimationFrame(step);
      if (t - last < gap) return;
      const dt = Math.min((t - last) / 1000, 0.1);
      last = t;
      draw(t / 1000, dt);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!seen || document.hidden) return;
      if (HBH.reduced) draw(2, 0);
      else raf = requestAnimationFrame(step);
    };
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync(); }).observe(el);
    document.addEventListener("visibilitychange", sync);
    return sync;
  };

  /** Ajuste un canvas 2D à sa taille affichée et renvoie ses dimensions CSS. */
  HBH.fit = (canvas, maxDpr = 2) => {
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };

  /* ---------------------------------------------------------------- Configuration */
  const safeUrl = (u) => {
    if (!u) return "";
    try { return /^https?:$/.test(new URL(u, location.href).protocol) || location.protocol === "file:" && !/^[a-z]+:/i.test(u) ? u : ""; }
    catch { return ""; }
  };

  const applyConfig = () => {
    $$("[data-exp-years]").forEach((n) => { n.textContent = cfg.yearsOfExperience; });
    $$("[data-cv]").forEach((a) => { if (safeUrl(cfg.cv)) a.href = cfg.cv; else a.hidden = true; });

    const pretty = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    if (cfg.email) {
      const li = $('[data-channel="email"]'), a = $("a", li);
      a.href = `mailto:${cfg.email}`;
      a.textContent = cfg.email;
      li.hidden = false;
    }
    for (const k of ["linkedin", "github"]) {
      const url = safeUrl(cfg[k]);
      if (!url) continue;
      const li = $(`[data-channel="${k}"]`), a = $("a", li);
      a.href = url;
      a.textContent = pretty(url);
      li.hidden = false;
      const s = $(`[data-social="${k}"]`);
      $("a", s).href = url;
      s.hidden = false;
    }

    for (const [k, d] of Object.entries(cfg.experience || {})) {
      const el = $(`[data-job="${k}"] [data-dates]`);
      const txt = [d.start, d.end].filter(Boolean).join(" à ");
      if (el && txt) { el.textContent = txt; el.hidden = false; }
    }

    const LABEL = { acquise: "Obtenue", preparation: "En préparation", objectif: "Objectif" };
    for (const [k, c] of Object.entries(cfg.certifications || {})) {
      const card = $(`[data-cert="${k}"]`);
      if (!card || !LABEL[c.status]) continue;
      card.dataset.status = c.status;
      const st = $(".cert-status", card);
      st.textContent = LABEL[c.status] + (c.status === "acquise" && c.date ? `, ${c.date}` : "");
      if (c.status === "acquise" && safeUrl(c.url)) {
        const a = document.createElement("a");
        Object.assign(a, { href: c.url, target: "_blank", rel: "noopener noreferrer", textContent: "Vérifier" });
        a.setAttribute("aria-label", `Vérifier ${$("h4", card).textContent}`);
        st.append(" · ", a);
      }
      $(`[data-group="${c.status}"] ul`).append(card);
    }
    $$("[data-group]").forEach((g) => { g.hidden = !$(".cert", g); });

    for (const [k, p] of Object.entries(cfg.projects || {})) {
      const box = $(`[data-links="${k}"]`), res = $(`[data-results="${k}"]`);
      if (!box) continue;
      for (const [label, url] of [["Voir la démonstration", p.demo], ["Voir le dépôt GitHub", p.repo]]) {
        if (!safeUrl(url)) continue;
        const a = document.createElement("a");
        Object.assign(a, { className: "btn", href: url, target: "_blank", rel: "noopener noreferrer", textContent: label });
        box.append(a);
        box.hidden = false;
      }
      if (p.results && p.results.length) {
        const ul = document.createElement("ul");
        ul.className = "ticks";
        p.results.forEach((r) => { const li = document.createElement("li"); li.textContent = r; ul.append(li); });
        res.replaceChildren(ul);
      }
    }
    $("#year").textContent = new Date().getFullYear();
  };

  /* ---------------------------------------------------------------- Navigation */
  const initNav = () => {
    const bar = $("#topbar"), prog = $(".progress i"), top = $(".to-top"), marker = $(".nav-marker");
    const burger = $(".burger"), menu = $("#mobile-menu"), behind = [$("#main"), $(".footer")];
    $$("li", menu).forEach((li, i) => li.style.setProperty("--i", i));

    let queued = false;
    const onScroll = () => {
      queued = false;
      const max = root.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(scrollY / max, 1) : 0;
      bar.classList.toggle("is-solid", scrollY > 24);
      top.classList.toggle("is-on", scrollY > innerHeight * 0.8);
      prog.style.transform = `scaleX(${p})`;
      top.style.setProperty("--p", p);
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    const moveMarker = () => {
      const a = $(".nav a[aria-current]");
      if (!a || !a.offsetWidth) { marker.style.opacity = 0; return; }
      const pad = parseFloat(getComputedStyle(a).paddingLeft);
      marker.style.transform = `translateX(${a.offsetLeft + pad}px) scaleX(${a.offsetWidth - 2 * pad})`;
      marker.style.opacity = 1;
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      $$("[data-nav]").forEach((a) => {
        if (a.dataset.nav === e.target.id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
      moveMarker();
    }), { rootMargin: "-45% 0px -54% 0px" });
    $$("main > section[id]").forEach((s) => io.observe(s));
    addEventListener("resize", moveMarker);
    if (document.fonts) document.fonts.ready.then(moveMarker);

    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      menu.inert = !open;
      behind.forEach((n) => { n.inert = open; });
      burger.setAttribute("aria-expanded", open);
      burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      root.style.overflow = open ? "hidden" : "";
    };
    burger.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); }
    });
    matchMedia("(min-width: 1241px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
  };

  /* ---------------------------------------------------------------- Interactions */
  const initFilters = () => {
    const list = $("#caps");
    $$("[data-filter]").forEach((b) => b.addEventListener("click", () => {
      const f = b.dataset.filter;
      $$("[data-filter]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      list.classList.toggle("is-filtered", f !== "all");
      $$(".cap", list).forEach((c) => c.classList.toggle("is-on", c.dataset.phase === f));
    }));
  };

  const initFold = () => $$(".job-toggle").forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", open);
    b.textContent = open ? "Masquer les missions" : "Afficher les missions";
    document.getElementById(b.getAttribute("aria-controls")).classList.toggle("is-shut", !open);
    setTimeout(() => window.ScrollTrigger && window.ScrollTrigger.refresh(), 600);
  }));

  const initSheets = () => {
    $$("[data-open]").forEach((b) => b.addEventListener("click", () => {
      document.getElementById(b.dataset.open).showModal();
      root.style.overflow = "hidden";
    }));
    $$("dialog").forEach((d) => {
      d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
      d.addEventListener("close", () => { root.style.overflow = ""; });
    });
  };

  const initClock = () => {
    const el = $("#clock");
    const f = new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Abidjan", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const tick = () => { el.textContent = `${f.format(new Date())} GMT`; };
    tick();
    setInterval(tick, 1000);
  };

  /* ---------------------------------------------------------------- Formulaire */
  const initForm = () => {
    const form = $("#contact-form"), status = $("#form-status"), btn = $("button[type=submit]", form);
    const fields = $$("[required]", form);

    const check = (f) => {
      const v = f.value.trim();
      let msg = "";
      if (!v) msg = "Ce champ est requis.";
      else if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Saisissez une adresse valide, par exemple nom@domaine.com.";
      else if (f.minLength > 0 && v.length < f.minLength) msg = `Le message doit compter au moins ${f.minLength} caractères.`;
      f.setAttribute("aria-invalid", !!msg);
      document.getElementById(f.getAttribute("aria-describedby")).textContent = msg;
      return !msg;
    };
    fields.forEach((f) => {
      f.addEventListener("blur", () => { if (f.value) check(f); });
      f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); });
    });

    const say = (kind, text) => { status.className = `form-status ${kind}`; status.textContent = text; };

    /** Sans service d'envoi, on ne prétend jamais que le message est parti. */
    const offerAlternative = (intro, data) => {
      const text = `${data.message}\n\n${data.name}\n${data.email}`;
      say("ko", `${intro} `);
      const b = document.createElement("button");
      b.type = "button";
      if (cfg.email) {
        b.textContent = "Ouvrir dans votre messagerie";
        b.onclick = () => { location.href = `mailto:${cfg.email}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(text)}`; };
      } else {
        b.textContent = "Copier votre message";
        b.onclick = async () => {
          try { await navigator.clipboard.writeText(`${data.subject}\n\n${text}`); b.textContent = "Message copié"; }
          catch { $("#f-message").select(); b.textContent = "Message sélectionné, copiez-le"; }
        };
      }
      status.append(b);
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const bad = fields.filter((f) => !check(f));
      if (bad.length) { bad[0].focus(); say("ko", "Vérifiez les champs signalés."); return; }
      const data = Object.fromEntries(new FormData(form));
      if (data._gotcha) return;
      delete data._gotcha;
      const { endpoint, extra } = cfg.form || {};
      if (!endpoint) { offerAlternative("L'envoi en ligne n'est pas disponible pour le moment. Votre message n'a pas été envoyé.", data); return; }

      const label = $("span", btn);
      btn.disabled = true;
      label.textContent = "Envoi en cours";
      say("", "");
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 15000);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ ...extra, ...data }),
          signal: ctl.signal
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || body.success === false) throw new Error(String(res.status));
        form.reset();
        fields.forEach((f) => f.removeAttribute("aria-invalid"));
        say("ok", "Message envoyé. Merci, je vous répondrai dès que possible.");
      } catch {
        offerAlternative("L'envoi a échoué. Votre message n'a pas été transmis et reste dans le formulaire.", data);
      } finally {
        clearTimeout(timer);
        btn.disabled = false;
        label.textContent = "Envoyer";
      }
    });
  };

  /* ---------------------------------------------------------------- Chargement */
  const loadScript = (src) => new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = ko;
    document.head.append(s);
  });

  const boot = async () => {
    const bar = $(".loader-track i");
    let n = 0;
    const steps = [
      document.fonts ? document.fonts.ready : null,
      loadScript("js/globe-data.js"),
      loadScript("js/vendor/three.custom.min.js")
    ].map((p) => Promise.resolve(p).catch(() => {}).then(() => bar.style.setProperty("--load", ++n / 4)));
    const ready = Promise.all(steps)
      .then(() => loadScript("js/globe.js"))
      .catch(() => {})
      .then(() => bar.style.setProperty("--load", 1));
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // Au moins le temps de lire le monogramme, jamais plus de 3,5 s sur réseau lent.
    await Promise.race([Promise.all([ready, wait(HBH.reduced ? 0 : 1100)]), wait(3500)]);
    root.classList.remove("is-loading");
    HBH.started = true;
    document.dispatchEvent(new Event("hbh:start"));
  };

  applyConfig();
  initNav();
  initFilters();
  initFold();
  initSheets();
  initClock();
  initForm();
  boot();
})();
