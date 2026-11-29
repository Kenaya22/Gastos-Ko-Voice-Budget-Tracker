# 💸 Gastos Ko — Voice Budget Tracker

**Sabihin mo lang ang gastos mo.** Tap the mic, say *"Jollibee 180"* or *"pamasahe 25"*, and it's saved and categorized automatically.

## Pages
- **Loading** — animated splash screen
- **Setup** — the app *asks you by voice*: how much is your budget, how long (1 week, 15 days, *hanggang sweldo*…), and what it's for
- **Kalendaryo** — month calendar with daily totals; tap a day to see entries with time & notes, or add to that day by voice
- **Home** — remaining budget, daily allowance, today's spending, categories, transactions, big mic
- **Developer** — about the developer & app, voice commands, settings, diagnostics, backup

## Voice commands
| Say | Does |
|---|---|
| "Jollibee 180", "pamasahe 25", "kape 120 kahapon" | add expense (auto category) |
| "Breakfast silog on Tuesday 9:10 am is 150 note with Ana" | expense with date, time & note |
| "Dinner kahapon alas siyete ng gabi 300" | Tagalog date & time |
| "Budget 5000" / "Budget 5000 para sa isang linggo" | set budget by voice |
| "Magkano nagastos ko noong Martes?" | spending on that day |
| "Kalendaryo" | open calendar |
| "Sweldo 15000" | add income |
| "Magkano pa natitira?" | remaining + daily allowance |
| "Magkano nagastos ko ngayon?" | today's spending |
| "Saan napunta?" | top categories |
| "Undo" | delete last entry |
| "Dagdag budget 500" | add to budget |
| "Bagong budget" | new budget (voice setup) |
| "Tahimik" / "Magsalita ka" | talk-back off / on |
| "Tulong" | help |

The app talks back with the answer. Buttons and typing work too.
Full app spec / AI prompt: [PROMPT.md](PROMPT.md)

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
