// Escenas 3D del proyecto (Three.js). Cada init devuelve una pequeña API para el director de la presentación.
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
let threeP; const loadThree = () => (threeP ??= import(THREE_URL));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const E = () => window.EDO;

async function makeStage(el, { fov = 36, cam = [0, 1, 6], look = [0, 0, 0], sway = 0 } = {}) {
  const THREE = await loadThree();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; Object.assign(cv.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", touchAction: "pan-y", cursor: "grab" });
  el.appendChild(cv);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, .1, 100); camera.position.set(...cam);
  scene.add(new THREE.AmbientLight(0xffffff, 2.0));
  const key = new THREE.DirectionalLight(0xffd4ad, 3.2); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.PointLight(0xf36f0b, 35, 16); rim.position.set(-3, 1, -2); scene.add(rim);
  const world = new THREE.Group(); scene.add(world);
  const S = { THREE, scene, camera, renderer, world, el, look: new THREE.Vector3(...look), cbs: [], rotY: 0, rotX: 0, drag: false, vis: false, offset: new THREE.Vector3() };
  const resize = () => { const w = el.clientWidth || 300, h = el.clientHeight || 300; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); S.w = w; S.h = h; S.onResize?.(w, h); };
  new ResizeObserver(resize).observe(el); resize();
  new IntersectionObserver(e => S.vis = e[0].isIntersecting).observe(el);
  let lx = 0, ly = 0;
  cv.addEventListener("pointerdown", e => { S.drag = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
  const up = () => { S.drag = false; cv.style.cursor = "grab"; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("pointermove", e => { if (!S.drag) return; S.rotY += (e.clientX - lx) * .008; S.rotX = Math.max(-.6, Math.min(.6, S.rotX + (e.clientY - ly) * .004)); lx = e.clientX; ly = e.clientY; });
  S.onFrame = cb => S.cbs.push(cb);
  const clock = new THREE.Clock(); let T = 0;
  (function loop() {
    requestAnimationFrame(loop); const dt = Math.min(clock.getDelta(), .05); if (!S.vis) return; T += dt;
    S.cbs.forEach(cb => cb(dt, T));
    const sw = reduce || S.drag ? 0 : Math.sin(T * .22) * sway;
    world.rotation.y += (S.rotY + sw - world.rotation.y) * .08; world.rotation.x += (S.rotX - world.rotation.x) * .08;
    world.position.lerp(S.offset, .08);
    camera.lookAt(S.look); renderer.render(scene, camera);
  })();
  return S;
}
const mats = THREE => ({
  steel: new THREE.MeshStandardMaterial({ color: 0xb7b4ae, metalness: .92, roughness: .24 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xf36f0b, metalness: .8, roughness: .2, emissive: 0x3a1200 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x393633, metalness: .8, roughness: .3 }),
  cu2: new THREE.MeshStandardMaterial({ color: 0xb86a3c, metalness: .8, roughness: .3 })
});
function makeRamp(THREE, M, L = 3.6) {
  const ramp = new THREE.Group(), ticks = new THREE.Group(); ramp.add(ticks);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(L, .09, 1.05), M.steel); rail.position.y = -.045; ramp.add(rail);
  [.5, -.5].forEach(z => { const e = new THREE.Mesh(new THREE.BoxGeometry(L, .014, .05), M.copper); e.position.set(0, .006, z); ramp.add(e); });
  for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.016, .006, 1), new THREE.MeshBasicMaterial({ color: i % 4 ? 0x6f6a63 : 0xf36f0b })); t.position.set(-L / 2 + i * L / 12, .005, 0); ticks.add(t); }
  return { ramp, ticks, L };
}
function makeMagnet(THREE, M) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .22, 64), M.dark));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.172, .172, .04, 64), M.copper); cap.position.y = .11; g.add(cap);
  const rings = [[.3, .015, -.25], [.38, .01, .35]].map(([r, t, tilt]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 100), M.copper); m.rotation.x = Math.PI / 2 + tilt; m.position.y = .03; g.add(m); return m; });
  return { g, rings };
}
const solveEnd = md => { let lo = 0, hi = 20; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; md.x(m) < 1 ? lo = m : hi = m; } return hi; };

