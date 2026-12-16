/* Bewegung mit Bedeutung: Abschnitte blenden beim Scrollen ein (200–300 ms),
   der Hero-Videoloop startet nur, wenn die Datei freigegeben ist (data-ready="1").
   Bei prefers-reduced-motion bleibt alles statisch (nur Poster, kein Einblenden).
   Ohne JavaScript ist alles sofort sichtbar. Keine externen Skripte. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var video = document.querySelector(".hero__video");
  if (video && !reduce && video.getAttribute("data-ready") === "1") {
    var src = video.getAttribute("data-src");
    if (src) {
      video.src = src;
      video.addEventListener("playing", function () { video.classList.add("is-playing"); });
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
  }

  /* Illustrationsfilm: lädt erst in Sichtweite; nicht bei reduzierter Bewegung oder Datensparen. */
  var film = document.querySelector(".film__video");
  var knopf = document.querySelector(".film__toggle");
  var sparen = navigator.connection && navigator.connection.saveData;
  if (film && knopf && !reduce && !sparen && "IntersectionObserver" in window) {
    var angehalten = false;
    film.muted = true; film.defaultMuted = true; film.setAttribute("muted", ""); film.setAttribute("autoplay", ""); film.setAttribute("playsinline", "");
    knopf.hidden = false;
    var zeige = function () { var laeuft = !film.paused; knopf.setAttribute("data-zustand", laeuft ? "laeuft" : "pause"); knopf.setAttribute("aria-label", laeuft ? "Video anhalten" : "Video abspielen"); knopf.textContent = laeuft ? "Anhalten" : "Abspielen"; };
    var spiele = function () { var p = film.play(); if (p && p.then) p.then(zeige, zeige); else zeige(); };
    film.addEventListener("play", zeige); film.addEventListener("pause", zeige);
    knopf.addEventListener("click", function () { angehalten = !film.paused; if (angehalten) film.pause(); else spiele(); });
    film.addEventListener("click", function () { if (film.paused) { angehalten = false; spiele(); } });
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) {
        if (!film.src) { var webm = film.getAttribute("data-src-webm"); film.src = webm && film.canPlayType('video/webm; codecs="vp9"') ? webm : film.getAttribute("data-src"); film.load(); }
        if (!angehalten) spiele();
      } else film.pause();
    }, { threshold: 0.3 }).observe(film);
    zeige();
  }

  if (reduce || !("IntersectionObserver" in window)) return;

  var sel = ".section__head, .split, .timeline__item, .company, .stat, .offer-card, .card, .faq, .cta, .trust__row";
  var items = document.querySelectorAll(sel);
  if (!items.length) return;
  document.documentElement.classList.add("has-reveal");


  /* Zahlen-Hochzähler: nur reine Ganzzahlen, nach dem Einblenden, 600 ms, tabellarische Ziffern gegen Verschieben. */
  var zahlen = document.querySelectorAll(".stat__num");
  Array.prototype.forEach.call(zahlen, function (z) {
    var ziel = (z.textContent || "").trim();
    if (!/^\d{1,5}$/.test(ziel)) return;
    z.style.fontVariantNumeric = "tabular-nums";
    z.dataset.ziel = ziel;
  });


  function zaehleHoch(el) {
    var zahl = el.querySelectorAll ? el.querySelectorAll("[data-ziel]") : [];
    Array.prototype.forEach.call(zahl, function (z) {
      var ziel = parseInt(z.dataset.ziel, 10), t0 = null;
      if (z.dataset.gezaehlt) return;
      if (z.classList.contains("fx-count")) return; /* fx.js zählt diese Zahl selbst hoch */
      z.dataset.gezaehlt = "1";
      z.textContent = "0";
      function schritt(t) {
        if (t0 === null) t0 = t;
        var f = Math.min((t - t0) / 600, 1);
        z.textContent = String(Math.round(ziel * f));
        if (f < 1) requestAnimationFrame(schritt);
      }
      requestAnimationFrame(schritt);
    });
  }

  var fired = false;
  var io = new IntersectionObserver(function (entries) {
    fired = true;
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        (function (t) { setTimeout(function () { t.classList.remove("reveal"); t.style.removeProperty("--reveal-delay"); }, 700); })(e.target);
        zaehleHoch(e.target);
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  /* Staffelung je Kartenreihe: 60 ms je Geschwister, hoechstens 6 Stufen (0-300 ms). */
  var stufe = new Map();
  items.forEach(function (el) {
    var n = stufe.get(el.parentNode) || 0;
    stufe.set(el.parentNode, n + 1);
    el.classList.add("reveal");
    el.style.setProperty("--reveal-delay", Math.min(n, 5) * 60 + "ms");
    io.observe(el);
  });
  /* Zweites Netz (11.12.): Auf dem iPhone blieb "Ueber mich" unsichtbar, weil der Beobachter nicht ausloeste.
     Darum zusaetzlich per Scroll/Lage pruefen und nach 2,5 s alles Sichtbare oder bereits Passierte einblenden. */
  function manuell() {
    var h = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (el) {
      if (el.classList.contains("is-in")) return;
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.95) { el.classList.add("is-in"); zaehleHoch(el); io.unobserve(el); }
    });
  }
  ["scroll", "resize", "orientationchange", "pageshow", "hashchange"].forEach(function (ev) {
    window.addEventListener(ev, manuell, { passive: true });
  });
  [300, 1200, 2500].forEach(function (ms) { setTimeout(manuell, ms); });
  /* Sicherheitsnetz: liefert der Browser keine Beobachtungen, sofort alles zeigen. */
  setTimeout(function () {
    if (fired) return;
    items.forEach(function (el) { el.classList.add("is-in"); zaehleHoch(el); });
  }, 1000);
})();
