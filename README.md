# AI kouč – Nekonečná síla

Osobní appka na procvičování technik z knihy Nekonečná síla (Anthony Robbins)
formou nepravidelných denních lekcí s AI koučem.

Dovnitř se jde přes Google účet, seznam povolených e-mailů je uzavřený. Data jsou
ve Firestore, kouč odpovídá přes Cloudflare Worker. Při každé změně JS nebo CSS
zvyš `?v=N` v `index.html` (a u importů `journal.js` a `values-coach.js` všude stejně).

## Soubory appky

- `index.html` — struktura appky + přihlašovací brána
- `style.css` — veškeré styly (vzhled „Světlo v okně“)
- `svet.js` — kreslené scény všech záložek a jejich pohyb; data do nich posílají ostatní moduly přes `window.Svet`
- `certina.svg`, `certina-hlava.svg`, `hvezda.svg` — obrázky použité ve scénách
- `sejf-*.webp` — trezory (zavřený, prázdný, otevřený, dvířka a kolo pro odemykání)
- `app.js` — navigace mezi sekcemi, přehrávání spotu
- `ai-coach.js` — rozhovory s koučem, `text-kouce.js` — odstavce a odrážky v odpovědích
- `journal.js`, `time-vault.js` — deník s vlastními zápisky a Trezor snů
- `pripominky.js` — vzkazy na Dnes a odkazy do Google Kalendáře; volby jsou jen v zařízení
- `klid.js` — minuta klidu (pět dechů)
- `spot-na-sirku.mp4`, `spot-na-vysku.mp4` + stejnojmenné `.webp` — spot ve Vysvětlivkách
- `firebase-init.js` — přihlášení přes Google, kontrola seznamu povolených e-mailů

## Nutné nastavení ve Firebase (jednorázově)

1. Authentication → Sign-in method → povolit Google
2. Authentication → Settings → Authorized domains → přidat `67myrda.github.io`

## Nasazení

GitHub Pages z větve `main`, adresa https://nekonecnasila.tahax67.eu.
Co se dostane do `main`, je za chvíli venku.
