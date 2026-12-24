/* ============================================================
   AI kouč – Nekonečná síla
   text-kouce.js — z odpovědi kouče udělá čitelný text: odstavce,
   odrážky, číslované kroky, tučné a kurzívu. Skládá se jen z prvků
   vytvořených tady, text od kouče se nikdy nevkládá jako HTML.
   ============================================================ */

function inline(target, text) {
  const pattern = /\*\*([^*\n]+)\*\*|__([^_\n]+)__|(?<![\w*])\*([^*\s][^*\n]*)\*(?![\w*])/g;
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    target.append(text.slice(last, m.index));
    const el = document.createElement(m[3] ? "em" : "strong");
    el.textContent = m[1] || m[2] || m[3];
    target.append(el);
    last = m.index + m[0].length;
  }
  target.append(text.slice(last));
}

export function formatCoachText(text) {
  const out = document.createElement("div");
  out.className = "text-kouce";
  let paragraph = null;
  let list = null;
  String(text || "").trim().split("\n").forEach((raw) => {
    const line = raw.trim();
    if (!line || /^([-*_])\1{2,}$/.test(line)) {
      paragraph = null;
      return;
    }
    const heading = /^#{1,6}\s+(.+)$/.exec(line);
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    const number = /^(\d{1,2})[.)]\s+(.+)$/.exec(line);
    if (heading) {
      const el = document.createElement("p");
      el.className = "text-kouce__nadpis";
      inline(el, heading[1].replace(/\*\*/g, ""));
      out.append(el);
      paragraph = list = null;
    } else if (bullet || number) {
      const tag = bullet ? "UL" : "OL";
      if (!list || list.tagName !== tag) {
        list = document.createElement(tag);
        if (number) list.start = Number(number[1]);
        out.append(list);
      }
      const li = document.createElement("li");
      inline(li, bullet ? bullet[1] : number[2]);
      list.append(li);
      paragraph = null;
    } else {
      list = null;
      if (paragraph) paragraph.append(document.createElement("br"));
      else {
        paragraph = document.createElement("p");
        out.append(paragraph);
      }
      inline(paragraph, line);
    }
  });
  return out;
}
