// FOUCAULT — interacción y narrativa visual
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const navLinks = [...document.querySelectorAll(".nav-link")];
const sections = [...document.querySelectorAll("main .scene")];

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
    });
  });
}, { threshold: 0.42 });
sections.forEach(section => observer.observe(section));

// Reveal and scroll-driven image movement.
if (window.gsap && window.ScrollTrigger && !reduceMotion) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.utils.toArray(".reveal").forEach((el, i) => {
    gsap.fromTo(el, { y: 24, opacity: 0 }, {
      y: 0, opacity: 1, duration: .85, delay: i * .06, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    });
  });
  gsap.fromTo(".magnetic-photo", { scale: 1.45, xPercent: -5 }, {
    scale: 1.08, xPercent: 4, ease: "none",
    scrollTrigger: { trigger: "#magnetismo", start: "top bottom", end: "bottom top", scrub: 1 }
  });
  gsap.fromTo(".field-svg", { rotate: -18, scale: .8 }, {
    rotate: 18, scale: 1.08, ease: "none",
    scrollTrigger: { trigger: "#magnetismo", start: "top bottom", end: "bottom top", scrub: 1 }
  });
  gsap.fromTo(".chart-line", { strokeDasharray: 1100, strokeDashoffset: 1100 }, {
    strokeDashoffset: 0, duration: 1.6, ease: "power2.out",
    scrollTrigger: { trigger: ".chart-card", start: "top 75%", once: true }
  });
  gsap.from(".application-card", {
    y: 45, opacity: 0, stagger: .16, duration: .8, ease: "power3.out",
    scrollTrigger: { trigger: ".application-grid", start: "top 82%", once: true }
  });
}

// Accessible interactive chart tooltip.
const tooltip = document.getElementById("chart-tooltip");
document.querySelectorAll(".chart-points circle").forEach(point => {
  const show = () => tooltip.textContent = point.dataset.value;
  point.addEventListener("mouseenter", show);
  point.addEventListener("focus", show);
  point.addEventListener("click", show);
});

// Three.js demo: metallic torus/disc with pointer drag controls.
async function initThree() {
  const stage = document.getElementById("three-stage");
  if (!stage) return;
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, stage.clientWidth / stage.clientHeight, .1, 100);
    camera.position.set(0, 2.7, 7.2);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    stage.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const key = new THREE.DirectionalLight(0xffd4ad, 3.2);
    key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.PointLight(0xf36f0b, 30, 15);
    rim.position.set(-3, 1, -2); scene.add(rim);

    const group = new THREE.Group(); scene.add(group);
    const metal = new THREE.MeshStandardMaterial({ color: 0xb7b4ae, metalness: .92, roughness: .24 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xf36f0b, metalness: .8, roughness: .2, emissive: 0x3a1200 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, .22, 96), metal);
    disc.rotation.x = .08; group.add(disc);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(1.72, .045, 16, 120), copper);
    torus.rotation.x = Math.PI / 2.35; group.add(torus);
    const torus2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, .018, 12, 120), metal);
    torus2.rotation.x = Math.PI / 2.1; torus2.rotation.y = .4; group.add(torus2);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, .18, 96), new THREE.MeshStandardMaterial({color:0x393633,metalness:.8,roughness:.3}));
    base.position.y = -.38; group.add(base);

    let dragging = false, lastX = 0, lastY = 0, rotX = 0, rotY = 0;
    renderer.domElement.addEventListener("pointerdown", e => { dragging = true; lastX=e.clientX; lastY=e.clientY; renderer.domElement.setPointerCapture(e.pointerId); });
    renderer.domElement.addEventListener("pointerup", () => dragging = false);
    renderer.domElement.addEventListener("pointermove", e => {
      if (!dragging) return;
      rotY += (e.clientX-lastX)*.008; rotX += (e.clientY-lastY)*.006;
      lastX=e.clientX; lastY=e.clientY;
    });
    const resize = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w,h);
    };
    new ResizeObserver(resize).observe(stage);
    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (!dragging && !reduceMotion) rotY += clock.getDelta() * .16; else clock.getDelta();
      group.rotation.y = rotY;
      group.rotation.x += (rotX - group.rotation.x) * .06;
      renderer.render(scene,camera);
    }
    animate();
  } catch (err) {
    stage.innerHTML = '<div style="color:#f4f2ed;padding:2rem;font:12px monospace">La visualización 3D requiere WebGL y conexión para cargar Three.js.</div>';
  }
}
initThree();
