/* Terminanfrage-Formular auf ruben-wippermann.de.
   Endpunkt: POST https://software-wippermann.de/api/terminanfrage
   Pflichtfelder der API: org, name, telefon, wunsch_1. Honeypot-Feld: website.
   Weg ist fest "telefonisch" – online/präsent werden laut Migration 0375
   vom Büro noch nicht bedient. */
(function () {
  "use strict";
  var ENDPOINT = "https://software-wippermann.de/api/terminanfrage";

  function val(fd, name) {
    var v = fd.get(name);
    return v == null ? "" : String(v).trim();
  }

  function setStatus(el, text, kind) {
    el.textContent = text;
    el.className = kind === "error" ? "form__status is-error"
      : kind === "ok" ? "form__status is-ok"
      : "form__status";
  }

  function handle(form) {
    var status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.style.margin = "10px 0 0";
    status.style.fontSize = ".9rem";
    form.appendChild(status);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (typeof form.reportValidity === "function" && !form.reportValidity()) return;
      var fd = new FormData(form);

      var payload = {
        org: val(fd, "org") || "ruben",
        weg: val(fd, "weg") || "telefonisch",
        name: val(fd, "name"),
        telefon: val(fd, "telefon"),
        wunsch_1: val(fd, "wunsch_1"),
        wunsch_2: val(fd, "wunsch_2"),
        wunsch_3: val(fd, "wunsch_3"),
        anlass: val(fd, "anlass"),
        website: val(fd, "website"), // Honeypot – bei echten Nutzern leer
        hp_zusatz: val(fd, "hp_zusatz"), // Koederfeld (Spamschutz), bei echten Nutzern leer
        fz_token: val(fd, "fz_token") // Zeit-Token, leer wenn die Zeitfalle aus ist
      };

      if (!payload.name || !payload.telefon || !payload.wunsch_1) {
        setStatus(status, "Bitte Name, Telefon und mindestens einen Wunschtermin angeben.", "error");
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Wird gesendet …"; }
      setStatus(status, "Terminanfrage wird gesendet …", "info");

      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        if (res.status === 400) {
          return res.json().catch(function () { return {}; }).then(function (d) {
            if (d && d.error === "formular_zeit_ungueltig") throw new Error("zeit");
            throw new Error("fail");
          });
        }
        if (res.status === 429) {
          throw new Error("rate");
        }
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || !data.ok) throw new Error("fail");
          return data;
        });
      }).then(function (data) {
        form.reset();
        var ticket = data.ticket_id ? " (Vorgang " + data.ticket_id + ")" : "";
        setStatus(status, "Vielen Dank! Deine Terminanfrage ist eingegangen" + ticket + ". Ich rufe zeitnah zurück." , "ok");
      }).catch(function (err) {
        if (err && err.message === "zeit") {
          if (window.RWSpam) window.RWSpam.neu(form);
          setStatus(status, "Bitte noch einmal absenden.", "error");
        } else if (err && err.message === "rate") {
          setStatus(status, "Zu viele Anfragen in kurzer Zeit. Bitte in einer Stunde erneut versuchen oder direkt anrufen.", "error");
        } else {
          setStatus(status, "Senden hat gerade nicht geklappt. Bitte direkt an kontakt@ruben-wippermann.de schreiben oder anrufen.", "error");
        }
      }).then(function () {
        if (timer) clearTimeout(timer);
        if (btn) { btn.disabled = false; btn.textContent = label; }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var forms = document.querySelectorAll("form.form--termin");
    for (var i = 0; i < forms.length; i++) handle(forms[i]);
  });
})();
