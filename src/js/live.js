/* Seguimiento en vivo: datos de Tracker superpuestos sobre el video de la toma. */
(() => {
  const L = window.EDO_LIVE;
  const $ = id => document.getElementById(id);
  const cv = $("lv-canvas"); if (!cv || !L) return;
  const cx = cv.getContext("2d"), gx = $("lv-graph").getContext("2d");
  const G = 9.81, M = 0.002, MU = Math.tan(15.7 * Math.PI / 180);
  const B = { 30: 0.02843, 45: 0.02847, 60: 0.02802 };
  const vid = document.createElement("video"); vid.muted = true; vid.playsInline = true; vid.preload = "auto";
  let ang = 30, d, rate = 1;

  const slope = i => { // v: pendiente local de 7 puntos
    const s = d.data.slice(Math.max(0, i - 3), i + 4), mt = s.reduce((a, p) => a + p[0], 0) / s.length, mx = s.reduce((a, p) => a + p[1], 0) / s.length;
    return s.reduce((a, p) => a + (p[0] - mt) * (p[1] - mx), 0) / s.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
  };
  const model = t => {
    const b = B[ang], vT = M * G * (Math.sin(ang * Math.PI / 180) - MU * Math.cos(ang * Math.PI / 180)) / b, tau = M / b;
    return vT * t - vT * tau * (1 - Math.exp(-t / tau));
  };

  function graph(n) {
    const W = 520, H = 240, l = 46, b = 30, tm = d.data[d.data.length - 1][0];
    const X = t => l + t / tm * (W - l - 12), Y = x => H - b - x / 1.05 * (H - b - 12);
    gx.clearRect(0, 0, W, H); gx.lineWidth = 1; gx.font = "12px sans-serif"; gx.fillStyle = "#66615b"; gx.strokeStyle = "#e1ddd6";
    [0, .25, .5, .75, 1].forEach(x => { gx.beginPath(); gx.moveTo(l, Y(x)); gx.lineTo(W - 12, Y(x)); gx.stroke(); gx.fillText(x.toFixed(2), 10, Y(x) + 4); });
    [0, .25, .5, .75, 1].forEach(f => gx.fillText((f * tm).toFixed(1), X(f * tm) - 8, H - 10));
    gx.fillText("x (m)", 10, 10); gx.fillText("t (s)", W - 34, 10);
    gx.strokeStyle = "#171717"; gx.lineWidth = 1.5; gx.beginPath();
    if (ang === 30) for (let i = 0; i <= 100; i++) { const t = tm * i / 100, x = Math.min(model(t), 1.05); i ? gx.lineTo(X(t), Y(x)) : gx.moveTo(X(t), Y(x)); }
    gx.stroke(); gx.fillStyle = "#F36F0B";
    for (let i = 0; i <= n; i++) { gx.beginPath(); gx.arc(X(d.data[i][0]), Y(d.data[i][1] - d.data[0][1]), 2.6, 0, 7); gx.fill(); }
  }

  function draw() {
    if (vid.readyState < 2) return;
    cx.drawImage(vid, 0, 0, d.w, d.h);
    const t = vid.currentTime;
    let f = 0; while (f < d.ft.length - 1 && d.ft[f + 1] <= t + .004) f++;
    const [m, c, top] = d.rail[f];
    const pos = x => { const y = top + d.y0 + d.s * x + d.q * x * x; return [m * y + c, y]; };
    const td = t - d.t0;
    let n = -1; while (n < d.data.length - 1 && d.data[n + 1][0] <= td + .004) n++;
    cx.fillStyle = "#4ade80";
    for (let i = 0; i <= n; i += 6) { const [px, py] = pos(d.data[i][1]); cx.beginPath(); cx.arc(px + 20, py, 3.2, 0, 7); cx.fill(); }
    if (n >= 0) {
      const [px, py] = pos(d.data[n][1]);
      cx.strokeStyle = "#4ade80"; cx.lineWidth = 3; cx.strokeRect(px - 13, py - 13, 26, 26);
      cx.beginPath(); cx.moveTo(px + 13, py); cx.lineTo(px + 20, py); cx.stroke();
    }
    const i = Math.max(n, 0);
    $("lv-t").textContent = d.data[i][0].toFixed(3) + " s";
    $("lv-x").textContent = (d.data[i][1] - d.data[0][1]).toFixed(3) + " m";
    $("lv-v").textContent = (n < 0 ? 0 : slope(i)).toFixed(3) + " m/s";
    graph(n);
  }

  function load(a, play) {
    ang = a; d = L[a]; vid.src = d.src + "?v=5"; vid.load();
    vid.onloadeddata = () => { vid.playbackRate = rate; draw(); if (play) vid.play().catch(() => {}); };
    $("lv-take").textContent = "TOMA " + d.take;
    document.querySelectorAll("[data-lv]").forEach(x => x.classList.toggle("on", +x.dataset.lv === a));
  }
  const loop = () => { if (!vid.paused) draw(); requestAnimationFrame(loop); };
  vid.addEventListener("seeked", draw);
  vid.addEventListener("ended", () => { draw(); $("lv-play").textContent = "▶ Repetir"; });
  vid.addEventListener("play", () => $("lv-play").textContent = "⏸ Pausar");
  vid.addEventListener("pause", () => { if (!vid.ended) $("lv-play").textContent = "▶ Reproducir"; });
  $("lv-play").addEventListener("click", () => vid.paused ? vid.play() : vid.pause());
  document.querySelectorAll("[data-lv]").forEach(x => x.addEventListener("click", () => load(+x.dataset.lv, true)));
  document.querySelectorAll("[data-rate]").forEach(x => x.addEventListener("click", () => { rate = +x.dataset.rate; vid.playbackRate = rate; document.querySelectorAll("[data-rate]").forEach(y => y.classList.toggle("on", y === x)); }));
  const auto = () => { if (seen && $("lv-canvas").offsetParent) { vid.currentTime = 0; vid.play().catch(() => {}); } else vid.pause(); };
  let seen = false;
  new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; if (seen) { if (vid.paused) auto(); } else vid.pause(); }), { threshold: .4 }).observe($("magnetismo"));
  window.EDO_LIVE_VIEW = on => on ? auto() : vid.pause();
  window.EDO_PLAY = a => load(a, true);
  load(30, false); loop();
  addEventListener("load", () => [45, 60].forEach(a => fetch(L[a].src + "?v=5").catch(() => {}))); // precarga
})();