/* ---------- 1. Campo magnético 3D con partículas ---------- */
export async function initField(el) {
  const S = await makeStage(el, { fov: 34, cam: [0, .5, 4.6], sway: .5 }), { THREE } = S, M = mats(THREE);
  const mag = new THREE.Group(); S.world.add(mag);
  mag.add(new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .6, 64), M.steel));
  const n = new THREE.Mesh(new THREE.CylinderGeometry(.345, .345, .3, 64), M.copper); n.position.y = .15; mag.add(n);
  const Ls = [.8, 1.1, 1.5, 2.0], phis = 12, lines = [];
  const pts = (L, phi) => { const th0 = Math.asin(Math.sqrt(.55 / L)), arr = []; for (let i = 0; i <= 80; i++) { const th = th0 + (Math.PI - 2 * th0) * i / 80, r = L * Math.sin(th) ** 2; arr.push(new THREE.Vector3(r * Math.sin(th) * Math.cos(phi), r * Math.cos(th), r * Math.sin(th) * Math.sin(phi))); } return arr; };
  Ls.forEach(L => { for (let k = 0; k < phis; k++) { const phi = k / phis * Math.PI * 2; const geo = new THREE.BufferGeometry().setFromPoints(pts(L, phi)); mag.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf36f0b, transparent: true, opacity: .35 }))); lines.push({ L, phi, th0: Math.asin(Math.sqrt(.55 / L)) }); } });
  const N = 520, pos = new Float32Array(N * 3), P = Array.from({ length: N }, () => ({ l: lines[Math.floor(Math.random() * lines.length)], s: Math.random(), sp: .07 + Math.random() * .1 }));
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  mag.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffb070, size: .05, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false })));
  S.onFrame(dt => {
    P.forEach((p, i) => { p.s += dt * p.sp / Math.max(.6, p.l.L * .6); if (p.s > 1) p.s -= 1; const th = p.l.th0 + (Math.PI - 2 * p.l.th0) * p.s, r = p.l.L * Math.sin(th) ** 2; pos[i * 3] = r * Math.sin(th) * Math.cos(p.l.phi); pos[i * 3 + 1] = r * Math.cos(th); pos[i * 3 + 2] = r * Math.sin(th) * Math.sin(p.l.phi); });
    geo.attributes.position.needsUpdate = true; mag.rotation.z = .35;
  });
  return S;
}

/* ---------- 2. Descenso inmersivo (fondo completo) ---------- */
export async function initInduccion(el, hud) {
  const S = await makeStage(el, { fov: 38, cam: [1.7, 1.3, 6.3], look: [0, -.2, 0], sway: .45 }), { THREE } = S, M = mats(THREE), { R, model, accel, M0, MU } = E();
  const { ramp, ticks, L } = makeRamp(THREE, M); S.world.add(ramp);
  const mg = makeMagnet(THREE, M); ramp.add(mg.g);
  const eddies = [0, 1, 2].map(i => { const e = new THREE.Mesh(new THREE.TorusGeometry(.28 + i * .2, .012, 8, 80), new THREE.MeshBasicMaterial({ color: 0xf36f0b, transparent: true, opacity: .5 })); e.rotation.x = Math.PI / 2; e.position.y = .012; ramp.add(e); return e; });
  const NP = 240, pp = new Float32Array(NP * 3), PD = Array.from({ length: NP }, (_, i) => ({ ring: i % 3, a: Math.random() * 6.28, j: Math.random() }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  ramp.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffa050, size: .045, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false })));
  const grid = new THREE.GridHelper(14, 28, 0xf36f0b, 0x3a3a3a); grid.material.transparent = true; grid.material.opacity = .35; S.world.add(grid);
  const st = { a: 45, t: 0, hold: 0 }; let md, tEnd;
  const place = () => { const w = S.w || 1000; S.offset.set(w > 1050 ? 1.5 : 0, 0, 0); };
  S.onResize = place; place();
  function setAngle(a) {
    st.a = a; const th = a * Math.PI / 180; ramp.rotation.z = -th; ramp.position.set(0, -.15, 0); grid.position.y = -(L / 2) * Math.sin(th) - .3;
    md = model(M0, R[a].b, accel(a)); tEnd = solveEnd(md); st.t = 0; st.hold = 0;
    document.querySelectorAll("[data-a3]").forEach(b => b.classList.toggle("on", +b.dataset.a3 === a));
  }
  setAngle(45);
  S.onFrame((dt, T) => {
    if (!reduce) { if (st.hold > 0) { st.hold -= dt; if (st.hold <= 0) st.t = 0; } else { st.t += dt * .7; if (st.t >= tEnd) { st.t = tEnd; st.hold = 1.4; } } } else st.t = tEnd * .6;
    const t = st.t, x = md.x(t), v = md.v(t), f = v / md.vT, mx = -L / 2 + .2 + Math.min(x, 1) * (L - .4);
    mg.g.position.set(mx, .12, 0); mg.rings.forEach((r, i) => r.rotation.z += dt * (1.5 + f * 9) * (i ? -1 : 1)); M.copper.emissiveIntensity = .2 + f * 1.1;
    eddies.forEach((e, i) => { e.position.x = mx - i * .12 * f; const s = 1 + (.1 + f * .5) * Math.sin(T * 6 - i * 1.2) * .2 + i * .08 * f; e.scale.set(s, s, s); e.material.opacity = (.55 - i * .15) * (.25 + .75 * f); });
    PD.forEach((p, i) => { p.a += dt * (1.2 + f * 7) * (p.ring % 2 ? -1 : 1); const rad = .28 + p.ring * .2 + Math.sin(T * 3 + p.j * 9) * .015, lag = p.ring * .12 * f; pp[i * 3] = mx - lag + Math.cos(p.a) * rad; pp[i * 3 + 1] = .03; pp[i * 3 + 2] = Math.sin(p.a) * rad; });
    pg.attributes.position.needsUpdate = true;
    if (hud) { hud.t.textContent = t.toFixed(2) + " s"; hud.v.textContent = v.toFixed(3) + " m/s"; hud.x.textContent = Math.min(x, 1).toFixed(3) + " m"; }
  });
  return { setAngle, S };
}

