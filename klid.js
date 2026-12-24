/* ============================================================
   AI kouč – Nekonečná síla
   klid.js — Minuta klidu: pět nádechů a výdechů s hvězdou.
   Spouští se ťuknutím na hvězdu v okně (Dnes) nebo z pilíře Stav.
   Nic se neukládá ani neposílá.
   ============================================================ */

(function () {
  "use strict";

  var NADECH = 4, ZADRZ = 1, VYDECH = 7, KOL = 5;
  var okno = null, casovace = [], predtim = null;

  function za(sekund, f) { casovace.push(setTimeout(f, sekund * 1000)); }
  function $(s) { return okno.querySelector(s); }

  function zavri() {
    if (!okno) return;
    casovace.forEach(clearTimeout);
    casovace = [];
    okno.remove();
    okno = null;
    document.documentElement.classList.remove("ma-klid");
    if (predtim) predtim.focus({ preventScroll: true });
  }

  function faze(slovo, trida, trva) {
    $(".klid__slovo").textContent = slovo;
    var h = $(".klid__hvezda");
    h.style.transitionDuration = trva + "s";
    h.classList.toggle("je-velka", trida);
  }

  function kolo(n) {
    if (n > KOL) return konec();
    $(".klid__tecky").setAttribute("aria-label", n + ". nádech z " + KOL);
    okno.querySelectorAll(".klid__tecky i").forEach(function (e, i) { e.classList.toggle("je-ted", i < n); });
    faze("Nádech", true, NADECH);
    za(NADECH + ZADRZ, function () { faze("Výdech", false, VYDECH); });
    za(NADECH + ZADRZ + VYDECH, function () { kolo(n + 1); });
  }

  function konec() {
    okno.classList.add("je-konec");
    $(".klid__slovo").textContent = "Tak. Jak je ti teď?";
    $(".klid__akce").hidden = false;
    $(".klid__akce button").focus({ preventScroll: true });
  }

  function zacni() {
    casovace.forEach(clearTimeout);
    casovace = [];
    okno.classList.remove("je-konec");
    $(".klid__akce").hidden = true;
    $(".klid__slovo").textContent = "Pohodlně se usaď";
    za(2.4, function () { kolo(1); });
  }

  function spust() {
    if (okno) return;
    predtim = document.activeElement;
    okno = document.createElement("div");
    okno.className = "klid";
    okno.setAttribute("role", "dialog");
    okno.setAttribute("aria-modal", "true");
    okno.setAttribute("aria-label", "Minuta klidu");
    var tecky = "";
    for (var i = 0; i < KOL; i++) tecky += "<i></i>";
    okno.innerHTML =
      '<button type="button" class="kolecko klid__zavrit" aria-label="Zavřít"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="klid__stred"><div class="klid__hvezda" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="' + window.Svet.hvezdaObrys + '" fill="url(#hot)" stroke="url(#rim)" stroke-width="1"/></svg></div></div>' +
      '<p class="klid__slovo" aria-live="polite"></p>' +
      '<p class="klid__tecky" role="img">' + tecky + "</p>" +
      '<div class="klid__akce" hidden><button type="button" class="btn btn--primary" data-kouc>Povídat si s koučem</button><button type="button" class="btn btn--ghost" data-znovu>Ještě minutu</button><button type="button" class="btn--text" data-konec>Stačí mi to</button></div>' +
      '<div class="klid__jim">' + window.Svet.jimSpi() + "</div>";
    document.body.appendChild(okno);
    document.documentElement.classList.add("ma-klid");
    $(".klid__zavrit").addEventListener("click", zavri);
    $("[data-konec]").addEventListener("click", zavri);
    $("[data-znovu]").addEventListener("click", zacni);
    $("[data-kouc]").addEventListener("click", function () { zavri(); window.showView("kouc"); });
    $(".klid__zavrit").focus({ preventScroll: true });
    zacni();
  }

  document.addEventListener("keydown", function (e) {
    if (!okno) return;
    if (e.key === "Escape") zavri();
    if (e.key === "Tab") {
      var b = Array.prototype.filter.call(okno.querySelectorAll("button"), function (x) { return x.offsetParent; });
      var i = b.indexOf(document.activeElement);
      e.preventDefault();
      b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
    }
  });

  window.MinutaKlidu = { spust: spust };
})();
