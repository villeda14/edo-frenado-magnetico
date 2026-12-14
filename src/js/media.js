/* Montaje: seguimiento en vivo, capturas de Tracker y fotos en la misma tarjeta. */
(() => {
  const card = document.querySelector(".live-card"); if (!card) return;
  const img = document.getElementById("mx-img"), link = document.getElementById("mx-link"), bar = document.getElementById("mx-takes");
  const TAKES = ["45.1", "45.2", "45.3", "60.2", "60.3"];
  function pick(i) { img.src = link.href = `assets/tracker/${TAKES[i]}.jpg`; [...bar.children].forEach((b, k) => b.classList.toggle("on", k === i)); }
  bar.replaceChildren(...TAKES.map((n, i) => { const b = document.createElement("button"); b.textContent = n; b.onclick = () => pick(i); return b; }));
  function show(view) {
    card.dataset.view = view;
    document.querySelectorAll("[data-mx]").forEach(b => b.classList.toggle("on", b.dataset.mx === view));
    window.EDO_LIVE_VIEW?.(view === "live");
  }
  document.querySelectorAll("[data-mx]").forEach(b => b.addEventListener("click", () => show(b.dataset.mx)));
  window.EDO_MEDIA = show;
  pick(0);
})();
