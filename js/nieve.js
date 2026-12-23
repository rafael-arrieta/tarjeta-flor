/*
 * Nieve con copos de 6 puntas (simetría hexagonal real), en 3 capas de profundidad.
 * Uso: <canvas id="snow"></canvas> + <script src="js/nieve.js" data-cantidad="90"></script>
 * Tocar fuera de la tarjeta y de la botonera acelera los copos.
 */
(function () {
  const script = document.currentScript;
  const canvas = document.getElementById("snow");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const COUNT = parseInt((script && script.dataset.cantidad) || "90", 10);
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  // --- Sprites: varios diseños de copo dibujados una vez ---
  function drawArm(c, L, style) {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke();
    const branches = style === 0 ? [[.35, .28], [.62, .22]]
      : style === 1 ? [[.5, .35]]
      : style === 2 ? [[.28, .18], [.5, .26], [.72, .18]]
      : [[.45, .3], [.75, .16]];
    for (const [p, len] of branches) {
      const y = -L * p, b = L * len;
      c.beginPath();
      c.moveTo(0, y); c.lineTo(-b * .87, y - b * .5);
      c.moveTo(0, y); c.lineTo(b * .87, y - b * .5);
      c.stroke();
    }
    if (style === 3) { // punta en forma de diamante
      c.beginPath(); c.moveTo(0, -L); c.lineTo(-L * .08, -L * .88); c.lineTo(0, -L * .78); c.lineTo(L * .08, -L * .88); c.closePath(); c.stroke();
    }
  }

  function makeSprite(size, style) {
    const s = document.createElement("canvas");
    s.width = s.height = size;
    const c = s.getContext("2d");
    c.translate(size / 2, size / 2);
    c.strokeStyle = "#fff"; c.fillStyle = "#fff";
    c.lineCap = "round"; c.lineJoin = "round";
    c.lineWidth = Math.max(1, size / 26);
    c.shadowColor = "rgba(200,225,255,.9)"; c.shadowBlur = size / 10;
    const L = size * .42;
    for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); drawArm(c, L, style); c.restore(); }
    c.beginPath(); c.arc(0, 0, size / 16, 0, Math.PI * 2); c.fill();
    return s;
  }
  const sharp = [0, 1, 2, 3].map((st) => makeSprite(96, st));
  function soften(src, px) {
    const s = document.createElement("canvas"); s.width = s.height = src.width;
    const c = s.getContext("2d"); c.filter = `blur(${px}px)`; c.drawImage(src, 0, 0); return s;
  }
  const soft = sharp.map((s) => soften(s, 3));

  // --- Partículas en 3 capas ---
  const LAYERS = [
    { share: .5, size: [5, 9], speed: [.25, .45], alpha: .5, blur: 0 },  // lejos
    { share: .35, size: [10, 17], speed: [.5, .8], alpha: .75, blur: 0 },   // medio
    { share: .15, size: [20, 32], speed: [.9, 1.3], alpha: .9, blur: 1.5 }  // cerca (desenfocado)
  ];
  let W = 0, H = 0, flakes = [];
  const rnd = (a, b) => a + Math.random() * (b - a);

  function spawn(layer, anywhere) {
    return {
      layer, x: Math.random() * W, y: anywhere ? Math.random() * H : -40,
      size: rnd(...layer.size) * DPR, vy: rnd(...layer.speed) * DPR,
      sway: rnd(.4, 1.2) * DPR, phase: Math.random() * 6.28,
      rot: Math.random() * 6.28, vr: rnd(-.012, .012), sprite: (layer.blur ? soft : sharp)[(Math.random() * 4) | 0]
    };
  }

  function resize() {
    W = canvas.width = innerWidth * DPR; H = canvas.height = innerHeight * DPR;
    canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
    flakes = [];
    for (const layer of LAYERS) for (let i = 0; i < Math.round(COUNT * layer.share); i++) flakes.push(spawn(layer, true));
    flakes.sort((a, b) => a.size - b.size);
  }
  resize(); addEventListener("resize", resize);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Ráfaga: al tocar fuera de la tarjeta y de la botonera, los copos se aceleran ---
  // Un toque corto da una ráfaga breve; si se mantiene apretado, sigue rápido hasta soltar.
  const ZONA_IGNORADA = ".glass, .nav, button, input, a, label";
  const MAX = 7;
  let boost = 1, apretado = false, rafagaHasta = 0;
  addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest(ZONA_IGNORADA)) return;
    apretado = true; rafagaHasta = performance.now() + 700;
  });
  for (const ev of ["pointerup", "pointercancel", "blur"]) addEventListener(ev, () => (apretado = false));
  canvas.velocidad = () => boost; // para pruebas

  let t = 0;
  (function loop() {
    const objetivo = apretado || performance.now() < rafagaHasta ? MAX : 1;
    boost += (objetivo - boost) * (objetivo > boost ? .12 : .035); // sube rápido, frena suave
    t += 1;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      if (!reduce) {
        f.y += f.vy * boost; f.x += Math.sin(t / 60 + f.phase) * f.sway * .5; f.rot += f.vr * (1 + (boost - 1) * .4);
        if (f.y > H + 40) Object.assign(f, spawn(f.layer, false));
      }
      ctx.save();
      ctx.globalAlpha = f.layer.alpha;
      ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
      ctx.restore();
    }
    requestAnimationFrame(loop);
  })();
})();
