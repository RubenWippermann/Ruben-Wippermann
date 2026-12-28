/* Formular-Anbindung an die Firmensoftware.
   Endpunkt: POST https://software-wippermann.de/api/inhouse-anfrage
   CORS-fähig, ohne Token. Legt ein Ticket (INH-XXXXXXXX) an.
   Pflichtfelder der API: firma, email. Honeypot-Feld: website. */
(function () {
  "use strict";
  var ENDPOINT = "https://software-wippermann.de/api/inhouse-anfrage";
  var ORG = "ruben";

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

      // Felder der verschiedenen Formulare auf die API abbilden
      var firma = val(fd, "org") || val(fd, "firma") || val(fd, "name") || "Privatanfrage";
      var ansprechpartner = val(fd, "name") || val(fd, "ansprechpartner");
      var email = val(fd, "email");

      var extra = [];
      if (val(fd, "topic")) extra.push("Thema: " + val(fd, "topic"));
      if (val(fd, "date")) extra.push("Datum/Zeitraum: " + val(fd, "date"));
      if (val(fd, "place")) extra.push("Ort: " + val(fd, "place"));
      var nachricht = val(fd, "message");
      if (extra.length) nachricht = extra.join("\n") + (nachricht ? "\n\n" + nachricht : "");

      if (!email || email.indexOf("@") < 1) {
        setStatus(status, "Bitte eine gültige E-Mail-Adresse angeben.", "error");
        return;
      }
      if (!nachricht) {
        setStatus(status, "Bitte noch eine kurze Nachricht ergänzen.", "error");
        return;
      }

      var payload = {
        org: ORG,
        firma: firma,
        ansprechpartner: ansprechpartner,
        email: email,
        nachricht: nachricht,
        website: val(fd, "website"), // Honeypot – bei echten Nutzern leer
        hp_zusatz: val(fd, "hp_zusatz"), // Koederfeld (Spamschutz), bei echten Nutzern leer
        fz_token: val(fd, "fz_token") // Zeit-Token, leer wenn die Zeitfalle aus ist
      };

      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Wird gesendet …"; }
      setStatus(status, "Anfrage wird gesendet …", "info");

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
        setStatus(status, "Vielen Dank! Deine Anfrage ist eingegangen" + ticket + ". Ich melde mich zeitnah.", "ok");
      }).catch(function (err) {
        if (err && err.message === "zeit") {
          if (window.RWSpam) window.RWSpam.neu(form);
          setStatus(status, "Bitte noch einmal absenden.", "error");
        } else if (err && err.message === "rate") {
          setStatus(status, "Zu viele Anfragen in kurzer Zeit. Bitte in einer Stunde erneut versuchen oder direkt an kontakt@ruben-wippermann.de schreiben.", "error");
        } else {
          setStatus(status, "Senden hat gerade nicht geklappt. Bitte direkt an kontakt@ruben-wippermann.de schreiben.", "error");
        }
      }).then(function () {
        if (timer) clearTimeout(timer);
        if (btn) { btn.disabled = false; btn.textContent = label; }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var forms = document.querySelectorAll("form.form:not(.form--termin)");
    for (var i = 0; i < forms.length; i++) handle(forms[i]);
  });
})();
