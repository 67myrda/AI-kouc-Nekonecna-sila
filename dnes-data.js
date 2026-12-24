/* ============================================================
   AI kouč – Nekonečná síla
   dnes-data.js — Dnes obrazovka: skutečné datum, řada dní,
   dnešní kroky (hrnky), doporučený koncept dne z reálných dat.
   ============================================================ */

import { app, auth } from "./firebase-init.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const db = getFirestore(app);

const CONCEPTS = [
  { slug: "modelovani", title: "Modelování", desc: "Pokud někdo dosáhl mimořádného výsledku, jeho cesta je opakovatelná: přesvědčení, fyziologie, mentální syntaxe." },
  { slug: "stav", title: "Stav", desc: "Tvé výsledky vychází ze stavu, ve kterém jednáš. Stav lze vědomě měnit fyziologií i zaměřením pozornosti." },
  { slug: "presvedceni", title: "Přesvědčení", desc: "Sedm posilujících přesvědčení, která fungují jako filtr reality a nasměrovávají chování." },
  { slug: "kotveni", title: "Kotvení", desc: "Smyslový spouštěč, který kdykoli vyvolá zdrojný emocionální stav." },
  { slug: "komunikace", title: "Komunikace", desc: "Raport, zrcadlení a agreement frame jako základ ovlivňování bez manipulace." },
];

const dateEl = document.getElementById("today-date");
const greetEl = document.getElementById("today-pozdrav");
const streakEl = document.getElementById("stat-streak");
const stepsEl = document.getElementById("stat-today-steps");
const stepsWordsEl = document.getElementById("today-kroky-slovy");
const badgeEl = document.getElementById("today-concept-badge");
const titleEl = document.getElementById("today-concept-title");
const descEl = document.getElementById("today-concept-desc");
const startBtn = document.getElementById("today-start-btn");
const otherBtn = document.getElementById("today-other-btn");

/* ---- dnešní datum a pozdrav podle hodiny ---- */
const DAYS = ["Neděle", "Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota"];
const MONTHS = ["ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"];
function greeting(hour) {
  if (hour >= 5 && hour < 10) return "Dobré ráno";
  if (hour >= 10 && hour < 17) return "Dobrý den";
  if (hour >= 17 && hour < 23) return "Dobrý večer";
  return "Klidnou noc";
}
function renderDate() {
  const now = new Date();
  if (dateEl) dateEl.textContent = DAYS[now.getDay()] + " " + now.getDate() + ". " + MONTHS[now.getMonth()];
  if (greetEl) greetEl.textContent = greeting(now.getHours());
}
renderDate();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderDate();
});

/* ---- dnešní kroky: tři hrnky na polici, hotový krok = plný a kouří se z něj ---- */
const STEPS = ["koncept", "kouc", "cile"];

function renderSteps(progress) {
  const done = STEPS.filter((k) => progress?.[k]).length;
  if (stepsEl) stepsEl.textContent = done + "/3";
  if (stepsWordsEl) stepsWordsEl.textContent = done === 3 ? "všechny 3 kroky" : done + " ze 3 kroků";
  STEPS.forEach((k) => {
    document.getElementById("krok-" + k)?.classList.toggle("je-hotovo", !!progress?.[k]);
    const stateEl = document.getElementById("krok-" + k + "-stav");
    if (stateEl) stateEl.textContent = progress?.[k] ? "hotovo" : "čeká";
  });
}

/* ---- doporučený koncept dne ----
   Priorita 1: koncept, který se naposledy reálně začal probírat s koučem
   (lastConceptDiscussed, uloženo v ai-coach.js při startu lekce) — pokud
   ještě není označen jako splněný. Tohle plní slib appky "navrhuju podle
   toho, co jsme naposledy probírali".
   Priorita 2 (fallback, vždy funguje): první nesplněný koncept v pořadí —
   platí pro nové uživatele i pro stav, kdy poslední probíraný koncept už
   je hotový. */
let currentConcept = null;
let currentConceptIsContinuation = false;

function renderSuggestedConcept(concepts, lastConceptDiscussed) {
  const lastSlug = lastConceptDiscussed?.slug || null;
  const continuation =
    lastSlug && !concepts?.[lastSlug] ? CONCEPTS.find((c) => c.slug === lastSlug) : null;

  const next = continuation || CONCEPTS.find((c) => !concepts?.[c.slug]);
  currentConcept = next || null;
  currentConceptIsContinuation = !!continuation;
  window.Svet.dnes({ aktualni: next ? next.slug : null });
  window.Svet.techniky({ aktualni: next ? next.slug : null });

  if (!next) {
    if (badgeEl) badgeEl.textContent = "Všech pět knih přečteno";
    if (titleEl) titleEl.textContent = "Skvělá práce";
    if (descEl) descEl.textContent = "Můžeš si s koučem povídat o čemkoli, nebo se ke kterékoli knize vrátit.";
    if (startBtn) startBtn.textContent = "Otevřít kouče";
    return;
  }

  if (badgeEl) {
    badgeEl.textContent = currentConceptIsContinuation ? "Kniha se záložkou" : "Kniha na dnešek";
  }
  if (titleEl) titleEl.textContent = next.title;
  if (descEl) descEl.textContent = next.desc;
  if (startBtn) {
    startBtn.textContent = currentConceptIsContinuation ? "Pokračovat v lekci" : "Spustit lekci";
  }
}

startBtn?.addEventListener("click", () => {
  if (currentConcept) {
    window.dispatchEvent(new CustomEvent("concept-coach-start", {
      detail: { slug: currentConcept.slug, title: currentConcept.title, desc: currentConcept.desc },
    }));
  } else if (window.showView) {
    window.showView("kouc");
  }
});

otherBtn?.addEventListener("click", () => {
  if (window.showView) window.showView("techniky");
});

/* ---- napojení na Firestore ---- */
let unsubscribe = null;

onAuthStateChanged(auth, (user) => {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
  if (!user) {
    renderSteps(null);
    renderSuggestedConcept({});
    return;
  }

  const ref = doc(db, "users", user.uid);
  unsubscribe = onSnapshot(
    ref,
    (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const todayStr = (() => {
        const d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      })();

      if (streakEl) streakEl.textContent = data.totalActiveDays ? data.totalActiveDays + ". den s koučem" : "začínáme";

      const progress = data.dailyProgress && data.dailyProgress.date === todayStr ? data.dailyProgress : null;
      renderSteps(progress);
      window.dispatchEvent(new CustomEvent("ai-kouc-stav", { detail: { cviceniHotovo: !!progress?.koncept } }));

      renderSuggestedConcept(data.concepts || {}, data.lastConceptDiscussed || null);
    },
    (err) => console.error("Dnes: sync chyba:", err)
  );
});
