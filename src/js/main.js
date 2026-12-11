// FOUCAULT — interacción y narrativa visual (adaptado al proyecto EDO)
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const R = window.RESULTS, D = window.DATA;
const g = 9.81, MU = Math.tan(21 * Math.PI / 180), M0 = 0.002;
const accel = (deg, mu = MU) => { const t = deg * Math.PI / 180; return g * (Math.sin(t) - mu * Math.cos(t)); };
const model = (m, b, A) => { const k = b / m, vT = A / k; return { k, vT, tau: 1 / k, v: t => vT * (1 - Math.exp(-k * t)), x: t => vT * t - vT / k * (1 - Math.exp(-k * t)) }; };
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const fmt = (x, d = 3) => Number(x).toFixed(d);

/* ---------- navegación lateral y entradas ---------- */
const navLinks = $$(".nav-link"), sections = $$("main .scene");
const navObs = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) navLinks.forEach(l => l.classList.toggle("active", l.getAttribute("href") === `#${e.target.id}`));
}), { threshold: 0.42 });
sections.forEach(s => navObs.observe(s));

if (window.gsap && window.ScrollTrigger && !reduceMotion) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.utils.toArray(".reveal").forEach((el, i) => gsap.fromTo(el, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .85, delay: i * .06, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
  gsap.fromTo(".magnetic-photo", { scale: 1.45, xPercent: -5 }, { scale: 1.08, xPercent: 4, ease: "none", scrollTrigger: { trigger: "#magnetismo", start: "top bottom", end: "bottom top", scrub: 1 } });
  gsap.fromTo(".field-svg", { rotate: -18, scale: .8 }, { rotate: 18, scale: 1.08, ease: "none", scrollTrigger: { trigger: "#magnetismo", start: "top bottom", end: "bottom top", scrub: 1 } });
}

/* ---------- KaTeX ---------- */
function math() { if (!window.katex) return; $$(".m").forEach(el => { try { katex.render(el.textContent, el, { throwOnError: false }); el.classList.remove("m"); el.classList.add("mk"); } catch (e) {} }); }
math(); addEventListener("load", math);
$("#mu-chip").textContent = "μk = " + fmt(MU, 3);

/* ---------- pasos de la EDO ---------- */
$$("[data-step]").forEach(b => b.addEventListener("click", () => {
  $$("[data-step]").forEach(x => x.classList.toggle("on", x === b));
  $$(".step-pane").forEach((p, i) => p.classList.toggle("on", i === +b.dataset.step));
}));

/* ---------- gráfica interactiva (SVG) ---------- */
const XC = { a: 45, v: "v", b: null, parts: false };
const svg = $("#xc"), NS = "http://www.w3.org/2000/svg", W = 760, H = 330, P = { l: 58, r: 16, t: 20, b: 40 };
const el = (n, at = {}, txt) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; };
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
function rmse(a, A, b, variable) {
  const d = D[a], md = model(M0, b, A), f = variable === "v" ? md.v : md.x, ys = variable === "v" ? d.v_exp_ms : d.x_exp_m;
  let s = 0, n = 0; d.t_s.forEach((t, i) => { if (variable === "v" && i === 0) return; s += (ys[i] - f(t)) ** 2; n++; }); return Math.sqrt(s / n);
}
function drawChart(animate = true) {
  const a = XC.a, d = D[a], A = accel(a), b = XC.b ?? R[a].b, md = model(M0, b, A), isV = XC.v === "v";
  const tmax = d.t_s[d.t_s.length - 1], ys = isV ? d.v_exp_ms : d.x_exp_m, f = isV ? md.v : md.x;
  const ymaxData = Math.max(...ys, f(tmax)) * 1.08, ymin = isV && XC.parts ? -md.vT * 1.08 : 0, ymax = ymaxData;
  const X = t => P.l + t / tmax * (W - P.l - P.r), Y = y => P.t + (H - P.t - P.b) * (1 - (y - ymin) / (ymax - ymin));
  svg.innerHTML = "";
  const grid = el("g", { class: "chart-grid" });
  const xs = nice(tmax / 5), yst = nice((ymax - ymin) / 5);
  for (let y = Math.ceil(ymin / yst) * yst; y <= ymax + 1e-9; y += yst) { grid.append(el("path", { d: `M${P.l} ${Y(y)}H${W - P.r}` })); svg.append(el("text", { x: P.l - 8, y: Y(y) + 4, "text-anchor": "end", class: "axis-t" }, +y.toFixed(4))); }
  for (let t = 0; t <= tmax + 1e-9; t += xs) { grid.append(el("path", { d: `M${X(t)} ${P.t}V${H - P.b}` })); svg.append(el("text", { x: X(t), y: H - P.b + 18, "text-anchor": "middle", class: "axis-t" }, +t.toFixed(2))); }
  svg.prepend(grid);
  svg.append(el("text", { x: P.l + (W - P.l - P.r) / 2, y: H - 6, "text-anchor": "middle", class: "axis-t" }, "t (s)"));
  const pts = el("g"); d.t_s.forEach((t, i) => pts.append(el("circle", { cx: X(t), cy: Y(ys[i]), r: 2.6, class: "pt" }))); svg.append(pts);
  const T = lin(0, tmax, 200);
  if (isV && XC.parts) {
    svg.append(el("path", { d: `M${X(0)} ${Y(md.vT)}H${X(tmax)}`, class: "line-p" }));
    svg.append(el("path", { d: T.map((t, i) => (i ? "L" : "M") + X(t) + " " + Y(-md.vT * Math.exp(-md.k * t))).join(""), class: "line-h" }));
  }
  const path = el("path", { d: T.map((t, i) => (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(f(t)).toFixed(1)).join(""), class: "chart-line" });
  svg.append(path);
  if (animate && !reduceMotion) { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.16,1,.3,1)"; path.style.strokeDashoffset = 0; }
  // interacción
  const vl = el("path", { class: "vline", d: "", opacity: 0 }), dot = el("circle", { r: 6, class: "hit", opacity: 0 }), dot2 = el("circle", { r: 4.5, fill: "#171717", opacity: 0 });
  svg.append(vl, dot2, dot);
  const hit = el("rect", { x: P.l, y: P.t, width: W - P.l - P.r, height: H - P.t - P.b, fill: "transparent" }); svg.append(hit);
  const tip = $("#chart-tooltip"), unit = isV ? "m/s" : "m";
  const move = ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W, t = Math.max(0, Math.min(tmax, (px - P.l) / (W - P.l - P.r) * tmax));
    let i = 0, best = 1e9; d.t_s.forEach((tt, k) => { const dd = Math.abs(tt - t); if (dd < best) { best = dd; i = k; } });
    const tt = d.t_s[i]; vl.setAttribute("d", `M${X(tt)} ${P.t}V${H - P.b}`); vl.setAttribute("opacity", 1);
    dot.setAttribute("cx", X(tt)); dot.setAttribute("cy", Y(f(tt))); dot.setAttribute("opacity", 1);
    dot2.setAttribute("cx", X(tt)); dot2.setAttribute("cy", Y(ys[i])); dot2.setAttribute("opacity", 1);
    tip.textContent = `t = ${fmt(tt, 3)} s · Tracker ${fmt(ys[i], 4)} ${unit} · Modelo ${fmt(f(tt), 4)} ${unit} · diferencia ${fmt(ys[i] - f(tt), 4)}`;
  };
  hit.addEventListener("pointermove", move); hit.addEventListener("pointerdown", move);
  hit.addEventListener("pointerleave", () => { [vl, dot, dot2].forEach(e => e.setAttribute("opacity", 0)); tip.textContent = "Pasa el cursor sobre la gráfica"; });
  // textos
  $("#xc-title").textContent = `${isV ? "Velocidad" : "Posición"} a ${a}°`; $("#xc-unit").textContent = unit;
  $("#ro-vt").textContent = fmt(md.vT, 3) + " m/s"; $("#ro-tau").textContent = fmt(md.tau * 1000, 0) + " ms"; $("#ro-b").textContent = fmt(b, 4);
  $("#ro-rmse").textContent = fmt(rmse(a, A, b, XC.v), 3) + " " + unit; $("#xc-bo").textContent = fmt(b, 4) + " kg/s"; $("#xc-b").value = b;
}
$$("[data-xa]").forEach(btn => btn.addEventListener("click", () => { XC.a = +btn.dataset.xa; XC.b = null; $$("[data-xa]").forEach(x => x.classList.toggle("on", x === btn)); drawChart(); }));
$$("[data-xv]").forEach(btn => btn.addEventListener("click", () => { XC.v = btn.dataset.xv; $$("[data-xv]").forEach(x => x.classList.toggle("on", x === btn)); drawChart(); }));
$("#xc-b").addEventListener("input", e => { XC.b = +e.target.value; drawChart(false); });
$("#xc-reset").addEventListener("click", () => { XC.b = null; drawChart(); });
$("#xc-parts").addEventListener("change", e => { XC.parts = e.target.checked; drawChart(false); });
let drawn = false;
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { drawChart(); drawn = true; o.disconnect(); } }, { threshold: .2 }).observe($("#experimento"));
drawChart(false);

