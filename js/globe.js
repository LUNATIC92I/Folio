/**
 * globe.js | Globe 3D du hero (Three.js) : continents réels en points, arcs réseau,
 * balayage radar et anneaux de télémétrie. Repli en Canvas 2D sans WebGL.
 */
(() => {
  "use strict";
  const { $, loop, fit, reduced, lite } = window.HBH;
  const box = $("#globe"), canvas = $("#globe-canvas");
  if (!window.HBH_LAND) return;

  const raw = Uint8Array.from(atob(window.HBH_LAND), (c) => c.charCodeAt(0));
  const land = new Int16Array(raw.buffer);
  const RAD = Math.PI / 180;
  const pos = (lat, lon, r = 1) => [r * Math.cos(lat * RAD) * Math.sin(lon * RAD), r * Math.sin(lat * RAD), r * Math.cos(lat * RAD) * Math.cos(lon * RAD)];
  const CITY = { abj: [5.36, -4.01], ndj: [12.13, 15.06], par: [48.86, 2.35], lon: [51.5, -0.12], nyc: [40.71, -74], jnb: [-26.2, 28.05], nbo: [-1.29, 36.82], dxb: [25.2, 55.27], sin: [1.35, 103.82], tun: [36.8, 10.18], sao: [-23.55, -46.63], tyo: [35.68, 139.69] };
  const LINKS = [["ndj", "abj"], ["abj", "par"], ["abj", "tun"], ["abj", "nyc"], ["abj", "jnb"], ["abj", "sao"], ["ndj", "nbo"], ["par", "dxb"], ["nbo", "sin"], ["lon", "nyc"], ["dxb", "tyo"], ["sin", "tyo"]];

  /* Rotation commune : départ centré entre Abidjan et N'Djamena, glisser pour tourner. */
  const view = { yaw: -12 * RAD, pitch: 9 * RAD, vel: 0, drag: null, born: reduced ? -9 : Infinity };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (window.HBH.fine && !reduced) addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let redraw = () => {};
  box.addEventListener("pointerdown", (e) => { view.drag = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); });
  box.addEventListener("pointermove", (e) => {
    if (!view.drag) return;
    const dx = e.clientX - view.drag[0], dy = e.clientY - view.drag[1];
    view.vel = dx * 0.005;
    view.yaw += view.vel;
    if (e.pointerType === "mouse") view.pitch = Math.max(-0.7, Math.min(0.9, view.pitch + dy * 0.004));
    view.drag = [e.clientX, e.clientY];
    if (reduced) redraw();
  });
  ["pointerup", "pointercancel"].forEach((n) => box.addEventListener(n, () => { view.drag = null; }));
  const spin = (dt) => {
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;
    if (view.drag) return;
    view.yaw += view.vel;
    view.vel *= 0.94;
    // Ralentit quand l'Afrique fait face, accélère sur le Pacifique.
    view.yaw += dt * (0.035 + 0.2 * (1 - Math.cos(view.yaw + 8 * RAD)) / 2);
  };

  const labels = [["abj", $("#city-abj")], ["ndj", $("#city-ndj")]];
  /** Place une étiquette ; elle s'efface quand la ville passe derrière l'horizon. */
  const place = (el, x, y, front, k) => {
    el.style.transform = k === "abj" ? `translate(${x}px, ${y + 14}px) translateX(-100%)` : `translate(${x + 12}px, ${y - 32}px)`;
    el.style.opacity = front ? 1 : 0;
  };

  /* ------------------------------------------------- Repli Canvas 2D */
  const fallback = () => {
    redraw = loop(canvas, (t, dt) => {
      spin(dt);
      const { ctx, w, h } = fit(canvas, 1.5);
      const R = Math.min(w, h) * 0.38, cx = w / 2, cy = h / 2;
      const cyaw = Math.cos(view.yaw), syaw = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
      const proj = ([x, y, z]) => {
        const X = x * cyaw + z * syaw, Z = z * cyaw - x * syaw;
        return [cx + X * R, cy - (y * cp - Z * sp) * R, y * sp + Z * cp];
      };
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.4, 0, cx, cy, R);
      g.addColorStop(0, "#15284F");
      g.addColorStop(1, "#090F1D");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.284);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,212,255,.6)";
      ctx.stroke();
      ctx.fillStyle = "#5FB4FF";
      for (let i = 0; i < land.length; i += 2) {
        const p = proj(pos(land[i] / 100, land[i + 1] / 100));
        if (p[2] < 0) continue;
        ctx.globalAlpha = 0.25 + p[2] * 0.75;
        ctx.fillRect(p[0], p[1], 1.8, 1.8);
      }
      ctx.globalAlpha = 1;
      for (const [k, el] of labels) { const p = proj(pos(...CITY[k])); place(el, p[0], p[1], p[2] > 0.15, k); }
    }, 30);
  };

  const T = window.THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: "high-performance" }); }
  catch { fallback(); return; }

  /* ------------------------------------------------- Scène */
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 20);
  const tilt = new T.Group(), globe = new T.Group();
  tilt.add(globe);
  scene.add(tilt);
  const time = { value: 0 }, dpr = { value: 1 }, sweep = { value: 0 };
  const light = { value: new T.Vector3(-0.6, 0.6, 0.55) };
  const shock = { value: new T.Vector3(0, 0, 1) }, shockT = { value: 99 };
  const glow = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

  // Corps opaque : masque la face arrière et capte une lumière rasante venue du haut à gauche.
  scene.add(new T.Mesh(new T.SphereGeometry(0.985, 64, 48), new T.ShaderMaterial({
    uniforms: { light },
    vertexShader: "varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 n;uniform vec3 light;void main(){float l=max(dot(n,normalize(light)),0.);float f=pow(1.-max(n.z,0.),2.6);gl_FragColor=vec4(vec3(.027,.043,.082)+vec3(.03,.10,.27)*l+vec3(.03,.36,.85)*f*(.35+l),1.);}"
  })));
  // Atmosphère
  const air = new T.Mesh(new T.SphereGeometry(1.22, 48, 32), new T.ShaderMaterial({
    ...glow, side: T.BackSide,
    vertexShader: "varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 n;void main(){float k=pow(clamp(-n.z*1.15,0.,1.),4.);float s=.55+.45*dot(n.xy,normalize(vec2(-.6,.7)));gl_FragColor=vec4(.06,.42,1.,k*s*.85);}"
  }));
  scene.add(air);

  // Continents. La lumière du radar parcourt les points avec une traîne.
  const n = land.length / 2, P = new Float32Array(n * 3), S = new Float32Array(n);
  for (let i = 0; i < n; i++) { P.set(pos(land[2 * i] / 100, land[2 * i + 1] / 100), i * 3); S[i] = Math.random(); }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(P, 3));
  geo.setAttribute("seed", new T.BufferAttribute(S, 1));
  globe.add(new T.Points(geo, new T.ShaderMaterial({
    ...glow, uniforms: { time, dpr, sweep, shock, shockT },
    vertexShader: `attribute float seed;uniform float time,dpr,sweep,shockT;uniform vec3 shock;varying float a;varying vec3 c;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 v=viewMatrix*w;vec3 nn=normalize(normalMatrix*position);
      float f=max(nn.z,0.);float d=mod(sweep-atan(w.z,w.x),6.28318);float s=exp(-d*1.9);
      float tw=step(.965,seed)*(.5+.5*sin(time*2.+seed*400.));
      float q=(acos(clamp(dot(normalize(w.xyz),shock),-1.,1.))-shockT*1.25)*9.;s+=exp(-q*q)*1.8*exp(-shockT*.9);
      a=(.45+.55*f)*(1.+s*.9);c=mix(vec3(.30,.60,1.),vec3(.30,.90,1.),clamp(s+tw,0.,1.));
      gl_PointSize=dpr*(3.1+s*1.1+tw*1.8)*(5./-v.z)*.8;gl_Position=projectionMatrix*v;}`,
    fragmentShader: "varying float a;varying vec3 c;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(c,a*smoothstep(.5,.3,r));}"
  })));

  // Disque radar incliné autour du globe : cercles, graduations et faisceau.
  const radar = new T.Mesh(new T.RingGeometry(1.14, 1.72, 160, 1), new T.ShaderMaterial({
    ...glow, side: T.DoubleSide, uniforms: { sweep },
    vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 p;uniform float sweep;
      float ring(float r,float at,float w){return smoothstep(w,0.,abs(r-at));}
      void main(){float r=length(p),a=atan(-p.y,p.x),d=mod(sweep-a,6.28318);
      float beam=exp(-d*2.6)*.42+smoothstep(.02,0.,d)*.7;
      float g=ring(r,1.16,.004)*.7+ring(r,1.42,.004)*.35+ring(r,1.70,.005)*.8;
      float tick=step(.90,cos(a*72.))*step(1.655,r)*.55+step(.985,cos(a*12.))*step(1.60,r)*.7;
      float k=beam*.55+g*(.35+beam)+tick*(.3+beam);
      gl_FragColor=vec4(mix(vec3(.10,.42,1.),vec3(0.,.83,1.),clamp(beam*2.,0.,1.)),k);}`
  }));
  radar.rotation.x = -Math.PI / 2;
  const plane = new T.Group();
  plane.add(radar);
  plane.rotation.set(0.3, 0, -0.24);
  scene.add(plane);

  // Arcs réseau : un flux lumineux circule sur chaque liaison.
  const tubes = lite ? LINKS.slice(0, 8) : LINKS;
  tubes.forEach(([a, b], i) => {
    const A = new T.Vector3(...pos(...CITY[a])), B = new T.Vector3(...pos(...CITY[b])), d = A.distanceTo(B);
    const M = A.clone().add(B).normalize().multiplyScalar(1 + d * 0.55);
    const own = i === 0;
    globe.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(A, M, B), 48, own ? 0.0062 : 0.0032, 5), new T.ShaderMaterial({
      ...glow, uniforms: { time, o: { value: i * 0.37 }, c: { value: new T.Color(own ? "#A28DFF" : "#2F8BFF") }, base: { value: own ? 0.75 : 0.26 } },
      vertexShader: "varying float t;void main(){t=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying float t;uniform float time,o,base;uniform vec3 c;void main(){float h=fract(time*.22+o)*1.5-.2;float p=smoothstep(.28,0.,h-t)*step(t,h);gl_FragColor=vec4(mix(c,vec3(.75,.97,1.),p),base+p*.9);}"
    })));
  });

  // Villes
  const pulses = [];
  Object.entries(CITY).forEach(([k, ll]) => {
    const main = k === "abj" || k === "ndj", col = k === "ndj" ? "#B3A3FF" : "#7DEBFF";
    const g = new T.Group();
    g.position.set(...pos(...ll, 1.004));
    g.lookAt(g.position.clone().multiplyScalar(2));
    g.add(new T.Mesh(new T.RingGeometry(0, main ? 0.017 : 0.009, 20), new T.MeshBasicMaterial({ color: col })));
    if (main) {
      const r = new T.Mesh(new T.RingGeometry(0.026, 0.031, 40), new T.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
      g.add(r);
      pulses.push(r);
    }
    globe.add(g);
  });

  // Un appui sur le globe émet une onde depuis le point touché.
  const q = new T.Vector3();
  box.addEventListener("pointerdown", (e) => {
    if (reduced) return;
    const r = box.getBoundingClientRect();
    q.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
    const o = cam.position.clone().sub(scene.position), b = o.dot(q), disc = b * b - o.dot(o) + 1;
    if (disc < 0) return;
    shock.value.copy(o).addScaledVector(q, -b - Math.sqrt(disc)).normalize();
    shockT.value = 0;
  });
  document.addEventListener("hbh:start", () => { if (!reduced) view.born = performance.now() / 1000; });

  // Termes techniques en orbite sur le disque radar
  const orbs = window.HBH.$$(".orb", box);

  /* ------------------------------------------------- Rendu */
  const v = new T.Vector3();
  let W = 0, H = 0;
  const size = () => {
    W = box.clientWidth; H = box.clientHeight;
    if (!W || !H) return;
    const ratio = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2, window.HBH.quality < 0.6 ? 1 : 2);
    dpr.value = ratio * Math.max(1, Math.min(H / 850, 3)); // points proportionnels au globe sur grand écran
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    // Le disque radar (rayon 1.72) doit tenir en largeur ; le globe occupe la hauteur.
    cam.position.z = Math.max(4.75, 6.1 / cam.aspect);
    cam.updateProjectionMatrix();
  };
  const frame = (t, dt) => {
    spin(dt);
    time.value = t;
    sweep.value = (t * 0.75) % 6.28318;
    shockT.value += dt;
    // Arrivée : le globe ralentit d'un tour rapide jusqu'à l'Afrique.
    const k0 = view.born === Infinity ? 0 : Math.min((performance.now() / 1000 - view.born) / 2.6, 1), late = (1 - k0) ** 4;
    globe.rotation.y = view.yaw - late * 4.2 + mouse.sx * 0.22;
    tilt.rotation.x = view.pitch + mouse.sy * 0.16;
    light.value.set(-0.6 + mouse.sx * 2.6, 0.6 - mouse.sy * 2.4, 0.55);
    plane.rotation.set(0.3 + mouse.sy * 0.12, 0, -0.24 + mouse.sx * 0.1);
    plane.scale.setScalar(1 - late * 0.45);
    scene.position.x = mouse.sx * 0.1;
    scene.position.y = reduced ? 0 : Math.min(scrollY / innerHeight, 1) * 0.28;
    pulses.forEach((p, i) => { const k = (t * 0.5 + i * 0.5) % 1; p.scale.setScalar(1 + k * 2.4); p.material.opacity = 1 - k; });
    renderer.render(scene, cam);
    for (const [k, el] of labels) {
      v.set(...pos(...CITY[k])).applyMatrix4(globe.matrixWorld);
      const front = v.z - scene.position.z > 0.35;
      v.project(cam);
      place(el, (v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, front && k0 === 1, k);
    }
    orbs.forEach((el, i) => {
      const a = t * 0.1 + (i / orbs.length) * 6.28318;
      v.set(Math.cos(a) * 1.78, 0, Math.sin(a) * 1.78).applyMatrix4(plane.matrixWorld);
      const back = v.z < 0, hid = back && Math.hypot(v.x - scene.position.x, v.y - scene.position.y) < 1.1;
      v.project(cam);
      const x = (v.x * 0.5 + 0.5) * W, edge = innerWidth > 860 ? Math.max(0, Math.min((x / W - 0.2) * 9, 1)) : 1;
      el.style.transform = `translate(${x}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -50%) scale(${back ? 0.82 : 1})`;
      el.style.opacity = hid || k0 < 1 || x > W - 24 ? 0 : edge * (back ? 0.45 : 1);
    });
  };
  size();
  redraw = loop(canvas, frame, lite ? 40 : 60);
  document.addEventListener("hbh:quality", size);
  new ResizeObserver(() => { size(); frame(time.value || 2, 0); }).observe(box);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
})();