/* ---------- 3. Fuerzas sobre el imán (vectores 3D) ---------- */
export async function initForces(el, ui) {
  const S = await makeStage(el, { fov: 34, cam: [.4, .55, 5.4], look: [0, 0, 0], sway: .25 }), { THREE } = S, M = mats(THREE), { R, model, accel, M0, MU, D } = E();
  const { ramp, ticks, L } = makeRamp(THREE, M, 5); S.world.add(ramp);
  const mg = makeMagnet(THREE, M); mg.g.position.y = .12; ramp.add(mg.g);
  function arrow(color) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, metalness: .3, roughness: .4, emissive: color, emissiveIntensity: .3 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1, 12), m), head = new THREE.Mesh(new THREE.ConeGeometry(.09, .22, 16), m); g.add(shaft, head);
    g.set = (dir, len) => { g.visible = len > .03; len = Math.max(len, .03); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); const sl = Math.max(.001, len - .22); shaft.scale.y = sl; shaft.position.y = sl / 2; head.position.y = len - .11; };
    return g;
  }
  const A = { peso: arrow(0x171717), par: arrow(0xf36f0b), nor: arrow(0xb86a3c), fric: arrow(0x8a847b), brake: arrow(0xd95b08), net: arrow(0x4ade80) };
  Object.values(A).forEach(a => { a.position.set(0, .12, 0); ramp.add(a); });
  A.brake.position.z = .45; A.fric.position.z = -.45; A.par.position.z = .22; A.net.position.z = -.22; // separados en z para que no se tapen
  const st = { a: 45, t: 0, hold: 0 }; let md, tEnd;
  function setAngle(a) { st.a = a; const th = a * Math.PI / 180; ramp.rotation.z = -th; md = model(M0, R[a].b, accel(a)); tEnd = md.tau * 7; st.t = 0; st.hold = 0; ui.angle && (ui.angle.textContent = a + "°"); }
  setAngle(45);
  const F0 = M0 * 9.81, sc = 1.7 / F0; // mg -> 1.7 unidades
  S.onFrame(dt => {
    if (!reduce) { if (st.hold > 0) { st.hold -= dt; if (st.hold <= 0) st.t = 0; } else { st.t += dt * .5; if (st.t >= tEnd) { st.t = tEnd; st.hold = 2.0; } } } else st.t = tEnd;
    const th = st.a * Math.PI / 180, v = md.v(st.t), b = R[st.a].b;
    const par = F0 * Math.sin(th), nor = F0 * Math.cos(th), fr = MU * nor, br = b * v, net = Math.max(0, par - fr - br);
    A.peso.set(new THREE.Vector3(Math.sin(th), -Math.cos(th), 0), F0 * sc * 0 + F0 * sc); A.par.set(new THREE.Vector3(1, 0, 0), par * sc);
    A.nor.set(new THREE.Vector3(0, 1, 0), nor * sc); A.fric.set(new THREE.Vector3(-1, 0, 0), fr * sc); A.brake.set(new THREE.Vector3(-1, 0, 0), br * sc); A.net.set(new THREE.Vector3(1, 0, 0), net * sc);
    ticks.position.x = -((md.x(st.t) * 3) % (L / 12)); mg.rings.forEach((r, i) => r.rotation.z += dt * (1 + v / md.vT * 8) * (i ? -1 : 1));
    if (ui.set) ui.set({ peso: F0, par, nor, fr, br, net, v, t: st.t });
  });
  return { setAngle, S };
}

