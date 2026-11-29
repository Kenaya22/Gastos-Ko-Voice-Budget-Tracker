# 💸 Gastos Ko — Voice Budget Tracker

**Sabihin mo lang ang gastos mo.** Tap the mic, say *"Jollibee 180"* or *"pamasahe 25"*, and it's saved and categorized automatically.

## Features
- 🎤 **Voice input** in Tagalog, Taglish or English (Chrome / Android / Edge)
- 🧠 Understands `1,500`, `2.5k`, *"isang libo limang daan"*, *"kahapon"* (yesterday)
- 🏷️ Auto-categories: Pagkain, Transportasyon, Bills, Grocery, Shopping, Kalusugan, Libangan, Edukasyon, Pamilya
- 💰 Income detection (*sweldo, sahod, bonus…*)
- 📊 Monthly budget, remaining balance, daily allowance, 80% / over-budget warnings
- ✏️ Tap any item to edit; ✕ to delete
- ⬇️ Export CSV (opens in Excel / Google Sheets), backup & restore JSON
- 📲 Installable app (PWA), works offline. Data stays on your device.

## Open / Share
- **Live link (after GitHub Pages is on):** `https://kenaya22.github.io/Gastos-Ko-Voice-Budget-Tracker/`
- **Download ZIP:** Code ▸ *Download ZIP* on GitHub, then open `index.html`
  (voice needs the app served over https, e.g. the live link above)

### Turn on the live link (one time)
Repo **Settings ▸ Pages ▸ Source: Deploy from a branch ▸** pick this branch, folder **/ (root)** ▸ **Save**.
Wait 1–2 minutes and the live link works.

### Install on your phone
Open the live link in Chrome ▸ tap **📲 I-install** (or menu ▸ *Add to Home screen*).
On iPhone: Safari ▸ Share ▸ *Add to Home Screen*.

## Develop
```bash
python3 -m http.server 8000   # then open http://localhost:8000
node test.js                  # parser tests
```
No build step, no dependencies: plain HTML, CSS and JS.
