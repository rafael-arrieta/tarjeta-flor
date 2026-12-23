/*
 * Lógica de la tarjeta: login con contraseña y notas.
 * El HTML respeta estos ids:
 *   #login, #loginForm, #pass, #toggle, #error
 *   #notes, #note, #noteText, #prev, #next, #counter, #dots (opcional), #firma (opcional)
 * Eventos que emite sobre document:
 *   "tarjeta:unlock"  -> al ingresar la contraseña correcta
 *   "tarjeta:nota"    -> detail { index, total, dir, texto }
 */
(function () {
  const PASSWORD = "noescaneescualquierqr";
  // Por ahora la tarjeta se abre directo en las notas. Poner en true para volver a pedir la contraseña.
  const PEDIR_PASSWORD = true;
  if (!PEDIR_PASSWORD) document.getElementById("login").hidden = true;
  const FALLBACK = {
    titulo: "Feliz Navidad, Flor!",
    notas: [
      "Hay regalos que se envuelven en papel… y hay otros que llegan a tu vida y la cambian para siempre. Vos sos el segundo.",
      "Te amo, Flor. Hoy, mañana y en cada diciembre que nos toque."
    ],
    final: { texto: "Te amo mucho", despedida: "Siempre tuyo", firma: "Rafa" }
  };

  const EYE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19C5 19 1 12 1 12a20.3 20.3 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.6 9.6 0 0 1 12 4c7 0 11 7 11 7a20.4 20.4 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  // Versión para romper caché: la toma del ?v= con que se cargó este script.
  const VERSION = (document.currentScript && new URL(document.currentScript.src).searchParams.get("v")) || Date.now();

  const $ = (id) => document.getElementById(id);

  let data = FALLBACK;
  let index = 0;

  async function loadData() {
    const src = document.body.dataset.frases || "data/frases.json";
    try {
      const res = await fetch(src + (src.includes("?") ? "&" : "?") + "v=" + VERSION, { cache: "no-cache" });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (e) {
      console.warn("No se pudo leer frases.json, uso texto de respaldo.", e);
    }
  }

  function setupLogin() {
    const form = $("loginForm");
    const pass = $("pass");
    const toggle = $("toggle");
    const error = $("error");

    toggle.innerHTML = EYE;
    toggle.addEventListener("click", () => {
      const show = pass.type === "password";
      pass.type = show ? "text" : "password";
      toggle.innerHTML = show ? EYE_OFF : EYE;
      toggle.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
      toggle.classList.toggle("on", show);
      pass.focus();
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const value = pass.value.trim().toLowerCase().replace(/\s+/g, "");
      if (value === PASSWORD) {
        error.textContent = "";
        unlock();
      } else {
        error.textContent = value ? "Mmm… esa no es. Probá de nuevo ✨" : "Escribí la contraseña 🙂";
        form.classList.remove("shake");
        void form.offsetWidth;
        form.classList.add("shake");
        if (navigator.vibrate) navigator.vibrate(80);
      }
    });
  }

  function unlock(instant) {
    document.body.classList.add("unlocked");
    document.dispatchEvent(new CustomEvent("tarjeta:unlock"));
    const delay = instant ? 0 : parseInt(document.body.dataset.transition || "700", 10);
    setTimeout(() => {
      $("login").hidden = true;
      $("notes").hidden = false;
      document.body.classList.add("reading");
      render(0, "next");
    }, delay);
  }

  function buildDots() {
    const dots = $("dots");
    if (!dots) return;
    dots.innerHTML = "";
    paginas().forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", i < data.notas.length ? "Nota " + (i + 1) : "Final");
      b.addEventListener("click", () => render(i, i >= index ? "next" : "prev"));
      dots.appendChild(b);
    });
  }

  // Las notas y, si hay, una tarjeta final (te amo / despedida / firma)
  function paginas() { return data.final ? [...data.notas, data.final] : data.notas; }

  function render(i, dir) {
    const total = paginas().length;
    const destino = Math.max(0, Math.min(total - 1, i));
    // Si ya estamos en esa tarjeta (deslizar antes de la primera o después de la última,
    // tocar el puntito de la actual), no repetir la animación: evita el parpadeo.
    if (destino === index && $("note").dataset.index !== undefined) return;
    index = destino;
    const note = $("note");
    const esFinal = !!data.final && index === data.notas.length;
    const text = esFinal ? data.final.texto : data.notas[index];

    note.classList.remove("enter", "dir-next", "dir-prev");
    void note.offsetWidth;
    $("noteText").textContent = esFinal ? "" : text;
    note.classList.toggle("final", esFinal);
    const fin = $("final");
    if (fin) {
      fin.hidden = !esFinal;
      if (esFinal) fin.querySelectorAll("[data-final]").forEach((el) => (el.textContent = data.final[el.dataset.final] || ""));
    }
    note.dataset.index = index;
    note.classList.add("enter", "dir-" + dir);

    const counter = $("counter");
    if (counter) counter.textContent = esFinal ? "❤" : (index + 1) + " / " + data.notas.length;
    $("prev").disabled = index === 0;
    $("next").disabled = index === total - 1;
    document.body.classList.toggle("last", index === total - 1);

    const firma = $("firma");
    if (firma) firma.textContent = index === total - 1 ? data.firma || "" : "";

    const dots = $("dots");
    if (dots) [...dots.children].forEach((d, k) => d.classList.toggle("active", k === index));

    document.dispatchEvent(new CustomEvent("tarjeta:nota", { detail: { index, total, dir, texto: text } }));
  }

  function setupNotes() {
    $("prev").addEventListener("click", () => render(index - 1, "prev"));
    $("next").addEventListener("click", () => render(index + 1, "next"));

    document.addEventListener("keydown", (e) => {
      if ($("notes").hidden) return;
      if (e.key === "ArrowRight") render(index + 1, "next");
      if (e.key === "ArrowLeft") render(index - 1, "prev");
    });

    let x0 = null;
    const area = $("notes");
    area.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    area.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) dx < 0 ? render(index + 1, "next") : render(index - 1, "prev");
      x0 = null;
    });
  }

  async function init() {
    await loadData();
    document.querySelectorAll("[data-titulo]").forEach((el) => (el.textContent = data.titulo));
    setupLogin();
    setupNotes();
    buildDots();
    if (!PEDIR_PASSWORD) unlock(true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