/* ---------- tarjetas de resultados + barras de b ---------- */
$("#res-cards").innerHTML = [31, 45, 60].map((a, i) => { const r = R[a]; return `<article class="application-card" tabindex="0" data-go="${a}" role="button" aria-label="Ver la gráfica a ${a} grados"><span>0${i + 1}</span><div class="big-deg">${a}°</div><h3>v<sub>T</sub> = ${fmt(r.vT, 3)} m/s</h3><dl><dt>b</dt><dd>${fmt(r.b, 4)} ± ${fmt(r.ub, 4)} kg/s</dd><dt>τ</dt><dd>${fmt(r.tau * 1000, 0)} ms</dd><dt>R² de x(t)</dt><dd>${fmt(r.r2, 2)}</dd><dt>fps</dt><dd>≈ ${fmt(r.fps, 0)}</dd></dl><span class="card-go">Ver en la gráfica →</span></article>`; }).join("");
$$("#res-cards [data-go]").forEach(c => { const go = () => { XC.a = +c.dataset.go; XC.b = null; $$("[data-xa]").forEach(x => x.classList.toggle("on", +x.dataset.xa === XC.a)); drawChart(); $("#experimento").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }; c.addEventListener("click", go); c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }); });
function drawBars() {
  const s = $("#bc"), bs = [31, 45, 60].map(a => R[a].b), us = [31, 45, 60].map(a => R[a].ub), mean = R.summary.b_mean;
  const top = Math.max(...bs.map((b, i) => b + us[i])) * 1.25, Hh = 300, bt = Hh - 40, ht = bt - 20, l = 70, bw = 110, gap = (760 - l - 20 - bw * 3) / 4;
  const Y = v => bt - v / top * ht; s.innerHTML = "";
  for (let i = 0; i <= 4; i++) { const v = top * i / 4; s.append(el("path", { d: `M${l} ${Y(v)}H740`, stroke: "#e9e5de" }), el("text", { x: l - 8, y: Y(v) + 4, "text-anchor": "end", class: "axis-t" }, fmt(v, 3))); }
  const tip = $("#chart-tooltip");
  bs.forEach((b, i) => {
    const x = l + gap + i * (bw + gap), cx = x + bw / 2;
    const r = el("rect", { x, y: Y(b), width: bw, height: bt - Y(b), rx: 8, fill: "#F36F0B", tabindex: 0, "aria-label": `b a ${[31, 45, 60][i]} grados: ${fmt(b, 4)} más menos ${fmt(us[i], 4)}` });
    s.append(r, el("path", { d: `M${cx} ${Y(b + us[i])}V${Y(b - us[i])}M${cx - 8} ${Y(b + us[i])}H${cx + 8}M${cx - 8} ${Y(b - us[i])}H${cx + 8}`, stroke: "#171717", "stroke-width": 2.5, fill: "none" }),
      el("text", { x: cx, y: Y(b + us[i]) - 8, "text-anchor": "middle", class: "axis-t", style: "font-weight:600;fill:#171717" }, fmt(b, 4)), el("text", { x: cx, y: bt + 22, "text-anchor": "middle", class: "axis-t" }, [31, 45, 60][i] + "°"));
  });
  s.append(el("path", { d: `M${l} ${Y(mean)}H740`, stroke: "#171717", "stroke-dasharray": "6 5", "stroke-width": 2 }), el("text", { x: l + 6, y: 12, class: "axis-t" }, "- - promedio ponderado " + fmt(mean, 4)));
  const z = (bs[2] - bs[0]) / Math.hypot(us[0], us[2]);
  $("#b-note").innerHTML = `Si b fuera constante, las tres barras coincidirían dentro de su barra de error. Entre 31° y 60° la diferencia es de <b>${fmt(z, 1)} σ</b> y χ² = ${fmt(R.summary.chi2, 1)} con 2 grados de libertad (p ≈ 0.04): hay una <b>tendencia</b>, pero con una sola corrida por ángulo no es concluyente.`;
}
drawBars();

