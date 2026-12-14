/* Montaje: video del experimento, capturas de Tracker y campo 3D en el mismo panel. */
(() => {
  const box = document.getElementById("mx"); if (!box) return;
  const vid = document.getElementById("mx-video"), img = document.getElementById("mx-img"), link = document.getElementById("mx-link"), bar = document.getElementById("mx-takes");
  const SETS = {
    video: [["30°", "assets/video/30.1.mp4"], ["45°", "assets/video/45.1.mp4"], ["60°", "assets/video/60.3.mp4"]],
    tracker: ["45.1", "45.2", "45.3", "60.2", "60.3"].map(n => [n, `assets/tracker/${n}.jpg`])
  };
  let visible = false;
  const play = () => { if (visible && box.dataset.view === "video") vid.play().catch(() => {}); else vid.pause(); };
  function pick(i) {
    const src = SETS[box.dataset.view][i][1];
    if (box.dataset.view === "video") { vid.src = src; play(); } else { img.src = link.href = src; }
    [...bar.children].forEach((b, k) => b.classList.toggle("on", k === i));
  }
  function show(view) {
    box.dataset.view = view;
    document.querySelectorAll("[data-mx]").forEach(b => b.classList.toggle("on", b.dataset.mx === view));
    bar.replaceChildren(...(SETS[view] || []).map(([name], i) => { const b = document.createElement("button"); b.textContent = name; b.onclick = () => pick(i); return b; }));
    if (SETS[view]) pick(0); play();
  }
  document.querySelectorAll("[data-mx]").forEach(b => b.addEventListener("click", () => show(b.dataset.mx)));
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; play(); }), { threshold: .4 }).observe(document.getElementById("magnetismo"));
  window.EDO_MEDIA = show;
  show("video");
})();
