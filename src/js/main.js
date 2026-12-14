// FOUCAULT — interacción y narrativa visual (adaptado al proyecto EDO)
import { initField, initInduccion, initForces, initCompare } from "./scenes.js";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const R = window.RESULTS, D = window.DATA;
const g = 9.81, MU = Math.tan(window.RESULTS.summary.thc * Math.PI / 180), M0 = 0.002;
const accel = (deg, mu = MU) => { const t = deg * Math.PI / 180; return g * (Math.sin(t) - mu * Math.cos(t)); };
const model = (m, b, A) => { const k = b / m, vT = A / k; return { k, vT, tau: 1 / k, v: t => vT * (1 - Math.exp(-k * t)), x: t => vT * t - vT / k * (1 - Math.exp(-k * t)) }; };
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const fmt = (x, d = 3) => Number(x).toFixed(d);
window.EDO = { R, D, model, accel, M0, MU, lin };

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
function setStep(i) { $$("[data-step]").forEach(x => x.classList.toggle("on", +x.dataset.step === i)); $$(".step-pane").forEach((p, k) => p.classList.toggle("on", k === i)); }
$$("[data-step]").forEach(b => b.addEventListener("click", () => setStep(+b.dataset.step)));

/* ---------- gráfica interactiva (SVG) ---------- */
const XC = { a: 45, v: "v", b: null, parts: false };
const svg = $("#xc"), NS = "http://www.w3.org/2000/svg", W = 760, H = 330, P = { l: 58, r: 16, t: 20, b: 40 };
const el = (n, at = {}, txt) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; return e; };
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
function rmse(a, A, b, variable) {
  const md = model(M0, b, A), f = variable === "v" ? md.v : md.x;
  let s = 0, n = 0; D[a].takes.forEach(d => { const ys = variable === "v" ? d.v_exp_ms : d.x_exp_m; d.t_s.forEach((t, i) => { s += (ys[i] - f(t)) ** 2; n++; }); }); return Math.sqrt(s / n);
}
function drawChart(animate = true) {
  const a = XC.a, d = D[a], A = accel(a), b = XC.b ?? R[a].b, md = model(M0, b, A), isV = XC.v === "v";
  const tmax = Math.max(...d.takes.map(q => q.t_s[q.t_s.length - 1])), ys = isV ? d.v_exp_ms : d.x_exp_m, f = isV ? md.v : md.x;
  const ymaxData = Math.max(...d.takes.flatMap(q => isV ? q.v_exp_ms : q.x_exp_m), f(tmax)) * 1.08, ymin = isV && XC.parts ? -md.vT * 1.08 : 0, ymax = ymaxData;
  const X = t => P.l + t / tmax * (W - P.l - P.r), Y = y => P.t + (H - P.t - P.b) * (1 - (y - ymin) / (ymax - ymin));
  svg.innerHTML = "";
  const grid = el("g", { class: "chart-grid" });
  const xs = nice(tmax / 5), yst = nice((ymax - ymin) / 5);
  for (let y = Math.ceil(ymin / yst) * yst; y <= ymax + 1e-9; y += yst) { grid.append(el("path", { d: `M${P.l} ${Y(y)}H${W - P.r}` })); svg.append(el("text", { x: P.l - 8, y: Y(y) + 4, "text-anchor": "end", class: "axis-t" }, +y.toFixed(4))); }
  for (let t = 0; t <= tmax + 1e-9; t += xs) { grid.append(el("path", { d: `M${X(t)} ${P.t}V${H - P.b}` })); svg.append(el("text", { x: X(t), y: H - P.b + 18, "text-anchor": "middle", class: "axis-t" }, +t.toFixed(2))); }
  svg.prepend(grid);
  svg.append(el("text", { x: P.l + (W - P.l - P.r) / 2, y: H - 6, "text-anchor": "middle", class: "axis-t" }, "t (s)"));
  const pts = el("g"); d.takes.forEach((q, k) => { const qy = isV ? q.v_exp_ms : q.x_exp_m; q.t_s.forEach((t, i) => pts.append(el("circle", { cx: X(t), cy: Y(qy[i]), r: 2.2, class: "pt", opacity: 1 - k * .3 }))); }); svg.append(pts);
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
    tip.textContent = `t = ${fmt(tt, 3)} s · toma ${d.id} ${fmt(ys[i], 4)} ${unit} · Modelo ${fmt(f(tt), 4)} ${unit} · diferencia ${fmt(ys[i] - f(tt), 4)}`;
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
function setChart(a, v, o = {}) {
  XC.a = a; XC.v = v; XC.b = null; XC.parts = !!o.parts; $("#xc-parts").checked = XC.parts;
  $$("[data-xa]").forEach(x => x.classList.toggle("on", +x.dataset.xa === a)); $$("[data-xv]").forEach(x => x.classList.toggle("on", x.dataset.xv === v));
  drawChart(); if (o.sweep) sweepB();
}
let sweepId = 0;
function sweepB() { // mueve b solo para que se vea cómo cambia el ajuste
  const id = ++sweepId, b0 = R[XC.a].b, T0 = performance.now(); let last = 0;
  (function f(now) { if (id !== sweepId) return; const p = (now - T0) / 6000; if (p >= 1) { XC.b = null; drawChart(false); return; }
    if (now - last > 60) { last = now; XC.b = b0 * (1 + .6 * Math.sin(p * Math.PI * 2)); drawChart(false); } requestAnimationFrame(f); })(T0);
}
$$("[data-xa],[data-xv],#xc-b,#xc-reset,#xc-parts").forEach(e => e.addEventListener("pointerdown", () => sweepId++));
let drawn = false;
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { drawChart(); drawn = true; o.disconnect(); } }, { threshold: .2 }).observe($("#experimento"));
drawChart(false);