/* ---------- 3D: imán bajando por el plano (Three.js) ---------- */
async function initThree() {
  const stage = $("#three-stage"); if (!stage) return;
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, stage.clientWidth / stage.clientHeight, .1, 100);
    camera.position.set(1.9, 1.2, 5.0); camera.lookAt(0, -.1, 0);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8)); renderer.setSize(stage.clientWidth, stage.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace; stage.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 2.2));
    const key = new THREE.DirectionalLight(0xffd4ad, 3.2); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.PointLight(0xf36f0b, 35, 16); rim.position.set(-3, 1, -2); scene.add(rim);
    const world = new THREE.Group(); scene.add(world);
    const L = 3.6, ramp = new THREE.Group(); world.add(ramp);
    const metal = new THREE.MeshStandardMaterial({ color: 0xb7b4ae, metalness: .92, roughness: .24 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xf36f0b, metalness: .8, roughness: .2, emissive: 0x3a1200 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x393633, metalness: .8, roughness: .3 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(L, .09, 1.05), metal); rail.position.y = -.045; ramp.add(rail);
    [.5, -.5].forEach(z => { const e = new THREE.Mesh(new THREE.BoxGeometry(L, .014, .05), copper); e.position.set(0, .006, z); ramp.add(e); });
    for (let i = 0; i <= 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.018, .006, 1), new THREE.MeshBasicMaterial({ color: i % 4 ? 0x6f6a63 : 0xf36f0b })); t.position.set(-L / 2 + .2 + i * (L - .4) / 4, .005, 0); ramp.add(t); }
    const magnet = new THREE.Group(); ramp.add(magnet);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .22, 64), dark); magnet.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.172, .172, .04, 64), copper); cap.position.y = .11; magnet.add(cap);
    const rings = [[.3, .015, -.25], [.38, .01, .35]].map(([r, t, tilt]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 100), copper); m.rotation.x = Math.PI / 2 + tilt; m.position.y = .03; magnet.add(m); return m; });
    const eddies = [0, 1, 2].map(i => { const e = new THREE.Mesh(new THREE.TorusGeometry(.28 + i * .2, .012, 8, 80), new THREE.MeshBasicMaterial({ color: 0xf36f0b, transparent: true, opacity: .5 })); e.rotation.x = Math.PI / 2; e.position.y = .012; ramp.add(e); return e; });
    const st = { a: 45, t: 0, hold: 0 }; let md, tEnd;
    const setA = a => { st.a = a; const th = a * Math.PI / 180; ramp.rotation.z = -th; ramp.position.set(-.1, (L / 2) * Math.sin(th) - 1.1, 0);
      md = model(M0, R[a].b, accel(a)); let lo = 0, hi = 20; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; md.x(mid) < 1 ? lo = mid : hi = mid; } tEnd = hi; st.t = 0; st.hold = 0; };
    setA(45);
    $$("[data-a3]").forEach(b => b.addEventListener("click", () => { $$("[data-a3]").forEach(x => x.classList.toggle("on", x === b)); setA(+b.dataset.a3); }));
    let dragging = false, lx = 0, ly = 0, rotY = -.35, rotX = 0;
    const cv = renderer.domElement; cv.style.touchAction = "pan-y";
    cv.addEventListener("pointerdown", e => { dragging = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointerup", () => dragging = false);
    cv.addEventListener("pointermove", e => { if (!dragging) return; rotY += (e.clientX - lx) * .008; rotX = Math.max(-.5, Math.min(.5, rotX + (e.clientY - ly) * .004)); lx = e.clientX; ly = e.clientY; });
    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); };
    new ResizeObserver(resize).observe(stage);
    let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(stage);
    const clock = new THREE.Clock(), hT = $("#h-t"), hV = $("#h-v"), hX = $("#h-x");
    function frame() {
      requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), .05), T = clock.elapsedTime; if (!vis) return;
      if (!reduceMotion) { if (st.hold > 0) { st.hold -= dt; if (st.hold <= 0) st.t = 0; } else { st.t += dt * .7; if (st.t >= tEnd) { st.t = tEnd; st.hold = 1.2; } } } else st.t = tEnd * .6;
      const t = st.t, x = md.x(t), v = md.v(t), f = v / md.vT;
      magnet.position.set(-L / 2 + .2 + Math.min(x, 1) * (L - .4), .12, 0);
      rings.forEach((r, i) => r.rotation.z += dt * (1.5 + f * 9) * (i ? -1 : 1)); copper.emissiveIntensity = .2 + f * 1.1;
      eddies.forEach((e, i) => { e.position.x = magnet.position.x - i * .12 * f; const s = 1 + (.1 + f * .5) * Math.sin(T * 6 - i * 1.2) * .2 + i * .08 * f; e.scale.set(s, s, s); e.material.opacity = (.6 - i * .16) * (.25 + .75 * f); });
      world.rotation.y += (rotY - world.rotation.y) * .1; world.rotation.x += (rotX - world.rotation.x) * .1;
      hT.textContent = t.toFixed(2) + " s"; hV.textContent = v.toFixed(3) + " m/s"; hX.textContent = Math.min(x, 1).toFixed(3) + " m";
      renderer.render(scene, camera);
    }
    frame();
  } catch (err) { stage.innerHTML = '<div style="color:#f4f2ed;padding:2rem;font:12px monospace">La simulación 3D requiere WebGL y conexión para cargar Three.js.</div>'; }
}
initThree();