/* ---------- 4. Comparación 3D de las tres curvas ---------- */
export async function initCompare(el) {
  const S = await makeStage(el, { fov: 40, cam: [5.6, 3.4, 9.2], look: [0, 1.0, 0], sway: .5 }), { THREE } = S, { R, D, model, accel, M0 } = E();
  const TM = 3.2, VM = .9, X = t => (t / TM - .5) * 4, Y = v => v / VM * 2.2, ZS = { 30: -1.5, 45: 0, 60: 1.5 }, COL = { 30: 0xb86a3c, 45: 0xf36f0b, 60: 0x171717 };
  const ax = new THREE.LineBasicMaterial({ color: 0x66615b });
  const mkLine = (a, b, m = ax) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), m); S.world.add(l); };
  mkLine([-2, 0, 2.2], [2.3, 0, 2.2]); mkLine([-2, 0, 2.2], [-2, 2.4, 2.2]); mkLine([-2, 0, -2.2], [-2, 0, 2.2]); mkLine([-2, 0, -2.2], [-2, 2.4, -2.2]); mkLine([-2, 2.4, -2.2], [-2, 2.4, 2.2]);
  const grid = new THREE.GridHelper(4.4, 11, 0xd9d5ce, 0xe6e2da); grid.position.set(0, 0, 0); grid.scale.set(1, 1, 1); S.world.add(grid);
  const label = (txt, color = "#171717", size = 64) => { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d"); x.font = `800 ${size}px Manrope, sans-serif`; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 128, 64); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(.8, .4, 1); return s; };
  const lt = label("t (s)", "#66615b", 44); lt.position.set(0, -.25, 2.5); S.world.add(lt);
  const lv = label("v (m/s)", "#66615b", 44); lv.position.set(-2.1, 2.6, 2.4); S.world.add(lv);
  for (let k = 0; k <= 3; k++) { const l = label(String(k), "#66615b", 40); l.scale.set(.5, .25, 1); l.position.set(X(k), -.12, 2.45); S.world.add(l); }
  const items = [30, 45, 60].map(a => {
    const d = D[a], b = R[a].b, md = model(M0, b, accel(a)), z = ZS[a], tmax = Math.min(TM, d.t_s[d.t_s.length - 1]), N = 90;
    const lp = [], v = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = tmax * i / N, vv = md.v(t); lp.push(new THREE.Vector3(X(t), Y(vv), z)); v.push(X(t), Y(vv), z, X(t), 0, z); if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial({ color: COL[a] })); S.world.add(line);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); rg.setIndex(idx);
    const rib = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: COL[a], transparent: true, opacity: a === 60 ? .18 : .26, side: THREE.DoubleSide, depthWrite: false })); S.world.add(rib);
    const ep = [], tt = d.t_s; for (let i = 0; i < tt.length; i++) if (tt[i] <= TM && i > 0) ep.push(X(tt[i]), Y(d.v_exp_ms[i]), z);
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(ep, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: a === 60 ? 0x171717 : COL[a], size: .055, transparent: true, opacity: .85 })); S.world.add(pts);
    const lb = label(a + "°", "#" + COL[a].toString(16).padStart(6, "0"), 78); lb.position.set(X(tmax) + .45, Y(md.vT) + .15, z); S.world.add(lb);
    return { line, rib, pts, N, np: ep.length / 3, lb };
  });
  let p = 0, hold = 0;
  S.onFrame(dt => {
    if (hold > 0) { hold -= dt; if (hold <= 0) p = 0; } else { p += dt / 5; if (p >= 1) { p = 1; hold = 3; } }
    const q = reduce ? 1 : p;
    items.forEach(it => { it.line.geometry.setDrawRange(0, Math.max(2, Math.floor((it.N + 1) * q))); it.rib.geometry.setDrawRange(0, Math.floor(it.N * q) * 6); it.pts.geometry.setDrawRange(0, Math.floor(it.np * q)); });
  });
  return S;
}