/* ---------- tarjetas de resultados + barras de b ---------- */
$("#res-cards").innerHTML = [30, 45, 60].map((a, i) => { const r = R[a]; return `<article class="application-card" tabindex="0" data-go="${a}" role="button" aria-label="Ver la gráfica a ${a} grados"><span>0${i + 1}</span><div class="big-deg">${a}°</div><h3>v<sub>T</sub> = ${fmt(r.vT, 3)} m/s</h3><dl><dt>b</dt><dd>${fmt(r.b, 4)} ± ${fmt(r.ub, 4)} kg/s</dd><dt>τ</dt><dd>${fmt(r.tau * 1000, 0)} ms</dd><dt>R² de x(t)</dt><dd>${fmt(r.r2, 2)}</dd><dt>tomas</dt><dd>${r.n}</dd></dl><span class="card-go">Ver en la gráfica →</span></article>`; }).join("");
$$("#res-cards [data-go]").forEach(c => { const go = () => { XC.a = +c.dataset.go; XC.b = null; $$("[data-xa]").forEach(x => x.classList.toggle("on", +x.dataset.xa === XC.a)); drawChart(); $("#experimento").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }; c.addEventListener("click", go); c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }); });
function drawBars() {
  const s = $("#bc"), bs = [30, 45, 60].map(a => R[a].b), us = [30, 45, 60].map(a => R[a].ub), mean = R.summary.b_mean;
  const top = Math.max(...bs.map((b, i) => b + us[i])) * 1.25, Hh = 300, bt = Hh - 40, ht = bt - 20, l = 70, bw = 110, gap = (760 - l - 20 - bw * 3) / 4;
  const Y = v => bt - v / top * ht; s.innerHTML = "";
  for (let i = 0; i <= 4; i++) { const v = top * i / 4; s.append(el("path", { d: `M${l} ${Y(v)}H740`, stroke: "#e9e5de" }), el("text", { x: l - 8, y: Y(v) + 4, "text-anchor": "end", class: "axis-t" }, fmt(v, 3))); }
  const tip = $("#chart-tooltip");
  bs.forEach((b, i) => {
    const x = l + gap + i * (bw + gap), cx = x + bw / 2;
    const r = el("rect", { x, y: Y(b), width: bw, height: bt - Y(b), rx: 8, fill: "#F36F0B", tabindex: 0, "aria-label": `b a ${[30, 45, 60][i]} grados: ${fmt(b, 4)} más menos ${fmt(us[i], 4)}` });
    s.append(r, el("path", { d: `M${cx} ${Y(b + us[i])}V${Y(b - us[i])}M${cx - 8} ${Y(b + us[i])}H${cx + 8}M${cx - 8} ${Y(b - us[i])}H${cx + 8}`, stroke: "#171717", "stroke-width": 2.5, fill: "none" }),
      el("text", { x: cx, y: Y(b + us[i]) - 8, "text-anchor": "middle", class: "axis-t", style: "font-weight:600;fill:#171717" }, fmt(b, 4)), el("text", { x: cx, y: bt + 22, "text-anchor": "middle", class: "axis-t" }, [30, 45, 60][i] + "°"));
  });
  s.append(el("path", { d: `M${l} ${Y(mean)}H740`, stroke: "#171717", "stroke-dasharray": "6 5", "stroke-width": 2 }), el("text", { x: l + 6, y: 12, class: "axis-t" }, "- - promedio " + fmt(mean, 4)));
  const dev = Math.max(...bs.map(b => Math.abs(b - mean) / mean)) * 100;
  $("#b-note").innerHTML = `Con v<sub>T</sub> ajustada desde 0.5 s, los tres ángulos quedan a <b>${fmt(dev, 0)}%</b> o menos del promedio. Con solo los últimos 20 cm salen ${[30, 45, 60].map(a => fmt(R[a].bEnd, 3)).join(", ")} kg/s: a 45° y 60° la velocidad no se estabiliza.`;
}
drawBars();
function setHL(i) { $$("#res-cards .application-card").forEach((c, k) => c.classList.toggle("hl", k === i)); }



