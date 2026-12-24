/* ============================================================
   AI kouč – Nekonečná síla
   journal.js — Deník: zápis milníků (koncept/kouč/cíl/trezor)
   a jejich zobrazení jako feed na záložce "Deník & Trezor snů".
   time-vault.js dál zapisuje typ "vault" přímo (existující kód),
   tenhle modul přidává zápis pro koncepty/lekce/cíle a vykreslení.
   ============================================================ */

import { app, auth } from "./firebase-init.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { formatCoachText } from "./text-kouce.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const db = getFirestore(app);

const ICONS = {
  koncept: "#icon-concepts",
  kouc: "#icon-coach",
  cile: "#icon-goals",
  vault: "#icon-capsule",
  hodnoty: "#icon-values",
  zapis: "#icon-zapis",
};

/**
 * Zapíše milník do Deníku. Volitelně použij z jiných modulů
 * (firestore-data.js, ai-coach.js) při dokončení konceptu, startu
 * lekce, uložení cíle apod. Chyby jen logujeme — zápis do deníku
 * nikdy nesmí shodit hlavní akci (např. uložení cíle), proto own
 * try/catch a žádný throw ven.
 *
 * @param {"koncept"|"kouc"|"cile"|"vault"} type
 * @param {string} title - krátký popisek, zobrazí se ve feedu
 */
export async function writeJournalEntry(type, title) {
  const user = auth.currentUser;
  if (!user || !title) return;
  try {
    await addDoc(collection(db, "users", user.uid, "journalEntries"), {
      type,
      title,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error("Zápis do deníku selhal:", err);
  }
}

/**
 * Uloží vlastní zápis (nebo myšlenku od kouče) i s textem. Na rozdíl od
 * milníků tady člověk na výsledek čeká, proto se chyba posílá ven.
 */
export async function addJournalNote(title, text) {
  const user = auth.currentUser;
  if (!user) throw new Error("Nejsi přihlášen/a.");
  await addDoc(collection(db, "users", user.uid, "journalEntries"), {
    type: "zapis",
    title,
    text,
    createdAt: serverTimestamp(),
  });
}

const feedEl = document.getElementById("journal-feed");
const emptyEl = document.getElementById("journal-empty");

function formatDate(ts) {
  if (!ts || typeof ts.toDate !== "function") return "";
  const d = ts.toDate();
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str == null ? "" : String(str);
  return div.innerHTML;
}

function renderFeed(entries) {
  if (!feedEl) return;
  if (!entries.length) {
    feedEl.innerHTML = "";
    if (emptyEl) emptyEl.style.display = "";
    return;
  }
  if (emptyEl) emptyEl.style.display = "none";
  feedEl.innerHTML = entries
    .map((e, i) => {
      const icon = ICONS[e.type] || ICONS.koncept;
      if (e.text) {
        return `
        <details class="journal-entry journal-entry--zapis" data-type="zapis">
          <summary>
            <span class="journal-entry__icon"><svg><use href="${icon}"/></svg></span>
            <span class="journal-entry__body">
              <span class="journal-entry__title">${escapeHtml(e.title || "Můj zápis")}</span>
              <span class="journal-entry__ukazka">${escapeHtml(plain(e.text).slice(0, 160))}</span>
              <span class="journal-entry__date">${formatDate(e.createdAt)}</span>
            </span>
          </summary>
          <div class="journal-entry__text" data-index="${i}"></div>
          <button type="button" class="btn--tichy" data-smazat="${escapeHtml(e.id)}">Smazat zápis</button>
        </details>`;
      }
      return `
        <div class="journal-entry" data-type="${escapeHtml(e.type)}">
          <div class="journal-entry__icon"><svg><use href="${icon}"/></svg></div>
          <div class="journal-entry__body">
            <div class="journal-entry__title">${escapeHtml(e.title || "Zápis")}</div>
            <div class="journal-entry__date">${formatDate(e.createdAt)}</div>
          </div>
        </div>`;
    })
    .join("");
  feedEl.querySelectorAll("[data-index]").forEach((el) => el.append(formatCoachText(entries[Number(el.dataset.index)].text)));
}

const plain = (text) => String(text).replace(/[*#_]+/g, "").replace(/\s+/g, " ").trim();

// mazání na dvě ťuknutí
feedEl?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-smazat]");
  const user = auth.currentUser;
  if (!btn || !user) return;
  if (!btn.classList.contains("je-ostre")) {
    btn.classList.add("je-ostre");
    btn.textContent = "Opravdu smazat?";
    setTimeout(() => { btn.classList.remove("je-ostre"); btn.textContent = "Smazat zápis"; }, 5000);
    return;
  }
  btn.disabled = true;
  try {
    await deleteDoc(doc(db, "users", user.uid, "journalEntries", btn.dataset.smazat));
  } catch (err) {
    console.error("Smazání zápisu selhalo:", err);
    btn.disabled = false;
    alert("Smazání se nezdařilo. Zkus to prosím znovu.");
  }
});

/* ==================== VLASTNÍ ZÁPIS ====================
   Každý den jiná otázka, na kterou se dá odpovědět jednou větou. */

const OTAZKY = [
  "Co se dnes povedlo, i kdyby to byla maličkost?",
  "Za co je dnes na místě poděkovat?",
  "Co ti dnes dalo energii a co ji vzalo?",
  "Co by dnešek udělalo o kousek lepším?",
  "Jaké přesvědčení ti dnes pomohlo?",
  "Kdy ti dnes bylo dobře a co tomu předcházelo?",
  "Co chceš zítra udělat jako první?",
  "Komu dnes stálo za to naslouchat?",
  "Co se dá na dnešku pochválit?",
  "Jaký drobný krok tě posunul k cíli?",
  "Co ti dnes připomnělo, na čem opravdu záleží?",
  "Co už můžeš pustit z hlavy?",
  "Čemu ses dnes zasmál/a?",
  "Co by sis z dneška chtěl/a zapamatovat za rok?",
];
const noteEl = document.getElementById("zapis-text");
const noteBtn = document.getElementById("zapis-ulozit");
const questionEl = document.getElementById("zapis-otazka");

function showQuestion() {
  const now = new Date();
  const day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (questionEl) questionEl.textContent = OTAZKY[day % OTAZKY.length];
}
showQuestion();
document.addEventListener("visibilitychange", () => { if (!document.hidden) showQuestion(); });

const renderNoteBtn = () => { noteBtn.disabled = !noteEl.value.trim(); };
noteEl?.addEventListener("input", renderNoteBtn);
noteBtn?.addEventListener("click", async () => {
  const text = noteEl.value.trim();
  if (!text) return;
  noteBtn.disabled = true;
  try {
    await addJournalNote("Můj zápis", text);
    noteEl.value = "";
    noteBtn.textContent = "Uloženo ✓";
    setTimeout(() => { noteBtn.textContent = "Uložit zápis"; }, 2000);
  } catch (err) {
    console.error("Uložení zápisu selhalo:", err);
    alert("Uložení se nezdařilo. Zkus to prosím znovu.");
  } finally {
    renderNoteBtn();
  }
});

let unsubscribe = null;

onAuthStateChanged(auth, (user) => {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
  if (!user) {
    renderFeed([]);
    return;
  }
  const q = query(
    collection(db, "users", user.uid, "journalEntries"),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  unsubscribe = onSnapshot(
    q,
    (snap) => {
      renderFeed(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.error("Načtení Deníku selhalo:", err);
    }
  );
});
