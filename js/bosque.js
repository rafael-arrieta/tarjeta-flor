// Bosquecito oscuro en el 20% inferior de la pantalla.
// Estilos para probar: ?bosque=cuento | nevado | abedules
(function () {
  const cv = document.getElementById("forest");
  if (!cv) return;
  const c = cv.getContext("2d");
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const ESTILOS = ["cuento", "nevado", "abedules"];
  const pedido = new URLSearchParams(location.search).get("bosque");
  const estilo = ESTILOS.includes(pedido) ? pedido : (document.body.dataset.bosque || "cuento");

  function rng(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
  let W, H;

  // ---------- piezas ----------
  // Copa con borde orgánico (no un círculo perfecto): contorno polar con ondulaciones suaves
  function copa(cx, cy, rx, ry, R) {
    const f1 = 3 + Math.floor(R() * 3), f2 = 7 + Math.floor(R() * 4);
    const p1 = R() * 6.3, p2 = R() * 6.3, a1 = .06 + R() * .05, a2 = .025 + R() * .02;
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = i / 72 * Math.PI * 2;
      const k = 1 + a1 * Math.sin(f1 * t + p1) + a2 * Math.sin(f2 * t + p2);
      const x = cx + Math.cos(t) * rx * k, y = cy + Math.sin(t) * ry * k;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath();
  }

  // Árbol de cuento: tronco fino + copa ovalada o redonda
  function arbol(x, base, h, R) {
    const forma = R();
    const rx = h * (forma < .5 ? .22 : .3) * (.9 + R() * .2);
    const ry = h * (forma < .5 ? .36 : .3);
    const cy = base - h + ry * 1.05;
    const tw = Math.max(1.5 * DPR, h * .035);
    c.beginPath();
    c.moveTo(x - tw, base); c.quadraticCurveTo(x - tw * .5, cy + ry * .5, x - tw * .3, cy);
    c.lineTo(x + tw * .3, cy); c.quadraticCurveTo(x + tw * .5, cy + ry * .5, x + tw, base);
    c.closePath(); c.fill();
    const seed = Math.floor(R() * 1e6) + 1;
    copa(x, cy, rx, ry, rng(seed)); c.fill();
    return { cx: x, cy, rx, ry, seed };
  }

  function loma(R, color, yMedio, amp) {
    const pasos = 6, ys = Array.from({ length: pasos + 1 }, () => yMedio + (R() - .5) * amp);
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0, H); c.lineTo(0, ys[0]);
    for (let i = 0; i < pasos; i++) {
      const x0 = W * i / pasos, x1 = W * (i + 1) / pasos;
      c.bezierCurveTo(x0 + (x1 - x0) * .5, ys[i], x0 + (x1 - x0) * .5, ys[i + 1], x1, ys[i + 1]);
    }
    c.lineTo(W, H); c.closePath(); c.fill();
    return (x) => { // altura del suelo en x
      const p = Math.max(0, Math.min(pasos - 1e-6, x / W * pasos)), i = Math.floor(p), t = p - i;
      return ys[i] + (ys[i + 1] - ys[i]) * (t * t * (3 - 2 * t));
    };
  }

  // Neblina que sube desde el suelo de una capa: le da profundidad a la siguiente
  function niebla(yDesde, alto, alpha) {
    const g = c.createLinearGradient(0, yDesde - alto, 0, yDesde + alto * .4);
    g.addColorStop(0, "rgba(74,79,119,0)");
    g.addColorStop(1, `rgba(74,79,119,${alpha})`);
    c.fillStyle = g; c.fillRect(0, yDesde - alto, W, alto * 1.4);
  }

  function hilera(seed, color, n, hMin, hMax, ySuelo, amp) {
    const R = rng(seed);
    const sueloEn = loma(R, color, ySuelo, amp);
    c.fillStyle = color;
    const arboles = [];
    for (let i = 0; i < n; i++) {
      const x = (i + .15 + R() * .7) / n * W * 1.1 - W * .05;
      const h = H * (hMin + R() * (hMax - hMin));
      arboles.push(arbol(x, sueloEn(x) + 2, h, R));
    }
    return arboles;
  }

  // ---------- estilos ----------
  function cuento() {
    // 4 planos, cada uno más oscuro y cercano, con neblina entre ellos (perspectiva atmosférica)
    hilera(3,  "#2b2f57", Math.round(W / DPR / 26), .30, .46, H * .62, H * .10); niebla(H * .62, H * .30, .55);
    hilera(11, "#1d2045", Math.round(W / DPR / 34), .38, .58, H * .72, H * .10); niebla(H * .74, H * .26, .45);
    hilera(17, "#11132c", Math.round(W / DPR / 44), .42, .62, H * .82, H * .08); niebla(H * .86, H * .18, .3);
    hilera(29, "#06070f", Math.round(W / DPR / 58), .46, .74, H * .94, H * .05);
  }

  function nevado() {
    // Copas redondeadas con nieve arriba, apenas iluminadas por la luna
    const capas = [
      { seed: 3,  color: "#262a50", nieve: "#5a6090", n: 26, h: [.30, .46], y: .64 },
      { seed: 11, color: "#171a3a", nieve: "#6a70a2", n: 36, h: [.40, .62], y: .76 },
      { seed: 29, color: "#07080f", nieve: "#8088b8", n: 56, h: [.45, .74], y: .92 },
    ];
    for (const k of capas) {
      const arboles = hilera(k.seed, k.color, Math.round(W / DPR / k.n), k.h[0], k.h[1], H * k.y, H * .06);
      const R = rng(k.seed + 101);
      for (const a of arboles) {
        // nieve = la copa pintada clara, menos la misma copa corrida hacia abajo
        c.save();
        copa(a.cx, a.cy, a.rx, a.ry, rng(a.seed)); c.clip();
        c.fillStyle = k.nieve;
        c.fillRect(a.cx - a.rx * 1.3, a.cy - a.ry * 1.3, a.rx * 2.6, a.ry * 2.6);
        c.fillStyle = k.color;
        copa(a.cx + a.rx * (.04 + R() * .05), a.cy + a.ry * (.16 + R() * .08), a.rx * 1.02, a.ry, rng(a.seed));
        c.fill();
        c.restore();
      }
      if (k.seed !== 29) niebla(H * k.y, H * .2, .3);
    }
  }

  function abedules() {
    // Fondo de copas en neblina + troncos blancos de abedul iluminados por la luna
    hilera(3,  "#262a50", Math.round(W / DPR / 22), .34, .52, H * .66, H * .08); niebla(H * .66, H * .3, .5);
    hilera(11, "#161936", Math.round(W / DPR / 34), .42, .66, H * .80, H * .08);
    const R = rng(41), n = Math.round(W / DPR / 42);
    for (let i = 0; i < n; i++) {
      const x = (i + .2 + R() * .6) / n * W, w = (2.2 + R() * 3.2) * DPR, top = H * (R() * .25);
      const base = H * (.9 + R() * .1);
      const g = c.createLinearGradient(0, top, 0, base);
      g.addColorStop(0, "rgba(190,196,226,0)"); g.addColorStop(.3, "rgba(190,196,226,.75)"); g.addColorStop(1, "rgba(150,156,192,.9)");
      c.fillStyle = g;
      c.fillRect(x - w / 2, top, w, base - top);
      c.fillStyle = "rgba(20,22,48,.55)"; c.fillRect(x, top, w / 2, base - top); // lado en sombra
      c.fillStyle = "#0b0c1c"; // marcas oscuras del abedul
      for (let y = top + H * .15; y < base; y += H * (.05 + R() * .07))
        c.fillRect(x - w / 2, y, w * (.4 + R() * .6), Math.max(1, DPR * (.8 + R() * 1.4)));
    }
    // matorral al pie: arbustos bajos y anchos
    const Rb = rng(29), sueloEn = loma(Rb, "#06070f", H * .95, H * .05);
    c.fillStyle = "#06070f";
    for (let x = -W * .05; x < W * 1.05; x += W * (.05 + Rb() * .07)) {
      const rx = H * (.07 + Rb() * .07), ry = rx * (.55 + Rb() * .2);
      copa(x, sueloEn(x) - ry * .45, rx, ry, rng(Math.floor(Rb() * 1e6) + 1)); c.fill();
    }
  }

  function draw() {
    cv.width = innerWidth * DPR; cv.height = cv.clientHeight * DPR;
    W = cv.width; H = cv.height;
    c.clearRect(0, 0, W, H);
    ({ cuento, nevado, abedules })[estilo]();
  }
  draw();
  let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(draw, 120); });
})();