/* ---------- escenas 3D ---------- */
const run = (name, fn) => fn().catch(e => { console.warn("3D", name, e); });
let EDO3D = {}, FORCES = {};
const byId = id => document.getElementById(id);
function build3d() {
  run("campo", async () => { await initField(byId("field3d")); });
  run("induccion", async () => { EDO3D = await initInduccion(byId("three-stage"), { t: byId("h-t"), v: byId("h-v"), x: byId("h-x") }); $$("[data-a3]").forEach(b => b.addEventListener("click", () => EDO3D.setAngle(+b.dataset.a3))); });
  run("fuerzas", async () => {
    const f = n => byId("fl-" + n), mN = x => (x * 1000).toFixed(2) + " mN";
    FORCES = await initForces(byId("forces3d"), { angle: byId("fl-angle"), set: d => { f("peso").textContent = mN(d.peso); f("par").textContent = mN(d.par); f("nor").textContent = mN(d.nor); f("fr").textContent = mN(d.fr); f("br").textContent = mN(d.br); f("net").textContent = mN(d.net); byId("fl-v").textContent = d.v.toFixed(3); } });
  });
  run("comparar", async () => { await initCompare(byId("cmp3d")); });
}
build3d();

/* ---------- director: ciclos automáticos y modo presentación ---------- */
const idle = { t: 0 };
["pointerdown", "keydown", "wheel", "touchstart"].forEach(ev => addEventListener(ev, e => { if (!e.target.closest || !e.target.closest("#pres")) idle.t = Date.now(); }, { passive: true }));
const ANG = [30, 45, 60];
const CYC = {
  magnetismo: { n: 3, ms: 9000, fn: i => window.EDO_MEDIA?.(["video", "tracker", "campo"][i]) },
  video: { n: 3, ms: 14000, fn: i => window.EDO_PLAY?.([30, 45, 60][i]) },
  induccion: { n: 3, ms: 9000, fn: i => EDO3D.setAngle?.(ANG[i]) },
  fuerzas: { n: 3, ms: 10000, fn: i => FORCES.setAngle?.(ANG[i]) },
  modelo: { n: 5, ms: 8000, fn: setStep },
  experimento: { n: 6, ms: 8000, fn: i => [() => setChart(30, "v"), () => setChart(45, "v", { parts: true }), () => setChart(45, "v", { sweep: true }), () => setChart(45, "x"), () => setChart(60, "v"), () => setChart(60, "x")][i]() },
  resultados: { n: 3, ms: 4500, fn: setHL }
};
// Plan de la presentación (segundos por escena y quién habla). Editable.
const PLAN = [
  { id: "inicio", dur: 10, who: "Camila" }, { id: "magnetismo", dur: 45, who: "Camila" }, { id: "induccion", dur: 75, who: "Camila" },
  { id: "video", dur: 60, who: "Camila" }, { id: "fuerzas", dur: 60, who: "Miguel" }, { id: "modelo", dur: 125, who: "Miguel" }, { id: "experimento", dur: 120, who: "Villeda" },
  { id: "comparar", dur: 50, who: "Villeda" }, { id: "resultados", dur: 75, who: "Villeda" }, { id: "cierre", dur: 40, who: "Todos" }
];
let curId = "inicio";
sections.forEach(sec => new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) curId = e.target.id; }), { threshold: .5 }).observe(sec));
const free = {};
const PR = { on: false, paused: false, i: 0, start: 0, pausedAt: 0, last: -1 };
const ui = { box: byId("pres"), toggle: byId("pr-toggle"), info: byId("pr-info"), who: byId("pr-who"), step: byId("pr-step"), bar: byId("pr-bar"), prev: byId("pr-prev"), next: byId("pr-next"), stop: byId("pr-stop") };
const showUi = on => { [ui.info, ui.prev, ui.next, ui.stop].forEach(e => e.hidden = !on); ui.box.classList.toggle("on", on); ui.toggle.textContent = on ? (PR.paused ? "▶ Seguir" : "⏸ Pausar") : "▶ Presentar"; ui.toggle.setAttribute("aria-label", on ? (PR.paused ? "Reanudar" : "Pausar") : "Iniciar presentación automática"); if (!on) ui.bar.style.width = "0"; };
function goto(i) {
  if (i < 0) i = 0;
  if (i >= PLAN.length) { stopPres(); return; }
  PR.i = i; PR.start = Date.now(); PR.last = -1; PR.paused = false; showUi(true);
  const p = PLAN[i]; ui.who.textContent = "Habla: " + p.who; ui.step.textContent = `${i + 1} / ${PLAN.length} · ${p.id}`;
  byId(p.id).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
}
function startPres() { PR.on = true; goto(0); }
function stopPres() { PR.on = false; PR.paused = false; showUi(false); }
ui.toggle.addEventListener("click", () => { if (!PR.on) return startPres(); PR.paused = !PR.paused; if (PR.paused) PR.pausedAt = Date.now(); else PR.start += Date.now() - PR.pausedAt; showUi(true); });
ui.next.addEventListener("click", () => goto(PR.i + 1)); ui.prev.addEventListener("click", () => goto(PR.i - 1)); ui.stop.addEventListener("click", stopPres);
addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input,textarea,select")) return;
  if (e.key === "p" || e.key === "P") { PR.on ? stopPres() : startPres(); }
  else if (PR.on && e.key === " ") { e.preventDefault(); ui.toggle.click(); }
  else if (PR.on && e.key === "ArrowRight") goto(PR.i + 1); else if (PR.on && e.key === "ArrowLeft") goto(PR.i - 1);
  else if (PR.on && e.key === "Escape") stopPres();
});
setInterval(() => {
  const now = Date.now();
  if (PR.on) {
    if (PR.paused) return;
    const p = PLAN[PR.i], el = (now - PR.start) / 1000; ui.bar.style.width = Math.min(100, el / p.dur * 100) + "%";
    const c = CYC[p.id]; if (c && el > 1.2) { const k = Math.min(c.n - 1, Math.floor((el - 1.2) / ((p.dur - 1.2) / c.n))); if (k !== PR.last) { PR.last = k; c.fn(k); } }
    if (el >= p.dur) goto(PR.i + 1);
    return;
  }
  const c = CYC[curId]; if (!c || now - idle.t < 12000) return;
  const s = free[curId] || (free[curId] = { i: -1, next: 0 });
  if (now >= s.next) { s.i = (s.i + 1) % c.n; c.fn(s.i); s.next = now + c.ms; }
}, 250);
