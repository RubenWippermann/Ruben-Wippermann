/* Film läuft stumm, erst ab Sichtbarkeit; bei reduzierter Bewegung oder Datensparen bleibt das Standbild. */
(function () {
  "use strict";
  var film = document.querySelector(".film__video"), knopf = document.querySelector(".film__toggle");
  if (!film || !knopf || !("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData)) return;
  var angehalten = false;
  film.muted = true;
  // Freigestellte Fassung: Safari zeigt Transparenz nur in HEVC (.mov), alle anderen in VP9 (.webm). Klappt beides nicht, läuft die mp4-Fassung.
  function quelle() {
    if (navigator.vendor === "Apple Computer, Inc." && film.canPlayType("video/quicktime; codecs=hvc1")) return film.getAttribute("data-src-mov");
    return film.canPlayType('video/webm; codecs="vp9"') ? film.getAttribute("data-src-webm") : film.getAttribute("data-src");
  }
  film.addEventListener("error", function () {
    if (film.src && !/\.mp4$/.test(film.src)) { film.src = film.getAttribute("data-src"); if (!angehalten) spiele(); }
  });
  function zeige() { var l = !film.paused; knopf.hidden = false; knopf.textContent = l ? "Anhalten" : "Abspielen"; knopf.setAttribute("aria-label", l ? "Video anhalten" : "Video abspielen"); }
  function spiele() { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
  film.addEventListener("play", zeige); film.addEventListener("pause", zeige);
  knopf.addEventListener("click", function () { angehalten = !film.paused; if (angehalten) film.pause(); else spiele(); });
  new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return film.pause();
    if (!film.src) film.src = quelle();
    if (!angehalten) spiele();
  }, { threshold: 0.3 }).observe(film);
})();
