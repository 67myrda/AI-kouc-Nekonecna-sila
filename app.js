/* ============================================================
   AI kouč – Nekonečná síla
   app.js — Fáze 1: navigace mezi sekcemi, bez databáze a bez AI
   ============================================================ */

(function () {
  "use strict";

  var DEFAULT_VIEW = "dnes";

  var views = document.querySelectorAll(".view");
  // POUZE tlačítka navigace — sekce (.view) mají data-view taky (kvůli
  // zjišťování, která je aktivní), ale click listener na ně nepatří: klik
  // uvnitř sekce by probublal až na ni a přepnul pohled zpátky na sebe.
  var allNavButtons = document.querySelectorAll("button[data-view]");
  var moreSheet = document.getElementById("more-sheet");
  var moreTrigger = document.getElementById("more-trigger");

  function showView(name) {
    views.forEach(function (v) {
      v.classList.toggle("is-active", v.dataset.view === name);
    });

    allNavButtons.forEach(function (btn) {
      if (btn.dataset.view === name) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    moreTrigger.classList.toggle("je-uvnitr", ["hodnoty", "techniky", "denik", "pripominky", "vysvetlivky"].indexOf(name) !== -1);
    closeMoreSheet();
    window.location.hash = name;
    window.dispatchEvent(new CustomEvent("ai-kouc-zalozka", { detail: name }));
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  function openMoreSheet() {
    moreSheet.classList.add("is-open");
    moreTrigger.setAttribute("aria-expanded", "true");
  }

  function closeMoreSheet() {
    moreSheet.classList.remove("is-open");
    moreTrigger.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMoreSheet();
  });

  allNavButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      showView(btn.dataset.view);
    });
  });

  moreTrigger.addEventListener("click", function (e) {
    e.stopPropagation();
    moreSheet.classList.contains("is-open") ? closeMoreSheet() : openMoreSheet();
  });

  moreSheet.addEventListener("click", function (e) {
    if (e.target === moreSheet) closeMoreSheet();
  });

  // spot na Vysvětlivkách: na mobilu na výšku, jinak na šířku; při odchodu se zastaví
  var spot = document.getElementById("spot");
  var spotTyp = window.innerWidth < 600 ? "vysku" : "sirku";
  spot.poster = "spot-na-" + spotTyp + ".webp";
  spot.src = "spot-na-" + spotTyp + ".mp4";
  spot.classList.add("spot--" + spotTyp);
  window.addEventListener("ai-kouc-zalozka", function (e) {
    if (e.detail !== "vysvetlivky") spot.pause();
  });

  // spustit z hashe v URL (umožní sdílet/otevřít appku rovnou na sekci)
  var initial = window.location.hash.replace("#", "") || DEFAULT_VIEW;
  var validViews = Array.prototype.map.call(views, function (v) { return v.dataset.view; });
  showView(validViews.indexOf(initial) !== -1 ? initial : DEFAULT_VIEW);

  // zpřístupnit i jiným modulům (např. ai-coach.js potřebuje přepnout appku
  // na sekci "kouč", když se spouští vedení cíle přes tlačítko na kartě cíle)
  window.showView = showView;
})();
