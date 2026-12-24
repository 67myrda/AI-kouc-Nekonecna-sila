/* ============================================================
   AI kouč – Nekonečná síla
   svet.js — „Světlo v okně“: kreslené scény všech záložek
   (pokoj s oknem, kruh knih, hvězdná cesta, lucerny, polička,
   trezory, lampy) a jejich pohyb. Žádná data tu nevznikají,
   ostatní moduly je sem jen posílají přes window.Svet.

   Scény jsou nakreslené v pevných rozměrech (tablet 800 px,
   mobil 393 px) a zmenšují se vcelku podle šířky displeje.
   ============================================================ */

(function () {
  "use strict";

  var klid = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (id) { return document.getElementById(id); };
  var poslouchaci = {};
  function ohlas(jmeno, data) { (poslouchaci[jmeno] || []).forEach(function (f) { f(data); }); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (z) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[z];
    });
  }

  /* pokaždé stejná „náhoda“, ať hvězdy při překreslení neposkakují */
  function nahoda(seme) {
    return function (a, b) {
      seme = (seme * 16807) % 2147483647;
      return a + (b - a) * (seme / 2147483647);
    };
  }

  /* ==================== SDÍLENÉ PŘECHODY A TVARY ==================== */

  function lin(id, stops, x1, y1, x2, y2, extra) {
    return '<linearGradient id="' + id + '" x1="' + (x1 || 0) + '" y1="' + (y1 || 0) + '" x2="' + (x2 == null ? 1 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '" ' + (extra || "") + ">" + zarazky(stops) + "</linearGradient>";
  }
  function rad(id, stops) { return '<radialGradient id="' + id + '">' + zarazky(stops) + "</radialGradient>"; }
  function zarazky(stops) {
    return stops.map(function (s) {
      return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"' + (s[2] == null ? "" : ' stop-opacity="' + s[2] + '"') + "/>";
    }).join("");
  }

  var RIM = [[0, "#ffa47c"], [0.3, "#f2647c"], [0.65, "#a45be0"], [1, "#5f50dc"]];
  var NEBE = {
    rano: [[0, "#2a1f52"], [0.5, "#5b3483"], [0.8, "#c05c86"], [1, "#ff9f7c"]],
    den: [[0, "#2c2360"], [0.5, "#4d3a94"], [0.8, "#8a5fc4"], [1, "#d98ab4"]],
    vecer: [[0, "#110d20"], [0.5, "#2a1c58"], [0.8, "#5a2f86"], [1, "#a8487e"]],
    noc: [[0, "#0b0817"], [0.5, "#1c1442"], [0.8, "#38225f"], [1, "#653669"]],
  };
  function dobaDne() {
    var h = new Date().getHours();
    return h >= 5 && h < 10 ? "rano" : h >= 10 && h < 17 ? "den" : h >= 17 && h < 23 ? "vecer" : "noc";
  }

  var hvezdaJednotky = 'gradientUnits="userSpaceOnUse"';
  $("svet-defs").innerHTML =
    lin("rim", RIM) + lin("rimv", [[0, "#b98cf5"], [0.4, "#7b5fe0"], [1, "#4a3a9c"]]) +
    lin("hot", [[0, "#ff8a5e"], [0.38, "#ee5472"], [0.7, "#8f3fae"], [1, "#4f35a6"]], 0, 0, 0.35, 1) +
    lin("now", [[0, "#ffb07a"], [0.5, "#ff7d68"], [1, "#f0688c"]], 0, 0, 0.3, 1) +
    lin("mat", [[0, "#4a2c4e"], [0.35, "#33264f"], [1, "#1d1734"]]) + lin("matv", [[0, "#3b2f68"], [1, "#1e1838"]]) +
    lin("shade", [[0, "#63305f"], [0.45, "#d6506e"], [0.85, "#ff8d62"], [1, "#ffc08a"]], 0, 0, 0, 1) +
    lin("shsd", [[0, "#1a1026", 0], [1, "#3c1c66", 0.75]], 0.3, 0, 1, 0) +
    lin("sky", NEBE[dobaDne()], 0, 0, 0, 1) +
    lin("nebe", [[0, "#21163a"], [0.45, "#2a1a50"], [0.8, "#4a2874"], [1, "#7d3c80"]], 0, 0, 0, 1) +
    lin("wall", [[0, "#2a1a38"], [0.45, "#211737"], [1, "#191430"]], 0, 0, 1, 0.6) +
    lin("sill", [[0, "#ff9a74"], [0.3, "#d6588e"], [0.62, "#8a55d6"], [1, "#5546c4"]], 0, 0, 1, 0) +
    lin("sill2", [[0, "#5a2c4a"], [0.4, "#3c2760"], [1, "#251d4a"]], 0, 0, 1, 0) +
    lin("cat", [[0, "#1d1220"], [0.5, "#0c0913"], [1, "#120e24"]]) +
    lin("page", [[0, "#ffd9c4"], [0.5, "#e3b6dc"], [1, "#a994ee"]], 0, 0, 1, 0) +
    lin("kuzel", [[0, "#ffb07a", 0.5], [0.5, "#e2566e", 0.16], [1, "#7a3aa0", 0]], 0, 0, 0, 1) +
    lin("studena", [[0, "#6f5ad8"], [0.5, "#4c3a9e"], [1, "#2a2058"]], 0, 0, 0.3, 1) +
    lin("snura", [[0, "#9a6ad0", 1], [1, "#9a6ad0", 0]], 0, -46, 0, -128, 'gradientUnits="userSpaceOnUse"') +
    rad("lamp", [[0, "#ff9a62", 0.62], [0.35, "#e2566e", 0.3], [1, "#7a3aa0", 0]]) +
    rad("spk", [[0, "#ff8a62", 0.75], [0.4, "#d24a86", 0.3], [1, "#7a3aa0", 0]]) +
    rad("vio", [[0, "#7c6bf0", 0.38], [1, "#7c6bf0", 0]]) + rad("hotg", [[0, "#ff8a6a", 0.6], [1, "#d24a86", 0]]) +
    rad("plam", [[0, "#ffe6b8", 0.95], [0.45, "#ffb27a", 0.5], [1, "#ff8a5e", 0]]) + rad("plamv", [[0, "#d9ccff", 0.8], [0.5, "#9a82ff", 0.4], [1, "#6f5ad8", 0]]) +
    rad("viog", [[0, "#9a82ff", 0.5], [1, "#5b40c0", 0]]) +
    lin("hvf", [[0, "#ff8a5e", 0.4], [0.45, "#e2506e", 0.24], [1, "#8f4fd0", 0.04]], 124, -165, -144, 165, hvezdaJednotky) +
    lin("hvr", [[0, "#ffb08a", 0.8], [0.45, "#f2647c", 0.42], [1, "#8f6bf0", 0.08]], 124, -165, -144, 165, hvezdaJednotky) +
    rad("hvg", [[0, "#ff7a68", 0.5], [0.3, "#d24a86", 0.26], [0.65, "#7a3aa0", 0.1], [1, "#7a3aa0", 0]]);

  var JISKRA = "M0-11 2-2 11 0 2 2 0 11-2 2-11 0-2-2Z";
  var SPARK = "M50 4 56 44 50 50 44 44ZM50 96 44 56 50 50 56 56ZM4 50 44 44 50 50 44 56ZM96 50 56 56 50 50 56 44ZM18 18 48 42 50 50 42 48ZM82 82 52 58 50 50 58 52ZM82 18 58 48 50 50 52 42ZM18 82 42 52 50 50 48 58Z";
  var OBRYS = "M50 4 55.3 39.4 82 18 60.6 44.7 96 50 60.6 55.3 82 82 55.3 60.6 50 96 44.7 60.6 18 82 39.4 55.3 4 50 39.4 44.7 18 18 44.7 39.4Z";

  /* velká osmicípá hvězda: jeden obrys, pootočený o 30 stupňů */
  var VELKA = (function () {
    var b = [];
    for (var i = 0; i < 8; i++) {
      var a = (i * 45 - 30) * Math.PI / 180, o = (i % 2 ? 18.5 : 26.5) * Math.PI / 180;
      [[a, 206], [a + o, 53.1]].forEach(function (q) { b.push((q[1] * Math.sin(q[0])).toFixed(1) + " " + (-q[1] * Math.cos(q[0])).toFixed(1)); });
    }
    return "M" + b.join(" ") + "Z";
  })();
  function hvezda(cx, cy, r) {
    var zare = [0.13, 0.105, 0.082, 0.06, 0.04, 0.022].map(function (k) {
      return '<path d="' + VELKA + '" fill="none" stroke="url(#hvr)" stroke-width="' + (206 * k).toFixed(1) + '" stroke-linejoin="round" opacity=".07"/>';
    }).join("");
    return '<g transform="translate(' + cx + " " + cy + ") scale(" + (r / 206).toFixed(3) + ')"><circle class="a gl" r="278" fill="url(#hvg)"/>' + zare +
      '<path d="' + VELKA + '" fill="url(#hvf)" stroke="url(#hvr)" stroke-width="1.6" stroke-linejoin="round"/></g>';
  }

  function hvezdicky(w, h, n, seme, vynech) {
    var R = nahoda(seme), s = "";
    for (var i = 0; i < n; i++) {
      var x = R(4, w - 4), y = R(6, h - 8), r = R(0.6, 1.4), o = R(0.25, 0.75);
      if (vynech && x < vynech[0] && y < vynech[1]) continue;
      s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#d9c8ff" opacity="' + o.toFixed(2) + '"/>';
    }
    return s;
  }
  function jiskra(x, y, k, t) {
    return '<circle class="a tw' + (t || "") + '" cx="' + x + '" cy="' + y + '" r="' + (22 * k).toFixed(0) + '" fill="url(#hotg)"/><path transform="translate(' + x + " " + y + ") scale(" + k + ')" d="' + JISKRA + '" fill="#ffc6a4"/>';
  }
  function kometa(x, y) { return '<g class="a fs"><path d="M' + x + " " + y + 'l34-17.5" stroke="#ffd9c4" stroke-width="1.8" stroke-linecap="round"/></g>'; }
  function jiskricky(x, y, sirka, vyska, n) {
    var s = "";
    for (var i = 0; i < n; i++) s += '<circle class="a mo" style="animation-delay:' + (-i * 1.6).toFixed(1) + 's" cx="' + (x + ((i * 53) % 100 / 100 - 0.5) * sirka).toFixed(0) + '" cy="' + (y - ((i * 37) % 100) / 100 * vyska).toFixed(0) + '" r="' + (1.2 + (i % 3) * 0.5) + '" fill="#ffc6a0"/>';
    return s;
  }
  /* parapet nebo polička: svítící hrana a tmavší čelo */
  function police(w, y, h) {
    return '<rect y="' + y + '" width="' + w + '" height="' + h + '" fill="#14101f"/><rect y="' + y + '" width="' + w + '" height="24" fill="url(#sill2)"/><rect y="' + y + '" width="' + w + '" height="3" fill="url(#sill)"/><rect y="' + (y + 22) + '" width="' + w + '" height="1.5" fill="url(#sill)" opacity=".45"/>';
  }
  function svg(w, h, telo, trida, popis) {
    return '<svg class="' + (trida || "") + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" ' + (popis ? 'role="img" aria-label="' + esc(popis) + '"' : 'aria-hidden="true"') + ">" + telo + "</svg>";
  }
  function plocha(x, y, w, h, popis, data, r) {
    return '<button type="button" class="plocha" ' + data + ' aria-label="' + esc(popis) + '" style="left:' + x.toFixed(0) + "px;top:" + y.toFixed(0) + "px;width:" + w.toFixed(0) + "px;height:" + h.toFixed(0) + "px;border-radius:" + (r || 10) + 'px"></button>';
  }

  /* ==================== JIMBEAM ==================== */

  var TELO = "M-46 0C-58-58-14-100 42-98 100-95 126-48 116 0Z", HLAVA = "M-102-66-100-104-77-88C-68-91-58-91-49-88C-36-84-25-78-24-66C-23-42-42-31-63-31S-103-43-102-66Z", ZADA = "M-22-82C-4-95 18-99 42-98 100-95 126-48 116 0";
  function jim(x, y, k) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><ellipse cx="10" cy="2" rx="122" ry="8" fill="#0b0812" opacity=".6"/>' +
      '<g class="a tl"><path d="M100-10C122-6 122 14 112 32S108 62 120 68" fill="none" stroke="#0c0913" stroke-width="15" stroke-linecap="round"/><path d="M107-6C128 2 126 18 118 34S116 58 125 64" fill="none" stroke="url(#rimv)" stroke-width="2.2" stroke-linecap="round"/></g>' +
      '<g class="a br"><path d="' + TELO + '" fill="url(#cat)"/><path d="' + ZADA + '" fill="none" stroke="url(#rim)" stroke-width="9" opacity=".22"/><path d="' + ZADA + '" fill="none" stroke="url(#rim)" stroke-width="2.8"/><path d="M36-2C30-34 58-52 86-40" fill="none" stroke="#5a469c" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<path d="M-18-10H-92" stroke="#0c0913" stroke-width="21" stroke-linecap="round"/><path d="M-103-10a11 10.5 0 0 1 11-10.5h9V.5h-9A11 10.5 0 0 1-103-10Z" fill="url(#page)"/><path d="M-99-13h8M-99-7h8" stroke="#8a6bb8" stroke-width="1.8" stroke-linecap="round"/>' +
      '<g class="a hd"><path d="M-86-40C-84-16-62-6-40-10-24-14-22-36-30-54Z" fill="#f3e6fb"/><path d="M-62-22l5 9 5-8M-46-24l4 8 5-8" fill="none" stroke="#b79ad8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="a er"><path d="M-52-84-27-105-24-62Z" fill="#0c0913" stroke="#9a5ad8" stroke-width="2" stroke-linejoin="round"/><path d="M-32-94-32-79-43-85Z" fill="#7a3a6a"/></g><path d="' + HLAVA + '" fill="url(#cat)"/><path d="M-96-93-95-78-85-85Z" fill="#c2506a"/>' +
      '<path d="M-77-88-100-104-102-66C-103-52-92-40-80-35" fill="none" stroke="#ff8a66" stroke-width="9" opacity=".2" stroke-linejoin="round"/><path d="M-51-88C-60-91-68-91-77-88L-100-104-102-66C-103-52-92-40-80-35" fill="none" stroke="url(#rim)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="M-63-53C-57-53-50-48-50-42-50-36-57-34-63-34S-76-36-76-42C-76-48-69-53-63-53Z" fill="#f3e6fb"/><path d="M-68-52h10l-5 6Z" fill="#ff7d78"/><path d="M-63-46v3q-3 4-7 2M-63-43q3 4 7 2" fill="none" stroke="#0c0913" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path class="oko-spi" d="M-88-63q7 7 14 0" fill="none" stroke="#ffab84" stroke-width="3" stroke-linecap="round"/><path d="M-52-63q7 7 14 0" fill="none" stroke="#ffab84" stroke-width="3" stroke-linecap="round"/><g class="oko-kouka"><path d="M-90-63Q-81-74-72-63-81-54-90-63Z" fill="#ffc07a"/><ellipse cx="-81" cy="-63.5" rx="2" ry="5" fill="#0c0913"/></g>' +
      '<path d="M-79-44-104-48M-79-40-103-37M-47-44-22-48M-47-40-23-37" stroke="#d8c4f0" stroke-width="1.2" stroke-linecap="round"/></g></g>';
  }
  function pohladit(x, y, k) {
    return '<button type="button" class="plocha" data-hladit aria-label="Pohladit Jimbeama" style="left:' + (x - 108 * k).toFixed(0) + "px;top:" + (y - 108 * k).toFixed(0) + "px;width:" + (232 * k).toFixed(0) + "px;height:" + (110 * k).toFixed(0) + 'px;border-radius:40px"></button><p class="vrni" aria-hidden="true" style="left:' + (x - 60 * k).toFixed(0) + "px;top:" + (y - 142 * k).toFixed(0) + "px;font-size:" + (k > 0.8 ? 22 : 17) + 'px">vrrr…</p>';
  }
  /* sedí zády a dívá se na hvězdu */
  function jimSedi(x, y, k) {
    var telo = "M-40 0C-56-40-40-84-20-100-28-108-31-120-29-132L-32-160-13-149C-5-152 5-152 13-149L32-160 29-132C31-120 28-108 20-100 40-84 56-40 40 0Z";
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><ellipse cx="6" cy="1" rx="74" ry="8" fill="#0b0812" opacity=".6"/><g class="a tl2"><path d="M26-9C66-2 92-10 86-34 82-48 68-46 70-36" fill="none" stroke="#0c0913" stroke-width="13" stroke-linecap="round"/><path d="M34-13C66-8 86-14 81-33" fill="none" stroke="url(#rim)" stroke-width="2" stroke-linecap="round"/></g>' +
      '<g class="a br"><path d="' + telo + '" fill="url(#cat)"/><path d="' + telo + '" fill="none" stroke="url(#rim)" stroke-width="8" opacity=".16"/><path d="' + telo + '" fill="none" stroke="url(#rim)" stroke-width="2.4" stroke-linejoin="round"/><path d="M0-92C-3-60-3-34 0-10" fill="none" stroke="#3a2c6a" stroke-width="2" stroke-linecap="round"/><path d="M-28-6q4-26 18-30M28-6q-4-26-18-30" fill="none" stroke="#5a469c" stroke-width="2.2" stroke-linecap="round"/></g></g>';
  }

  /* ==================== TREZOR ==================== */

  /* skutečné obrázky sejfu; „dvere“ a „kolo“ jsou zvlášť jen kvůli otáčení při odemykání */
  var SEJF = { sealed: "zavreny", unlockable: "zavreny", empty: "prazdny", open: "otevreny" };
  function obrazekSejfu(jmeno, trida) { return '<img src="sejf-' + jmeno + '.webp" alt="" width="640" height="610"' + (trida ? ' class="' + trida + '"' : "") + ">"; }
  function trezor(stav) { return '<span class="trezor trezor--' + stav + '" aria-hidden="true">' + obrazekSejfu(SEJF[stav]) + "</span>"; }
  /* odemčení: kolo se otočí, dveře povolí a uvnitř se rozsvítí */
  function trezorOdemyka() {
    return '<span class="trezor trezor--odemyka" aria-hidden="true">' + obrazekSejfu("dvere") + '<img src="sejf-kolo.webp" alt="" class="sejf-kolo">' + obrazekSejfu("prazdny", "sejf-povoli") + obrazekSejfu("otevreny", "sejf-sviti") + "</span>";
  }

  /* ==================== SCÉNA: DNES (pokoj s oknem) ==================== */

  var PILIRE = [["modelovani", "Modelování"], ["stav", "Stav"], ["presvedceni", "Přesvědčení"], ["kotveni", "Kotvení"], ["komunikace", "Komunikace"]];
  var data = {
    dnes: { hotove: {}, aktualni: "modelovani", trezory: 0 },
    cile: { krok: 1 },
    hodnoty: { seznam: [], vybrana: 0 },
    techniky: { hotove: {}, vybrana: null, aktualni: null },
    pripominky: { sviti: {} },
  };

  function hrbet(x, sill, bw, bh, slug, nazev, d) {
    var ted = slug === d.aktualni && !d.hotove[slug], hot = d.hotove[slug], y = sill - bh;
    var ink = ted ? "#210f22" : hot ? "#fff" : "#d9ccf5";
    var s = "";
    if (ted) s += '<ellipse class="a gl" cx="' + (x + bw / 2) + '" cy="' + (y + bh * 0.45).toFixed(0) + '" rx="' + (bw * 1.7).toFixed(0) + '" ry="' + (bh * 0.75).toFixed(0) + '" fill="url(#hotg)"/><g class="a rb"><path d="M' + (x + bw * 0.2).toFixed(1) + " " + (y - bw * 0.4).toFixed(1) + "h" + (bw * 0.3).toFixed(1) + "v" + (bw * 0.66).toFixed(1) + "h-" + (bw * 0.3).toFixed(1) + 'Z" fill="url(#hot)"/></g>';
    var fs = bw < 40 ? 14 : bw < 60 ? 16 : bw < 80 ? 21 : 26;
    s += '<rect x="' + x + '" y="' + y.toFixed(1) + '" width="' + (bw - 3) + '" height="' + bh.toFixed(1) + '" rx="5" fill="url(#' + (ted ? "now" : hot ? "hot" : "matv") + ')" stroke="url(#' + (ted || hot ? "rim" : "rimv") + ')" stroke-width="1.6"/><path d="M' + (x + 4) + " " + (y + 12).toFixed(1) + "h" + (bw - 11) + "M" + (x + 4) + " " + (y + 17).toFixed(1) + "h" + (bw - 11) + '" stroke="' + ink + '" stroke-opacity=".5" stroke-width="1.3"/><text transform="translate(' + (x + bw / 2 + fs * 0.24).toFixed(1) + " " + (sill - fs * 0.7).toFixed(0) + ') rotate(-90)" font-size="' + fs + '" font-weight="700" fill="' + ink + '">' + nazev + "</text>";
    return s;
  }

  function lampa(lx, sill, LH) {
    var a = LH * 0.17, b = LH * 0.32, t = sill - LH, m = Math.round(sill - LH * 0.55);
    var sh = "M" + (lx - a).toFixed(1) + " " + (t + 6).toFixed(1) + "q1-6 7-6h" + (2 * a - 14).toFixed(1) + "q6 0 7 6L" + (lx + b).toFixed(1) + " " + (m - 6) + "q1 6-5 6H" + (lx - b + 5).toFixed(1) + "q-6 0-5-6Z";
    return '<g class="svetlo"><circle class="a gl" cx="' + lx + '" cy="' + m + '" r="' + (LH * 1.05).toFixed(0) + '" fill="url(#lamp)"/><ellipse class="a gl" cx="' + lx + '" cy="' + sill + '" rx="' + (LH * 0.62).toFixed(0) + '" ry="' + (LH * 0.07).toFixed(0) + '" fill="url(#lamp)"/></g><rect x="' + (lx - LH * 0.013).toFixed(1) + '" y="' + m + '" width="' + (LH * 0.026).toFixed(1) + '" height="' + (LH * 0.53).toFixed(0) + '" fill="#4a2c58"/><rect x="' + (lx - LH * 0.013).toFixed(1) + '" y="' + m + '" width="1.6" height="' + (LH * 0.53).toFixed(0) + '" fill="#ffab84"/><path d="M' + (lx - LH * 0.18).toFixed(1) + " " + sill + "q0-" + (LH * 0.05).toFixed(1) + " " + (LH * 0.18).toFixed(1) + "-" + (LH * 0.05).toFixed(1) + "t" + (LH * 0.18).toFixed(1) + " " + (LH * 0.05).toFixed(1) + 'Z" fill="url(#mat)" stroke="url(#rim)" stroke-width="1.8"/>' +
      '<path d="' + sh + '" fill="url(#mat)"/><g class="svetlo"><path d="' + sh + '" fill="url(#shade)"/><path d="' + sh + '" fill="url(#shsd)"/></g><path d="' + sh + '" fill="none" stroke="url(#rim)" stroke-width="2"/><path class="svetlo" d="M' + (lx - b + 5).toFixed(1) + " " + m + "H" + (lx + b - 5).toFixed(1) + '" stroke="#ffdcb0" stroke-width="3" stroke-linecap="round"/>';
  }

  function scenaDnes(mobil) {
    var c = mobil
      ? { w: 393, h: 554, X: 122, Y: 186, W: 247, sill: 530, lx: 54, LH: 142, bx: 132, bw: 32, BH: 122, cx: 333, ck: 0.44, dr: [266, 212, 0.72, 0.68, 0.62], sx: 182, ss: 50, vx: 0, hz: 130, mul: 0.35, hv: [338, 76, 106], ce: [14, 214, 82], sn: [278, 270] }
      : { w: 800, h: 760, X: 322, Y: 216, W: 430, sill: 736, lx: 150, LH: 322, bx: 342, bw: 42, BH: 172, cx: 656, ck: 1, dr: [566, 240, 1.1, 1.1, 0.95], sx: 430, ss: 84, vx: 226, hz: 214, mul: 0.36, hv: [654, 111, 206], ce: [70, 206, 154], sn: [570, 340] };
    var d = data.dnes, w = c.w, h = c.h, X = c.X, Y = c.Y, W = c.W, sill = c.sill, G = sill - Y, k = c.dr[2];
    var q = [[0, 22], [44, 0], [92, 24], [120, 62], [76, 80], [30, 70], [140, 6]].map(function (b) { return [Math.round(c.dr[0] + b[0] * c.dr[3]), Math.round(c.dr[1] + b[1] * c.dr[4])]; });
    var sny = d.trezory > 1 ? '<path d="M' + q.slice(0, d.trezory).map(function (b) { return b.join(" "); }).join(" ") + '" fill="none" stroke="url(#sill)" stroke-width="1.4" opacity=".75"/>' : "";
    q.forEach(function (b, i) {
      var t = ["", " t2", " t3"][i % 3];
      sny += i < d.trezory
        ? '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + (17 * k).toFixed(0) + '" fill="url(#hotg)" class="a tw' + t + '"/><path transform="translate(' + b[0] + " " + b[1] + ") scale(" + k + ')" d="' + JISKRA + '" fill="#ffc6a4"/>'
        : '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + (3.2 * k).toFixed(1) + '" fill="#1c1540" stroke="#a48cf5" stroke-width="1.5" class="a tw' + t + '"/>';
    });
    var zadni = svg(w, h, '<defs><clipPath id="sklo"><rect x="' + X + '" y="' + Y + '" width="' + W + '" height="' + G + '" rx="6"/></clipPath></defs><rect width="' + w + '" height="' + h + '" fill="url(#wall)"/><circle cx="' + (X + W) + '" cy="' + (Y + G * 0.5) + '" r="' + W * 0.9 + '" fill="url(#vio)"/>' + hvezda(c.hv[0], c.hv[1], c.hv[2]) +
      '<g clip-path="url(#sklo)"><rect x="' + X + '" y="' + Y + '" width="' + W + '" height="' + (c.hz + 1) + '" fill="url(#sky)"/><rect x="' + X + '" y="' + (Y + c.hz) + '" width="' + W + '" height="' + (G - c.hz) + '" fill="#1a1236"/><circle class="a gl" cx="' + c.sx + '" cy="' + (Y + c.hz * 0.46).toFixed(0) + '" r="' + (c.ss * 2.3).toFixed(0) + '" fill="url(#spk)"/><g transform="translate(' + X + " " + Y + ')">' + hvezdicky(W, c.hz - 18, Math.round(W / 9), 3) + "</g>" + kometa(Math.round(X + W * 0.86), Math.round(Y + c.hz * 0.25)) + "</g>");
    var platno = '<canvas data-mriz="okno" data-hz="' + c.hz + '" data-sx="' + (c.sx - X) + '" aria-hidden="true" style="left:' + X + "px;top:" + Y + "px;width:" + W + "px;height:" + G + 'px;border-radius:6px"></canvas>';
    var mx = X + W / 2, my = Y + G * c.mul;
    var f = '<rect x="' + (X - 7) + '" y="' + (Y - 7) + '" width="' + (W + 14) + '" height="' + (G + 14) + '" rx="13" fill="none" stroke="#2a1f4a" stroke-width="14"/><rect x="' + (X - 14) + '" y="' + (Y - 14) + '" width="' + (W + 28) + '" height="' + (G + 30) + '" rx="18" fill="none" stroke="url(#rim)" stroke-width="2.2"/><rect x="' + X + '" y="' + Y + '" width="' + W + '" height="' + (G + 20) + '" rx="6" fill="none" stroke="url(#rim)" stroke-width="1.2" opacity=".7"/>' +
      '<rect x="' + (mx - 5) + '" y="' + Y + '" width="10" height="' + G + '" fill="#2a1f4a"/><path d="M' + (mx - 5) + " " + Y + "V" + sill + '" stroke="#d0608e" stroke-width="1.2" opacity=".8"/><rect x="' + X + '" y="' + (my - 5).toFixed(0) + '" width="' + W + '" height="10" fill="#2a1f4a"/><rect x="' + X + '" y="' + (my - 6).toFixed(0) + '" width="' + W + '" height="1.4" fill="url(#sill)"/>' +
      '<g class="a sp"><path transform="translate(' + (c.sx - c.ss / 2) + " " + (Y + c.hz * 0.46 - c.ss / 2).toFixed(1) + ") scale(" + c.ss / 100 + ')" d="' + SPARK + '" fill="url(#hot)"/></g>' + sny + police(w, sill, h - sill) + lampa(c.lx, sill, c.LH);
    var x = c.bx, plochy = "";
    PILIRE.forEach(function (p, i) {
      var bh = c.BH * [1, 0.92, 1.1, 0.96, 1.03][i];
      f += hrbet(x, sill, c.bw, bh, p[0], p[1], d);
      plochy += plocha(x, sill - bh, c.bw - 3, bh, "Otevřít pilíř " + p[1], 'data-kniha="' + p[0] + '"', 5);
      x += c.bw;
    });
    f += jim(c.cx, sill, c.ck) + '<g class="svetlo">' + jiskricky(c.lx + 10, sill - c.LH * 0.1, c.LH * 0.6, c.LH * 0.45, 7) + "</g>";
    var n = d.trezory, slovo = n + " ze 7 snů" + (mobil ? "" : " v trezoru");
    return zadni + platno + svg(w, h, f, "nad", "Parapet u okna: lampa, pět knih za pět pilířů a spící černý kocour Jimbeam.") +
      '<p class="sny" style="left:' + c.sx + "px;top:" + c.sn[1] + 'px;transform:translateX(-50%);white-space:nowrap">Minuta klidu</p>' + plocha(c.sx - c.ss, Y + 6, c.ss * 2, c.sn[1] - Y + 22, "Minuta klidu: dýchat s hvězdou", "data-klid", 24) +
      '<p class="sny" style="left:' + c.sn[0] + "px;top:" + c.sn[1] + 'px">' + slovo + "</p>" +
      '<img src="certina.svg" alt="Portrét Čertiny, dlouhosrsté želvovinové kočky se zelenýma očima" style="left:' + c.ce[0] + "px;top:" + c.ce[1] + "px;width:" + c.ce[2] + 'px">' + plochy +
      plocha(c.lx - c.LH * 0.3, sill - c.LH, c.LH * 0.6, c.LH * 0.48, "Zhasnout nebo rozsvítit lampu", "data-lampa") +
      plocha(c.dr[0] - 14, c.dr[1] - 18, 150 * c.dr[3] + 20, 124 * c.dr[4] + 14, slovo + ". Otevřít Trezor snů", 'data-jdi="denik"') +
      (c.vx ? '<img src="sejf-zavreny.webp" alt="" style="left:' + (c.vx - 11) + "px;top:" + (sill - 93) + 'px;width:98px">' + plocha(c.vx, sill - 88, 78, 88, "Otevřít Trezor snů", 'data-jdi="denik"') : "") + pohladit(c.cx, sill, c.ck);
  }

  /* Na šířku scéna vyplní celou výšku okna: záhlaví a hvězda zůstanou nahoře,
     všechno pod nimi se roztáhne směrem k parapetu. */
  function dolu(c, navic) {
    var puvodni = c.sill;
    var posun = function (y) { return Math.round(y + (navic || 0) * Math.max(0, Math.min(1, (y - 150) / (puvodni - 150)))); };
    if (navic) {
      if (c.hz) c.hz = posun(c.hz);
      if (c.b) c.b = c.b.map(function (p) { return [p[0], posun(p[1])]; });
      if (c.j && c.j.length === 3) c.j[1] += navic;
      c.sill += navic;
      c.h += navic;
    }
    return posun;
  }

  /* ==================== SCÉNA: HLEDÁNÍ CÍLE (cesta ke hvězdě) ==================== */

  var KROKY = ["Co přesně chceš", "Jak to poznáš", "Kde, kdy, s kým", "Proč na tom záleží", "Jaké zdroje máš", "Co stálo v cestě", "Cena úspěchu", "Koho se to dotkne", "První krok", "Ověření cesty", "Kotva a připomínka", "Shrnutí a závazek"];

  function scenaCile(mobil, navic) {
    var c = mobil
      ? { w: 393, h: 494, hz: 262, sill: 470, hv: [338, 76, 106], b: [[44, 424], [104, 440], [168, 430], [222, 402], [206, 366], [146, 346], [106, 318], [128, 284], [180, 266], [232, 238], [272, 198], [306, 146]], k: 0.8, j: [322, 470, 0.62], hl: [290, 130] }
      : { w: 800, h: 664, hz: 356, sill: 640, hv: [654, 111, 206], b: [[84, 580], [196, 600], [312, 588], [412, 550], [398, 500], [292, 470], [216, 432], [250, 382], [344, 354], [440, 318], [516, 262], [578, 196]], k: 1.15, j: [668, 640, 1.02], hl: [500, 190] };
    dolu(c, navic);
    var w = c.w, h = c.h, b = c.b, cesta = "", body = "", plochy = "";
    for (var i = 0; i < 11; i++) {
      var p0 = b[Math.max(0, i - 1)], p1 = b[i], p2 = b[i + 1], p3 = b[Math.min(11, i + 2)];
      var d = "M" + p1.join(" ") + "C" + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(function (v) { return v.toFixed(0); }).join(" ");
      cesta += '<path d="' + d + '" fill="none" stroke="#6a57a8" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round"/><path class="usek" data-usek="' + (i + 2) + '" pathLength="1" d="' + d + '" fill="none" stroke="#ff9a7c" stroke-width="' + (2.6 * c.k * (1 - i * 0.035)).toFixed(1) + '" stroke-linecap="round"/>';
    }
    b.forEach(function (p, i) {
      var k = c.k * (1.12 - i * 0.03), n = i + 1;
      body += '<g class="zast" data-zast="' + n + '" transform="translate(' + p[0] + " " + p[1] + ") scale(" + k.toFixed(2) + ')"><circle class="zast__zare" r="34" fill="url(#hotg)"/><circle class="zast__kolo" r="15" fill="#1c1540" stroke="#a48cf5" stroke-width="1.6"/><path class="zast__hv" transform="scale(2)" d="' + JISKRA + '" fill="url(#now)"/><text y="5" text-anchor="middle" font-size="14" font-weight="800">' + n + "</text></g>";
      plochy += plocha(p[0] - 22, p[1] - 22, 44, 44, "Krok " + n + ": " + KROKY[i], 'data-krok="' + n + '"', 22);
    });
    return svg(w, h, '<rect width="' + w + '" height="' + (c.hz + 2) + '" fill="url(#nebe)"/><rect y="' + c.hz + '" width="' + w + '" height="' + (h - c.hz) + '" fill="#1a1236"/>' + hvezdicky(w, c.hz, Math.round(w / 7), 11, c.hl) + hvezda(c.hv[0], c.hv[1], c.hv[2]) + kometa(Math.round(w * 0.3), Math.round(c.hz * 0.78))) +
      '<canvas data-mriz="podlaha" data-sx="' + c.hv[0] / w + '" aria-hidden="true" style="left:0;top:' + (c.hz - 20) + "px;width:" + w + "px;height:" + (c.sill - c.hz + 20) + 'px"></canvas>' +
      svg(w, h, cesta + body + police(w, c.sill, h - c.sill) + jimSedi(c.j[0], c.j[1], c.j[2]), "nad", "Cesta dvanácti kroků od parapetu až k velké hvězdě. Jimbeam sedí a dívá se na ni.") + plochy +
      '<button type="button" class="plocha" data-hladit aria-label="Pohladit Jimbeama" style="left:' + (c.j[0] - 50 * c.j[2]) + "px;top:" + (c.j[1] - 160 * c.j[2]) + "px;width:" + 100 * c.j[2] + "px;height:" + 160 * c.j[2] + 'px"></button><p class="vrni" aria-hidden="true" style="left:' + (c.j[0] - 24) + "px;top:" + (c.j[1] - 190 * c.j[2]) + 'px;font-size:18px">vrrr…</p>';
  }
  function ukazKrok(n) {
    data.cile.krok = n;
    document.querySelectorAll("#view-cile [data-zast]").forEach(function (e) {
      var i = Number(e.dataset.zast);
      e.classList.toggle("je-hotova", i < n);
      e.classList.toggle("je-ted", i === n);
    });
    document.querySelectorAll("#view-cile [data-usek]").forEach(function (e) { e.classList.toggle("je-hotova", Number(e.dataset.usek) <= n); });
    var cislo = $("mapa-cislo"), popis = $("mapa-popis");
    if (cislo) cislo.textContent = "Krok " + n + " z 12";
    if (popis) popis.textContent = KROKY[n - 1];
  }

  /* ==================== SCÉNA: HODNOTY (lucerny) ==================== */

  function lucerna(x, y, k, tepla, cislo, i, sviti) {
    var telo = "M-30-34C-40-10-38 22-26 40H26C38 22 40-10 30-34Z";
    var barva = sviti ? (tepla ? "hot" : "studena") : "matv", ram = sviti && tepla ? "rim" : "rimv";
    return '<g transform="translate(' + x + " " + y + ") scale(" + k.toFixed(2) + ')"><g class="a lu lu' + (i % 4) + '"><g class="lucerna" data-lucerna="' + i + '">' +
      (sviti ? '<circle class="a gl" cy="4" r="96" fill="url(#' + (tepla ? "lamp" : "viog") + ')"/>' : "") +
      '<path d="M0-62V-44" stroke="' + (tepla ? "#e08a9c" : "#8f78e0") + '" stroke-width="2"/><circle cy="-65" r="4" fill="none" stroke="url(#' + ram + ')" stroke-width="2"/><path d="' + telo + '" fill="url(#' + barva + ')" stroke="url(#' + ram + ')" stroke-width="2"/>' +
      (sviti ? '<ellipse cy="6" rx="34" ry="42" fill="url(#' + (tepla ? "plam" : "plamv") + ')"/>' : "") +
      '<path d="M-14-36C-20-10-19 20-12 41M14-36C20-10 19 20 12 41" fill="none" stroke="#1a1030" stroke-opacity=".28" stroke-width="1.6"/><path d="M-32-35q0-9 8-9h48q8 0 8 9Z" fill="url(#mat)" stroke="url(#' + ram + ')" stroke-width="1.8"/><path d="M-28 40h56q0 8-8 8h-40q-8 0-8-8Z" fill="url(#mat)" stroke="url(#' + ram + ')" stroke-width="1.8"/><path d="M0 48v13M-5 61h10M-4 61v9M0 61v12M4 61v9" stroke="' + (tepla ? "#e08a9c" : "#8f78e0") + '" stroke-width="1.8" stroke-linecap="round"/>' +
      (cislo ? '<text y="14" text-anchor="middle" font-size="32" font-weight="700" font-family="Fraunces, Georgia, serif" fill="#fff" stroke="#3a1440" stroke-width="3" stroke-opacity=".45" paint-order="stroke">' + cislo + "</text>" : "") + "</g></g></g>";
  }

  var MISTA = [[404, 312], [212, 356], [590, 352], [92, 446], [322, 458], [494, 462], [704, 440], [204, 508], [606, 520], [404, 536]];
  function scenaHodnoty(mobil, navic) {
    var c = mobil ? { w: 393, h: 464, hz: 268, sill: 440, hv: [338, 76, 106], k: 0.56, hl: [290, 130] } : { w: 800, h: 640, hz: 372, sill: 616, hv: [654, 111, 206], k: 0.98, hl: [500, 190] };
    var posun = dolu(c, navic);
    var w = c.w, h = c.h, d = data.hodnoty, sez = d.seznam.slice(0, 10), prazdne = !sez.length, luc = "", odr = "", plochy = "", popisky = "";
    var mist = (prazdne ? MISTA.slice(0, 5) : sez).map(function (v, i) {
      var m = MISTA[i];
      return mobil ? [Math.round(m[0] * 0.49), Math.round(200 + (m[1] - 312) * 0.86)] : [m[0], posun(m[1])];
    });
    mist.forEach(function (m, i) {
      var v = sez[i], k = c.k * Math.max(0.68, 1.14 - i * 0.07), tepla = !v || v.direction !== "od";
      odr += '<ellipse class="a gl" cx="' + m[0] + '" cy="' + (c.sill - 30 + (i % 3) * 9) + '" rx="' + (60 * k).toFixed(0) + '" ry="' + (9 * k).toFixed(0) + '" fill="url(#' + (prazdne || !tepla ? "viog" : "hotg") + ')"/>';
      luc = lucerna(m[0], m[1], k, tepla, v ? i + 1 : "", i, !!v) + luc;
      if (v) {
        plochy += plocha(m[0] - 40 * k, m[1] - 50 * k, 80 * k, 100 * k, i + 1 + ". " + v.label, 'data-hodnota="' + i + '"', 20);
        if (!mobil && String(v.label).length < 18) popisky += '<p class="lucerna-popis" style="left:' + m[0] + "px;top:" + (m[1] + 78 * k).toFixed(0) + 'px">' + esc(v.label) + "</p>";
      }
    });
    return svg(w, h, '<rect width="' + w + '" height="' + (c.hz + 2) + '" fill="url(#nebe)"/><rect y="' + c.hz + '" width="' + w + '" height="' + (h - c.hz) + '" fill="#1a1236"/>' + hvezdicky(w, c.hz, Math.round(w / 7), 23, c.hl) + hvezda(c.hv[0], c.hv[1], c.hv[2])) +
      '<canvas data-mriz="podlaha" data-sx=".5" aria-hidden="true" style="left:0;top:' + (c.hz - 20) + "px;width:" + w + "px;height:" + (c.sill - c.hz + 20) + 'px"></canvas>' +
      svg(w, h, odr + luc + jiskricky(w / 2, c.sill - 40, w * 0.8, c.sill * 0.35, 9) + police(w, c.sill, h - c.sill), "nad", prazdne ? "Pět lucerniček čeká na rozsvícení." : "Tvoje hodnoty jako lucerny nad noční krajinou, ta nejdůležitější visí nejvýš.") + popisky + plochy;
  }

  /* ==================== SCÉNA: TECHNIKY (polička) ==================== */

  function scenaTechniky(mobil, navic) {
    var c = mobil
      ? { w: 393, h: 424, sill: 400, hv: [338, 76, 106], bx: 32, bw: 54, BH: 178, z: 46, ce: [268, 268, 92], lx: 0 }
      : { w: 800, h: 620, sill: 596, hv: [654, 111, 206], bx: 118, bw: 94, BH: 296, z: 78, ce: [592, 392, 152], lx: 0 };
    if (navic) { dolu(c, navic); c.BH += navic * 0.4; }
    var d = data.techniky, w = c.w, h = c.h, sill = c.sill, x = c.bx, f = "", plochy = "";
    PILIRE.forEach(function (p, i) {
      var bh = c.BH * [1, 0.92, 1.06, 0.95, 1.02][i];
      f += '<g class="hrbet" data-hrbet="' + p[0] + '">' + hrbet(x, sill, c.bw, bh, p[0], p[1], d) + "</g>";
      plochy += plocha(x, sill - bh, c.bw - 3, bh, "Vytáhnout knihu " + p[1] + (d.hotove[p[0]] ? ", splněno" : ""), 'data-kniha="' + p[0] + '"', 5);
      x += c.bw;
    });
    /* šestá kniha: zatím zamčená, za ní se schovává Čertina */
    var zh = c.BH * 0.7, zy = sill - zh, zx = x + (mobil ? 8 : 16), fs = mobil ? 14 : 20;
    var zamcena = '<g class="hrbet" data-hrbet="dohody"><rect x="' + zx + '" y="' + zy + '" width="' + c.z + '" height="' + zh + '" rx="5" fill="url(#matv)" stroke="url(#rimv)" stroke-width="1.6"/><path d="M' + zx + " " + (zy + zh * 0.2) + "h" + c.z + "M" + zx + " " + (zy + zh * 0.8) + "h" + c.z + '" stroke="#8a62d0" stroke-width="2" opacity=".7"/><text transform="translate(' + (zx + c.z / 2 + fs * 0.24) + " " + (sill - zh * 0.24) + ') rotate(-90)" font-size="' + fs + '" font-weight="700" fill="#b9acdc">4 dohody</text><g transform="translate(' + (zx + c.z / 2 - 9) + " " + (zy + 6) + ')" fill="none" stroke="#ffb39c" stroke-width="2" stroke-linecap="round"><rect y="8" width="18" height="13" rx="3" fill="#2a1f4a"/><path d="M4 8V5a5 5 0 0 1 10 0v3"/></g></g>';
    plochy += plocha(zx, zy, c.z, zh, "Čtyři dohody, zatím zamčená kniha", 'data-kniha="dohody"', 5);
    var zar = '<ellipse class="a gl" cx="' + w * 0.42 + '" cy="' + (sill - c.BH * 0.45) + '" rx="' + w * 0.5 + '" ry="' + c.BH * 0.8 + '" fill="url(#lamp)" opacity=".6"/>';
    return svg(w, h, '<rect width="' + w + '" height="' + h + '" fill="url(#wall)"/><circle cx="' + w + '" cy="' + h * 0.55 + '" r="' + w * 0.5 + '" fill="url(#vio)"/>' + hvezda(c.hv[0], c.hv[1], c.hv[2]) + zar) +
      '<button type="button" class="certina" data-certina aria-label="Čertina vykukuje zpoza knihy. Zkus ji pohladit" style="left:' + c.ce[0] + "px;top:" + (zy - c.ce[2] * 0.68).toFixed(0) + "px;width:" + c.ce[2] + "px;height:" + (c.ce[2] * 0.97).toFixed(0) + 'px"><img src="certina-hlava.svg" alt=""></button>' +
      svg(w, h, f + zamcena + jiskricky(w * 0.4, sill - 20, w * 0.7, c.BH, 8) + police(w, sill, h - sill), "nad", "Polička s pěti knihami. Hotové svítí, rozečtená má záložku.") + plochy;
  }
  function vyberKnihu(slug) {
    data.techniky.vybrana = slug;
    document.querySelectorAll("[data-hrbet]").forEach(function (e) { e.classList.toggle("je-vybrana", e.dataset.hrbet === slug); });
    document.querySelectorAll("#view-techniky [data-kniha]").forEach(function (e) { e.setAttribute("aria-pressed", String(e.dataset.kniha === slug)); });
    document.querySelectorAll(".concept-card").forEach(function (e) { e.classList.toggle("is-open", (e.dataset.concept || e.dataset.zamceno) === slug); });
  }

  /* ==================== SCÉNA: DENÍK (jen nebe nad trezory) ==================== */

  function scenaDenik(mobil) {
    var c = mobil ? { w: 393, h: 196, hv: [338, 76, 106], hl: [290, 130] } : { w: 800, h: 250, hv: [654, 111, 206], hl: [500, 190] };
    /* hvězda září i za první polici trezorů, kresba je proto vyšší než záhlaví */
    return svg(c.w, mobil ? 240 : 400, hvezdicky(c.w, c.h, Math.round(c.w / 8), 31, c.hl) + hvezda(c.hv[0], c.hv[1], c.hv[2]) + kometa(Math.round(c.w * 0.62), Math.round(c.h * 0.8))).replace("<svg ", '<svg data-vyska="' + c.h + '" ');
  }
  function jimNaPolici() {
    return '<svg class="jim-police" viewBox="-112 -112 250 116" aria-hidden="true">' + jim(0, 0, 1) + '</svg><button type="button" class="plocha" data-hladit aria-label="Pohladit Jimbeama" style="inset:0"></button><p class="vrni" aria-hidden="true" style="left:18%;top:0;font-size:18px">vrrr…</p>';
  }

  /* ==================== SCÉNA: PŘIPOMÍNKY (tři lampy) ==================== */

  function scenaPripominky(mobil, navic) {
    var c = mobil
      ? { w: 393, h: 424, sill: 400, hv: [338, 76, 106], l: [[74, 212], [190, 262], [306, 226]], k: 0.62, j: [300, 0.44] }
      : { w: 800, h: 620, sill: 596, hv: [654, 111, 206], l: [[150, 288], [372, 366], [594, 306]], k: 1.1, j: [628, 0.86] };
    if (navic) { dolu(c, navic); c.l.forEach(function (m) { m[1] += navic * 0.3; }); }
    var klice = ["cviceni", "cile", "schranka"], w = c.w, h = c.h, f = "", plochy = "";
    c.l.forEach(function (m, i) {
      var k = c.k, dolu = (c.sill - m[1]) / k - 4, id = klice[i];
      f += '<g class="lampicka' + (data.pripominky.sviti[id] ? " je-sviti" : "") + '" data-lampicka="' + id + '" transform="translate(' + m[0] + " " + m[1] + ") scale(" + k + ')"><g class="lampicka__svetlo"><path d="M-46 4H46L' + 96 + " " + dolu.toFixed(0) + "H-96Z" + '" fill="url(#kuzel)"/><circle class="a gl" r="104" fill="url(#lamp)"/><ellipse cy="' + dolu.toFixed(0) + '" rx="104" ry="12" fill="url(#hotg)"/></g><g class="lampicka__telo"><path d="M0-46V-' + ((m[1] + 10) / k).toFixed(0) + '" stroke="url(#snura)" stroke-width="2"/><path d="M-9-46h18v8h-18Z" fill="url(#mat)" stroke="url(#rim)" stroke-width="1.5"/><path d="M-10-38H10C18-26 46-22 50 2q0 4-5 4H-45q-5 0-5-4C-46-22-18-26-10-38Z" fill="url(#matv)"/><path class="lampicka__svetlo" d="M-10-38H10C18-26 46-22 50 2q0 4-5 4H-45q-5 0-5-4C-46-22-18-26-10-38Z" fill="url(#shade)"/><path d="M-10-38H10C18-26 46-22 50 2q0 4-5 4H-45q-5 0-5-4C-46-22-18-26-10-38Z" fill="none" stroke="url(#rim)" stroke-width="2"/><path class="lampicka__svetlo" d="M-44 6H44" stroke="#ffdcb0" stroke-width="3" stroke-linecap="round"/><path d="M26 6v26" stroke="#c9a6e8" stroke-width="1.6"/><circle cx="26" cy="36" r="4" fill="#ffb39c"/></g></g>';
      plochy += '<button type="button" class="plocha" data-prepni="' + id + '" aria-hidden="true" tabindex="-1" style="left:' + (m[0] - 58 * k).toFixed(0) + "px;top:" + (m[1] - 50 * k).toFixed(0) + "px;width:" + (116 * k).toFixed(0) + "px;height:" + (100 * k).toFixed(0) + 'px;border-radius:20px"></button>';
    });
    return svg(w, h, '<rect width="' + w + '" height="' + h + '" fill="url(#wall)"/><circle cx="' + w * 0.9 + '" cy="' + h * 0.6 + '" r="' + w * 0.45 + '" fill="url(#vio)"/>' + hvezda(c.hv[0], c.hv[1], c.hv[2])) +
      svg(w, h, f + police(w, c.sill, h - c.sill) + jim(c.j[0], c.sill, c.j[1]), "nad", "Tři závěsné lampy, každá za jednu připomínku. Jimbeam spí pod nimi.") + plochy + pohladit(c.j[0], c.sill, c.j[1]);
  }

  /* ==================== SCÉNA: VYSVĚTLIVKY (kniha, ze které vylétají slova) ==================== */

  function kniha(x, y, k) {
    var radky = "";
    for (var i = 0; i < 6; i++) {
      var ry = -92 + i * 14, q = 4 * Math.sin(i * 1.7);
      radky += "M-104 " + (ry + 6) + "Q-64 " + (ry - 5) + " " + (-20 - Math.abs(q) * 3).toFixed(0) + " " + (ry + 8) + "M" + (20) + " " + (ry + 8) + "Q64 " + (ry - 5) + " " + (104 - Math.abs(q) * 5).toFixed(0) + " " + (ry + 6);
    }
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><ellipse cy="2" rx="140" ry="9" fill="#0b0812" opacity=".6"/><path class="a gl" d="M-96-104-190-430H190L96-104Q46-120 0-96-46-120-96-104Z" fill="url(#paprsek)"/>' +
      '<path d="M-134-2-120-116Q-58-130 0-104 58-130 120-116L134-2Q62-20 0 4-62-20-134-2Z" fill="url(#mat)" stroke="url(#rim)" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M-124-12-112-112Q-54-124 0-98V-6Q-58-28-124-12Z" fill="url(#pagel)"/><path d="M124-12 112-112Q54-124 0-98V-6Q58-28 124-12Z" fill="url(#pagep)"/><path d="M0-98V-6" stroke="#8a5aa8" stroke-width="2"/><path d="' + radky + '" fill="none" stroke="#5a3a7c" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/><ellipse class="a gl" cy="-104" rx="96" ry="30" fill="url(#plam)" opacity=".8"/></g>';
  }
  function scenaVysvetlivky(mobil, navic) {
    var c = mobil
      ? { w: 393, h: 464, hz: 282, sill: 440, hv: [338, 76, 106], hl: [290, 150], kn: [158, 0.82], j: [328, 0.6] }
      : { w: 800, h: 640, hz: 380, sill: 616, hv: [654, 111, 206], hl: [500, 200], kn: [330, 1.3], j: [664, 1.02] };
    dolu(c, navic);
    var w = c.w, h = c.h, pismena = "", x0 = c.kn[0], y0 = c.sill - 118 * c.kn[1], x1 = c.hv[0], y1 = c.hv[1] + c.hv[2] * 0.5;
    "síla stav klid cíl sen krok".split("").forEach(function (z, i) {
      if (z === " ") return;
      var t = i / 27, x = x0 + (x1 - x0) * Math.pow(t, 1.5) + Math.sin(i * 2.4) * (1 - t) * 46 * c.kn[1], y = y0 + (y1 - y0) * t;
      pismena += '<text class="a pi" style="animation-delay:' + (-i * 0.37).toFixed(2) + 's" x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" font-size="' + ((mobil ? 17 : 26) * (1 - t * 0.5)).toFixed(0) + '" font-family="Fraunces, Georgia, serif" font-weight="700" fill="' + (i % 3 ? "#ffc6a4" : "#d9b4ff") + '" text-anchor="middle">' + z + "</text>";
    });
    return svg(w, h, "<defs>" + lin("paprsek", [[0, "#ffb07a", 0], [1, "#ffb07a", 0.42]], 0, 0, 0, 1) + lin("pagel", [[0, "#ffd9c4"], [1, "#e0b2da"]], 0, 0, 1, 0) + lin("pagep", [[0, "#d9b4e4"], [1, "#b09af0"]], 0, 0, 1, 0) + '</defs><rect width="' + w + '" height="' + (c.hz + 2) + '" fill="url(#nebe)"/><rect y="' + c.hz + '" width="' + w + '" height="' + (h - c.hz) + '" fill="#1a1236"/>' + hvezdicky(w, c.hz, Math.round(w / 7), 53, c.hl) + hvezda(c.hv[0], c.hv[1], c.hv[2])) +
      '<canvas data-mriz="podlaha" data-sx="' + c.kn[0] / w + '" aria-hidden="true" style="left:0;top:' + (c.hz - 20) + "px;width:" + w + "px;height:" + (c.sill - c.hz + 20) + 'px"></canvas>' +
      svg(w, h, police(w, c.sill, h - c.sill) + kniha(c.kn[0], c.sill, c.kn[1]) + jiskricky(c.kn[0], c.sill - 120 * c.kn[1], 200 * c.kn[1], 160 * c.kn[1], 10) + pismena + jimSedi(c.j[0], c.sill, c.j[1]), "nad", "Otevřená kniha na parapetu. Písmena z ní vylétají k velké hvězdě a Jimbeam se dívá za nimi.") +
      '<button type="button" class="plocha" data-hladit aria-label="Pohladit Jimbeama" style="left:' + (c.j[0] - 50 * c.j[1]) + "px;top:" + (c.sill - 160 * c.j[1]) + "px;width:" + 100 * c.j[1] + "px;height:" + 160 * c.j[1] + 'px"></button><p class="vrni" aria-hidden="true" style="left:' + (c.j[0] - 24) + "px;top:" + (c.sill - 190 * c.j[1]) + 'px;font-size:18px">vrrr…</p>';
  }

  /* ==================== PŘIHLÁŠENÍ ==================== */

  function scenaBrana(mobil, navic) {
    var c = mobil ? { w: 393, h: 420, hz: 250, sill: 396, hv: [196, 128, 118], j: [218, 0.8] } : { w: 800, h: 640, hz: 400, sill: 616, hv: [400, 206, 200], j: [420, 1.2] };
    if (navic) dolu(c, navic);
    return svg(c.w, c.h, '<rect width="' + c.w + '" height="' + (c.hz + 2) + '" fill="url(#nebe)"/><rect y="' + c.hz + '" width="' + c.w + '" height="' + (c.h - c.hz) + '" fill="#1a1236"/>' + hvezdicky(c.w, c.hz, Math.round(c.w / 7), 41) + hvezda(c.hv[0], c.hv[1], c.hv[2]) + kometa(Math.round(c.w * 0.4), Math.round(c.hz * 0.6))) +
      '<canvas data-mriz="podlaha" data-sx=".5" aria-hidden="true" style="left:0;top:' + (c.hz - 20) + "px;width:" + c.w + "px;height:" + (c.sill - c.hz + 20) + 'px"></canvas>' +
      svg(c.w, c.h, police(c.w, c.sill, 24) + jim(c.j[0], c.sill, c.j[1]), "nad", "Noční krajina s velkou hvězdou, na parapetu spí Jimbeam.") + pohladit(c.j[0], c.sill, c.j[1]);
  }

  /* ==================== SCÉNA: KOUČ (kruh knih) ==================== */

  var KNIHY = [["volny", "Volný rozhovor", "#icon-coach"], ["modelovani", "Modelování", "#icon-pilir-modelovani"], ["stav", "Stav", "#icon-pilir-stav"], ["presvedceni", "Přesvědčení", "#icon-pilir-presvedceni"], ["kotveni", "Kotvení", "#icon-pilir-kotveni"], ["komunikace", "Komunikace", "#icon-pilir-komunikace"], ["hodnoty", "Hodnoty", "#icon-values"], ["__cile__", "Hledání cíle", "#icon-goals"]];
  var BARVY = { volny: "#b04a9a,#7a4fd0 55%,#4a34a0", hodnoty: "#ff9a62,#e2566e 45%,#7a3a9c", __cile__: "#ff9a62,#e2566e 45%,#7a3a9c" };

  var kruh = { i: 0, cil: 0, p: 0, v: 0, vlna: 0, cas: 0, zamek: false, zalozky: {}, c: null, vstup: true };

  function knihaKruhu(k, i, w, h) {
    /* kniha je rozkreslená 1,5× větší a celý kruh zmenšený, písmo tak zůstává ostré */
    w = Math.round(w * 1.5); h = Math.round(h * 1.5);
    var D = Math.round(w * 0.15), r = "4px " + Math.round(w * 0.06) + "px " + Math.round(w * 0.06) + "px 4px", n = k[1], fs = Math.round(w * (n.length < 13 ? 0.12 : 0.098));
    var s = function (styl, vnitrek) { return '<span style="' + styl + '">' + (vnitrek || "") + "</span>"; };
    return '<button type="button" class="kniha3d" data-kruh="' + i + '" aria-label="' + n + '" style="width:' + w + "px;height:" + h + "px;margin:" + -Math.round(h / 2) + "px 0 0 " + -Math.round(w / 2) + 'px">' +
      '<span class="kniha3d__zalozka" style="right:' + Math.round(w * 0.14) + "px;top:" + -Math.round(h * 0.055) + "px;width:" + Math.round(w * 0.12) + "px;height:" + Math.round(h * 0.13) + "px;transform:translateZ(" + (D / 2 - 3) + 'px)"></span>' +
      s("left:0;top:0;width:" + D + "px;height:" + h + "px;margin-left:" + -D / 2 + "px;background:linear-gradient(90deg,#3d2350,#6a2f62 60%,#8e4070);transform:rotateY(-90deg)") +
      s("right:0;top:3px;width:" + D + "px;height:" + (h - 6) + "px;margin-right:" + -D / 2 + "px;background:repeating-linear-gradient(90deg,#e9c3cf 0 2px,#b58ab8 2px 3px);transform:rotateY(90deg)") +
      s("inset:0;border-radius:" + r + ";overflow:hidden;transform:translateZ(" + D / 2 + "px);background:linear-gradient(150deg,#643670,#3f2d6c 45%,#271d49)",
        s("inset:0;background:linear-gradient(165deg," + (BARVY[k[0]] || "#ff7d5e,#dd4c74 45%,#6a3aa8") + ");opacity:0") +
        s("left:" + Math.round(w * 0.085) + "px;top:0;bottom:0;width:2px;background:rgba(12,8,20,.32)") +
        '<svg width="' + Math.round(w * 0.44) + '" height="' + Math.round(w * 0.44) + '" style="left:' + Math.round(w * 0.31) + "px;top:" + Math.round(h * 0.2) + 'px" aria-hidden="true"><use href="' + k[2] + '"/></svg>' +
        s("left:" + Math.round(w * 0.12) + "px;right:4px;bottom:" + Math.round(h * 0.13) + "px;text-align:center;white-space:nowrap;font:700 " + fs + "px/1.15 Fraunces,Georgia,serif", n) +
        s("inset:0;border-radius:" + r + ";box-shadow:inset 0 0 0 2px rgba(255,168,140,.7),inset 0 0 " + Math.round(w * 0.16) + "px rgba(200,110,240,.28)")) +
      '<span class="kniha3d__stin" style="border-radius:' + r + ";transform:translateZ(" + (D / 2 + 0.5) + 'px)"></span></button>';
  }

  function scenaKouc(typ, vyska) {
    var mobil = typ === "mobil", c;
    if (mobil) c = { w: 393, h: 392, hv: [338, 76, 106], st: [116, 250], cy: 112, bw: 112, bh: 154, R: 158, lift: 44, persp: 760, hz: 112, sill: 368, ck: 0.42, cx: 334, hl: [286, 122] };
    else if (typ === "tablet") c = { w: 800, h: 636, hv: [654, 111, 206], st: [196, 400], cy: 172, bw: 172, bh: 238, R: 292, lift: 74, persp: 1150, hz: 170, sill: 612, ck: 0.66, cx: 664, hl: [508, 188] };
    else {
      var H = Math.max(640, vyska), vrch = 170 + Math.max(0, (H - 700) / 2.6);
      c = { w: 620, h: H, hv: [500, 104, 180], st: [vrch, 400], cy: 180, bw: 156, bh: 216, R: 218, lift: 66, persp: 1050, hz: 180, sill: H - 70, ck: 0.8, cx: 470, hl: [430, 180] };
    }
    kruh.c = c;
    var w = c.w, h = c.h, y0 = c.st[0], fy = y0 + c.cy + c.bh * 0.56;
    var zadni = svg(w, h, '<rect width="' + w + '" height="' + (y0 + c.hz + 2) + '" fill="url(#nebe)"/><rect y="' + (y0 + c.hz) + '" width="' + w + '" height="' + (h - y0 - c.hz) + '" fill="#1a1236"/>' + hvezdicky(w, y0 + c.hz, Math.round(w / 7), 5, c.hl) + hvezda(c.hv[0], c.hv[1], c.hv[2]) + jiskra(Math.round(w * 0.07), Math.round(y0 + 0.13 * c.st[1]), mobil ? 0.5 : 0.8) + jiskra(Math.round(w * 0.93), Math.round(y0 + 0.2 * c.st[1]), mobil ? 0.5 : 0.8, " t2") + kometa(Math.round(w * 0.42), Math.round(y0 + 8)) );
    var zare = svg(w, h, '<ellipse class="a gl" cx="' + w / 2 + '" cy="' + (y0 + c.cy) + '" rx="' + c.bw * 1.55 + '" ry="' + c.bh * 0.98 + '" fill="url(#lamp)"/><ellipse class="a gl" cx="' + w / 2 + '" cy="' + (fy + c.bh * 0.04) + '" rx="' + c.bw * 1.1 + '" ry="' + c.bh * 0.1 + '" fill="url(#hotg)"/>');
    var sipka = function (kam, popis, d) { return '<button type="button" class="kolecko" data-kruh-' + kam + ' aria-label="' + popis + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg></button>'; };
    return zadni + '<canvas data-mriz="podlaha" data-vlna data-sx=".5" aria-hidden="true" style="left:0;top:' + (y0 + c.hz - 20) + "px;width:" + w + "px;height:" + (c.sill - y0 - c.hz + 20) + 'px"></canvas>' + zare +
      '<div class="kruh" id="kruh" style="top:' + y0 + "px;width:" + w + "px;height:" + c.st[1] + "px;perspective:" + c.persp + 'px"><div class="kruh__osa" style="top:' + (c.cy - c.st[1] / 2) + 'px">' + KNIHY.map(function (k, i) { return knihaKruhu(k, i, c.bw, c.bh); }).join("") + "</div></div>" +
      svg(w, h, jiskricky(w / 2, fy, c.bw * 1.3, 80, 8) + police(w, c.sill, h - c.sill) + jim(c.cx, c.sill, c.ck), "nad") +
      '<div class="kruh-ovladani" style="top:' + (c.sill - 56) + "px;" + (mobil ? "left:24px;gap:10px" : typ === "tablet" ? "left:0;right:0;justify-content:center" : "left:48px") + '">' + sipka("zpet", "Předchozí téma", "M15 5l-7 7 7 7") + '<span class="tecky" aria-hidden="true">' + KNIHY.map(function () { return "<i></i>"; }).join("") + "</span>" + sipka("dal", "Další téma", "M9 5l7 7-7 7") + "</div>" + pohladit(c.cx, c.sill, c.ck);
  }

  function oznacTema() {
    document.querySelectorAll("#view-kouc .tecky i").forEach(function (e, i) { e.classList.toggle("je-ted", i === kruh.i); });
    document.querySelectorAll("#view-kouc [data-kruh]").forEach(function (e, i) {
      e.classList.toggle("ma-zalozku", !!kruh.zalozky[KNIHY[i][0]]);
      e.setAttribute("aria-pressed", String(i === kruh.i));
    });
  }
  function kruhJdi(n, potichu) {
    if (kruh.zamek && !potichu) return;
    kruh.cil = n;
    var i = ((n % 8) + 8) % 8;
    if (i !== kruh.i) {
      kruh.i = i;
      oznacTema();
      if (!potichu) ohlas("tema", KNIHY[i][0]);
    }
    if (klid.matches) { kruh.p = n; kresliKnihy(0); }
  }
  function rozdil(i, od) { var o = (((i - od) % 8) + 8) % 8; return o > 4 ? o - 8 : o; }

  function kresliKnihy(t) {
    var osa = document.querySelector("#view-kouc .kruh__osa"), c = kruh.c;
    if (!osa || !c) return;
    var q = kruh.p + (t ? Math.sin(t * 0.7) * 0.035 : 0);
    for (var i = 0; i < osa.children.length; i++) {
      var o = rozdil(i, q), a = o * Math.PI / 4, s = Math.sin(a), k = Math.cos(a), f = Math.max(0, 1 - Math.abs(o) * 1.15), b = Math.sin(t * 0.9 + i * 1.9) * c.lift * 0.05, e = osa.children[i];
      e.style.transform = "translate3d(" + (1.5 * c.R * s).toFixed(1) + "px," + (1.5 * (b - c.lift * (1 - k) / 2 - f * c.lift * 0.1)).toFixed(1) + "px," + (1.5 * c.R * (k - 1)).toFixed(1) + "px) rotateY(" + (s * 58).toFixed(1) + "deg)";
      e.children[3].children[0].style.opacity = f.toFixed(3);
      e.children[4].style.opacity = Math.min(0.72, (1 - k) * 0.4).toFixed(3);
    }
  }

  var tah = null, dotazeno = -999;
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest("#kruh");
    if (!el || kruh.zamek) return;
    tah = { x: e.clientX, y: e.clientY, p: kruh.p, t: performance.now(), lx: e.clientX, jede: false, el: el };
    kruh.v = 0;
  });
  document.addEventListener("pointermove", function (e) {
    if (!tah) return;
    var dx = e.clientX - tah.x;
    if (!tah.jede && Math.abs(dx) > 6) { tah.jede = true; try { tah.el.setPointerCapture(e.pointerId); } catch (x) { /* nevadí */ } }
    if (!tah.jede) return;
    var ted = performance.now(), k = 1 / (kruh.c.bw * 1.25 * meritko("kouc"));
    kruh.v = kruh.v * 0.6 - (e.clientX - tah.lx) * k / Math.max(0.008, (ted - tah.t) / 1000) * 0.4;
    tah.lx = e.clientX; tah.t = ted;
    kruh.p = kruh.cil = tah.p - dx * k;
    if (klid.matches) kresliKnihy(0);
  });
  function pust() {
    if (tah && tah.jede) { dotazeno = performance.now(); kruhJdi(Math.round(kruh.p + Math.max(-2.4, Math.min(2.4, kruh.v * 0.22)))); }
    tah = null;
  }
  document.addEventListener("pointerup", pust);
  document.addEventListener("pointercancel", pust);

  /* ==================== MŘÍŽKA SVĚTEL ==================== */

  function kresliMriz(c, t, vlna) {
    var W = c.offsetWidth, H = c.offsetHeight, okno = c.dataset.mriz === "okno", d = 2;
    if (!W) return;
    if (c.width !== W * d) { c.width = W * d; c.height = H * d; }
    var hz = okno ? +c.dataset.hz : 20, sx = +c.dataset.sx * (okno ? 1 : W), g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    var w = Math.PI / 6, R = okno ? 30 : 26, K = okno ? 46 : W > 500 ? 62 : 40, zdvih = okno ? 15 : 11, cy = H * 0.5;
    for (var r = 0; r < R; r++) {
      var s = r / (R - 1), y0 = hz + (H - hz) * Math.pow(s, 1.55), sp = 0.62 + 0.75 * s;
      for (var k = -8; k <= K + 8; k++) {
        var u = k / K, x = W * (0.5 + (u - 0.5) * sp * 1.7);
        if (x < -4 || x > W + 4) continue;
        var v = Math.sin(u * 9 + s * 5 - t * w * 2) * 0.5 + Math.sin(u * 4 - s * 8 + t * w) * 0.35 + Math.sin(s * 13 - t * w * 3) * 0.15, n;
        if (okno) n = Math.exp(-Math.pow((x - sx) / (W * (0.1 + 0.12 * s)), 2));
        else {
          var dx = (x - sx) / W, dy = (y0 - cy) / H * 0.55, q = Math.sqrt(dx * dx + dy * dy);
          if (vlna) v += vlna * Math.sin(q * 38 - t * 7) * Math.exp(-q * 3.2) * 0.9;
          n = Math.exp(-q * q * 26);
        }
        var up = Math.max(0, Math.min(1.3, v)), y = y0 - v * (3 + zdvih * s), m = Math.min(1, n * 0.92 + up * 0.32);
        g.fillStyle = "rgba(" + Math.round(118 + 137 * m) + "," + Math.round(92 + 44 * m) + "," + Math.round(240 - 130 * m) + "," + Math.min(1, 0.29 + up * 0.52 + n * 0.32).toFixed(2) + ")";
        g.beginPath();
        g.arc(x, y, 0.8 + 1.1 * s + up * 1.1, 0, 6.3);
        g.fill();
      }
    }
  }

  /* ==================== STAVBA SCÉN PODLE DISPLEJE ==================== */

  var SCENY = { dnes: scenaDnes, cile: scenaCile, hodnoty: scenaHodnoty, techniky: scenaTechniky, denik: scenaDenik, pripominky: scenaPripominky, vysvetlivky: scenaVysvetlivky, brana: scenaBrana };
  var VYSKY = { cile: 664, hodnoty: 640, techniky: 620, pripominky: 620, vysvetlivky: 640, brana: 640 };
  var naSirku = window.matchMedia("(min-width: 1000px) and (orientation: landscape)");
  var otisky = {};

  function obal(jmeno) { return document.querySelector('.scena[data-scena="' + jmeno + '"]'); }
  function meritko(jmeno) { return parseFloat(obal(jmeno).style.getPropertyValue("--k")) || 1; }

  function postav(jmeno, znovu) {
    var el = obal(jmeno), sirka = el && el.clientWidth;
    if (!sirka) return;
    var mobil = window.innerWidth < 600, typ = mobil ? "mobil" : naSirku.matches ? "sirka" : "tablet", zaklad = mobil ? 393 : 800, vyska = 0;
    if (jmeno === "kouc" && typ === "sirka") { zaklad = 620; vyska = Math.round(el.clientHeight / (sirka / 620)); }
    if (typ === "sirka" && VYSKY[jmeno]) vyska = Math.max(0, Math.min(420, Math.round(window.innerHeight / (sirka / 800) - VYSKY[jmeno])));
    var k = sirka / zaklad, otisk = typ + "|" + vyska + "|" + JSON.stringify(data[jmeno] && jmeno !== "cile" ? Object.assign({}, data[jmeno], { vybrana: 0, sviti: 0 }) : "");
    el.style.setProperty("--k", k.toFixed(4));
    el.dataset.typ = typ;
    if (otisky[jmeno] === otisk && !znovu) return;
    otisky[jmeno] = otisk;
    var kresba = el.querySelector(".kresba");
    kresba.innerHTML = jmeno === "kouc" ? scenaKouc(typ, vyska) : SCENY[jmeno](mobil, vyska);
    var prvni = kresba.querySelector("svg");
    if (prvni && jmeno !== "kouc") el.style.setProperty("--h", prvni.dataset.vyska || prvni.getAttribute("height"));
    if (jmeno === "kouc") { el.style.setProperty("--h", kruh.c.h); el.style.setProperty("--sill", kruh.c.sill); oznacTema(); kresliKnihy(0); }
    if (jmeno === "cile") ukazKrok(data.cile.krok);
    if (jmeno === "techniky") vyberKnihu(data.techniky.vybrana || data.techniky.aktualni || "modelovani");
    if (jmeno === "hodnoty") vyberHodnotu(data.hodnoty.vybrana);
    if (klid.matches) jednou();
  }
  function aktivni() {
    if (document.body.classList.contains("is-locked")) return "brana";
    var v = document.querySelector(".view.is-active");
    return v ? v.dataset.view : "";
  }
  function postavAktivni() { var a = aktivni(); if (a) postav(a); }

  function jednou() {
    var a = aktivni(), el = a && obal(a);
    if (!el) return;
    el.querySelectorAll("canvas[data-mriz]").forEach(function (c) { kresliMriz(c, 4.4, 0); });
    if (a === "kouc") { kruh.p = kruh.cil; kresliKnihy(0); }
  }

  /* jedna společná smyčka: hýbe se jen to, co je právě vidět */
  var minule = 0, sudy = false, naposled = "", dalsiKrok = 0, rucne = false;
  function smycka(ted) {
    requestAnimationFrame(smycka);
    var a = aktivni();
    if (a !== naposled) { naposled = a; postav(a); if (klid.matches) jednou(); }
    if (klid.matches) { minule = 0; return; }
    var dt = minule ? Math.min(0.05, (ted - minule) / 1000) : 0.016, t = ted / 1000;
    minule = ted;
    sudy = !sudy;
    if (a === "kouc" && kruh.c) {
      if (kruh.vstup) { kruh.vstup = false; kruh.p = kruh.cil - 5; }
      if (!tah || !tah.jede) { var w = 4.2; kruh.v += (-w * w * (kruh.p - kruh.cil) - 1.75 * w * kruh.v) * dt; kruh.p += kruh.v * dt; }
      kruh.vlna += (Math.min(1.6, Math.abs(kruh.v) * 0.55) - kruh.vlna) * Math.min(1, dt * 3);
      kresliKnihy(t);
    }
    if (a === "cile" && !rucne && ted > dalsiKrok) {
      if (dalsiKrok) ukazKrok(data.cile.krok % 12 + 1);
      dalsiKrok = ted + 2600;
    }
    if (sudy && a && obal(a)) obal(a).querySelectorAll("canvas[data-mriz]").forEach(function (c) { kresliMriz(c, t, "vlna" in c.dataset ? kruh.vlna : 0); });
  }

  /* ==================== DOTYKY ==================== */

  function vyberHodnotu(i) {
    var d = data.hodnoty, v = d.seznam[i];
    d.vybrana = i;
    document.querySelectorAll("[data-lucerna]").forEach(function (e) { e.classList.toggle("je-vybrana", !!v && Number(e.dataset.lucerna) === i); });
    document.querySelectorAll(".value-row").forEach(function (e, n) { e.classList.toggle("is-active", n === i); });
  }

  var tVrni, tCertina;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button, .value-row");
    if (!b) return;
    var d = b.dataset;
    if ("hladit" in d) {
      document.body.classList.add("jim-prede");
      clearTimeout(tVrni);
      tVrni = setTimeout(function () { document.body.classList.remove("jim-prede"); }, 2600);
    } else if ("certina" in d) {
      /* nezachytitelná */
      b.classList.add("je-pryc");
      clearTimeout(tCertina);
      tCertina = setTimeout(function () { b.classList.remove("je-pryc"); }, 5200);
    } else if ("lampa" in d) {
      obal("dnes").classList.toggle("je-zhasnuto");
    } else if (d.jdi) {
      window.showView(d.jdi);
    } else if ("klid" in d) {
      window.MinutaKlidu.spust();
    } else if (d.kniha) {
      if (aktivni() !== "techniky") window.showView("techniky");
      postav("techniky");
      vyberKnihu(d.kniha);
    } else if (d.krok) {
      rucne = true;
      ukazKrok(Number(d.krok));
    } else if (d.hodnota) {
      vyberHodnotu(Number(d.hodnota));
    } else if (b.classList.contains("value-row")) {
      vyberHodnotu(Array.prototype.indexOf.call(b.parentNode.children, b));
    } else if (d.prepni) {
      ohlas("pripominka", d.prepni);
    } else if (d.kruh) {
      if (performance.now() - dotazeno <= 250) return;
      if (Number(d.kruh) === kruh.i) ohlas("otevri", KNIHY[kruh.i][0]);
      else kruhJdi(Math.round(kruh.cil) + Math.round(rozdil(Number(d.kruh), kruh.cil)));
    } else if ("kruhDal" in d) kruhJdi(Math.round(kruh.cil) + 1);
    else if ("kruhZpet" in d) kruhJdi(Math.round(kruh.cil) - 1);
  });

  /* ==================== ROZHRANÍ PRO OSTATNÍ MODULY ==================== */

  function slij(jmeno, zmena) { Object.assign(data[jmeno], zmena); if (aktivni() === jmeno) postav(jmeno); }

  window.Svet = {
    na: function (jmeno, f) { (poslouchaci[jmeno] = poslouchaci[jmeno] || []).push(f); },
    dnes: function (zmena) { slij("dnes", zmena); },
    techniky: function (zmena) { slij("techniky", zmena); },
    hodnoty: function (seznam) { slij("hodnoty", { seznam: seznam, vybrana: 0 }); vyberHodnotu(0); },
    pripominka: function (id, sviti) {
      data.pripominky.sviti[id] = sviti;
      var e = document.querySelector('[data-lampicka="' + id + '"]');
      if (e) e.classList.toggle("je-sviti", sviti);
    },
    trezor: trezor,
    trezorOdemyka: trezorOdemyka,
    jimNaPolici: jimNaPolici,
    jimSpi: function () { return '<svg viewBox="-112 -112 250 186" aria-hidden="true">' + jim(0, 0, 1) + "</svg>"; },
    hvezdaObrys: OBRYS,
    tema: function (id) {
      var i = KNIHY.findIndex(function (k) { return k[0] === id; });
      if (i >= 0) kruhJdi(Math.round(kruh.cil) + Math.round(rozdil(i, Math.round(kruh.cil))), true);
    },
    zalozky: function (z) { kruh.zalozky = z; oznacTema(); },
    zamkniKruh: function (ano) { kruh.zamek = ano; },
    kocourPosloucha: function (ano) { document.body.classList.toggle("jim-posloucha", ano); },
    souhvezdi: souhvezdi,
  };

  /* postup vedeného rozhovoru jako souhvězdí */
  function souhvezdi(krok, celkem) {
    var w = 700, h = 48, vy = [0.7, 0.35, 0.55, 0.2, 0.5, 0.75, 0.4, 0.6, 0.25, 0.5, 0.3, 0.12], b = [];
    for (var i = 0; i < celkem; i++) b.push([Math.round(14 + i * (w - 28) / (celkem - 1)), Math.round(h * vy[i] * 0.8 + h * 0.1)]);
    var cara = function (q, a) { return q.length > 1 ? '<path d="M' + q.map(function (p) { return p.join(" "); }).join(" ") + '" fill="none" ' + a + "/>" : ""; };
    var s = cara(b.slice(Math.max(0, krok - 1)), 'stroke="#6a57a8" stroke-dasharray="2 5"') + cara(b.slice(0, krok), 'stroke="#e2667e" stroke-width="1.5"');
    b.forEach(function (p, i) {
      s += i < krok ? '<circle class="a tw" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === krok - 1 ? 16 : 10) + '" fill="url(#hotg)"/><path transform="translate(' + p[0] + " " + p[1] + ") scale(" + (i === krok - 1 ? 1 : 0.62) + ')" d="' + JISKRA + '" fill="#ffc6a4"/>' : '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#1c1540" stroke="#a48cf5" stroke-width="1.5"/>';
    });
    return '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Krok ' + krok + " z " + celkem + '">' + s + "</svg>";
  }

  /* ==================== START ==================== */

  var nejvyssi = 0, sirkaOkna = 0;
  function vyskaOkna() {
    var vv = window.visualViewport;
    var v = Math.round(vv ? vv.height : window.innerHeight);
    document.documentElement.style.setProperty("--vyska", v + "px");
    /* vysunutá klávesnice: spodní menu uhne, ať je víc místa na rozhovor */
    if (window.innerWidth !== sirkaOkna) { sirkaOkna = window.innerWidth; nejvyssi = 0; }
    nejvyssi = Math.max(nejvyssi, v);
    document.body.classList.toggle("ma-klavesnici", v < nejvyssi * 0.76 && !!document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName));
  }
  vyskaOkna();
  if (window.visualViewport) window.visualViewport.addEventListener("resize", vyskaOkna);
  window.addEventListener("resize", function () { vyskaOkna(); postavAktivni(); });
  klid.addEventListener("change", function () { postavAktivni(); jednou(); });
  requestAnimationFrame(smycka);
})();
