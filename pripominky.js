/* ============================================================
   AI kouč – Nekonečná síla
   pripominky.js — tři lampy na záložce Připomínky a vzkaz na Dnes.
   Volba i čas posledního nahlédnutí na cíle se pamatují jen v tomhle
   zařízení. Zavřená appka sama zazvonit neumí, na to slouží odkaz
   do Google Kalendáře.
   ============================================================ */

(function () {
  "use strict";

  var KLIC = "ai-kouc-pripominky", KLIC_CILE = "ai-kouc-kontrola-cilu", KLIC_ZAVRENO = "ai-kouc-vzkaz-zavren";
  var TYDEN = 7 * 86400000;
  var volby = { cviceni: true, cile: true, schranka: false };
  var stav = {};
  var docasne = {}; /* když úložiště nejde (soukromý režim) */

  function cti(klic) { try { return localStorage.getItem(klic); } catch (err) { return docasne[klic] || null; } }
  function pis(klic, hodnota) { docasne[klic] = hodnota; try { localStorage.setItem(klic, hodnota); } catch (err) { /* soukromý režim */ } }

  try { Object.assign(volby, JSON.parse(cti(KLIC) || "{}")); } catch (err) { /* poškozený zápis: platí výchozí */ }

  /* ---- lampy a přepínače ---- */
  function ukaz(id) {
    var radek = document.querySelector('[data-pripominka="' + id + '"]');
    if (radek) radek.setAttribute("aria-checked", String(!!volby[id]));
    window.Svet.pripominka(id, !!volby[id]);
  }
  function prepni(id) {
    volby[id] = !volby[id];
    pis(KLIC, JSON.stringify(volby));
    ukaz(id);
    ukazVzkaz();
  }
  Object.keys(volby).forEach(ukaz);
  document.querySelectorAll("[data-pripominka]").forEach(function (radek) {
    radek.addEventListener("click", function () { prepni(radek.dataset.pripominka); });
  });
  window.Svet.na("pripominka", prepni);

  /* ---- vzkaz na Dnes: vždy nejvýš jeden ---- */
  var vzkaz = document.getElementById("vzkaz");
  var dnesek = function () { return new Date().toDateString(); };

  function vyber() {
    if (volby.schranka && stav.trezor) return { id: "schranka", text: "Sen „" + stav.trezor + "“ dozrál. Trezor se dá otevřít.", tlacitko: "K trezoru", kam: "denik" };
    if (volby.cile && stav.aktivniCile && Date.now() - Number(cti(KLIC_CILE)) > TYDEN) return { id: "cile", text: "Je to týden, co jsme se dívali na tvoje cíle. Platí ještě?", tlacitko: "Podívat se", kam: "cile" };
    if (volby.cviceni && stav.cviceniHotovo === false && new Date().getHours() >= 17) return { id: "cviceni", text: "Dnešní cvičení ještě čeká. Stačí pár minut.", tlacitko: "Vybrat cvičení", kam: "techniky" };
    return null;
  }
  function ukazVzkaz() {
    if (!cti(KLIC_CILE)) pis(KLIC_CILE, String(Date.now())); /* týden se počítá od prvního spuštění */
    var v = vyber();
    if (v && cti(KLIC_ZAVRENO) === v.id + " " + dnesek()) v = null;
    vzkaz.hidden = !v;
    if (!v) return;
    vzkaz.dataset.id = v.id;
    vzkaz.querySelector("p").textContent = v.text;
    var b = vzkaz.querySelector("[data-jdi]");
    b.textContent = v.tlacitko;
    b.dataset.jdi = v.kam;
  }
  vzkaz.querySelector("[data-zavrit]").addEventListener("click", function () {
    pis(KLIC_ZAVRENO, vzkaz.dataset.id + " " + dnesek());
    ukazVzkaz();
  });
  window.addEventListener("ai-kouc-stav", function (e) { Object.assign(stav, e.detail); ukazVzkaz(); });
  window.addEventListener("ai-kouc-zalozka", function (e) {
    if (e.detail === "cile") pis(KLIC_CILE, String(Date.now()));
    ukazVzkaz();
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ukazVzkaz(); });

  /* ---- odkazy do Google Kalendáře ---- */
  var cas = document.getElementById("kalendar-cas");
  function dvojka(n) { return String(n).padStart(2, "0"); }
  function odkazy() {
    var q = /^(\d\d):(\d\d)/.exec(cas.value) || [0, "19", "00"];
    [["kalendar-cviceni", "Chvilka s AI koučem", "Krátké cvičení z Nekonečné síly.", "RRULE:FREQ=DAILY", 15, null], ["kalendar-cile", "Podívat se na svoje cíle", "Týdenní kontrola cílů s AI koučem.", "RRULE:FREQ=WEEKLY;BYDAY=SU", 30, 0]].forEach(function (k) {
      var d = new Date();
      d.setHours(Number(q[1]), Number(q[2]), 0, 0);
      if (k[5] !== null) d.setDate(d.getDate() + (7 - d.getDay()) % 7);
      if (d < new Date()) d.setDate(d.getDate() + (k[5] === null ? 1 : 7));
      var konec = new Date(d.getTime() + k[4] * 60000);
      var f = function (x) { return x.getFullYear() + dvojka(x.getMonth() + 1) + dvojka(x.getDate()) + "T" + dvojka(x.getHours()) + dvojka(x.getMinutes()) + "00"; };
      document.getElementById(k[0]).href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: k[1], details: k[2] + "\n" + window.location.origin + window.location.pathname, dates: f(d) + "/" + f(konec), recur: k[3] });
    });
  }
  cas.addEventListener("input", odkazy);
  odkazy();
})();
