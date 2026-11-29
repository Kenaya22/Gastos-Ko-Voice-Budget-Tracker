# Gastos Ko — App Prompt

Copy this prompt into an AI coding assistant to rebuild, extend, or remix the app.

---

## Prompt

> Build **Gastos Ko**, a mobile-first **voice budget tracker** web app for Filipinos.
> Plain HTML, CSS and JavaScript only (no frameworks, no build step), installable as a **PWA** that works offline,
> hosted on **GitHub Pages** straight from a branch. All data is saved on the device (`localStorage`). No server, no login.
> Visual style: soft glass cards with blur, glowing teal→mint gradients with warm gold accents, a faint grid background, font Plus Jakarta Sans,
> pill buttons, a floating rounded tab bar, a glowing 3D-like mic button with pulsing halos and equalizer bars while listening,
> a gradient budget hero card with a progress ring, colored icon tiles per category, smooth staggered entrance animations and number count-up.
> UI language: **Tagalog / Taglish**. Currency: **₱ (PHP)**. Light and dark mode. Teal brand color `#0f766e`.
>
> Everything must work by **voice** (Web Speech API: `SpeechRecognition` to listen, `speechSynthesis` to talk back),
> with buttons and a text box as a fallback.
>
> ### Pages
>
> **1. Loading page (splash)**
> - App logo (rounded square, mic with a ₱ sign) that pops in, with pulsing rings around it.
> - "Gastos **Ko**" title + tagline *"Sabihin mo lang ang gastos mo."*
> - Progress bar with changing status text: *Binubuksan ang wallet… → Inihahanda ang mikropono… → Kinukuha ang mga boses… → Kinakarga ang mga gastos mo… → Handa na!*
> - Footer: *by K & A Studios · v2.1*. Takes about 2 seconds; tap to skip.
> - Goes to **Setup** if there is no budget yet, otherwise to **Home**.
>
> **2. Setup (voice budget wizard)**: a chat where the app asks out loud and the user answers by voice:
> 1. *"Magkano ang budget mo?"* understands `5000`, `5,000`, `5k`, *"limang libo"*.
> 2. *"Gaano katagal?"* understands *"isang linggo"*, *"15 araw"*, *"dalawang linggo"*, *"isang buwan"*,
>    *"hanggang sweldo"* (next 15th or end of month), *"hanggang katapusan"*.
> 3. *"Para saan?"* e.g. allowance, pang-bahay ("skip" is allowed).
> 4. Confirm: *"₱5,000 para sa 14 araw — Allowance. Mga ₱357 kada araw. Tama ba?"*. "Oo" saves; "hindi" starts over.
> - After each question is spoken, the mic turns on automatically. Quick-answer chips and a text box are shown too.
> - If the answer is not understood, the app explains with an example and asks again.
>
> **3. Home page**
> - Greeting by time of day (*Magandang umaga/hapon/gabi*), speaker on/off button.
> - Budget card: label, **remaining amount** (big), days left, date range, progress bar (turns orange at 80%, red when over),
>   stats: *kada araw* (daily allowance = budget left before today ÷ days left), *ngayon* (spent today), *nagastos* (total spent),
>   and a "pwede pang gastusin ngayon" meter.
> - Big mic button + command chips (*Magkano pa?, Ngayong araw, Saan napunta, Undo, Tulong*) + text box.
> - Category breakdown with bars and percentages.
> - Transaction list grouped by day (this budget / all). Tap an item to edit or delete.
> - Banner when the budget period has ended, with a "Bagong budget" button.
>
> **4. Calendar page (Kalendaryo)**
> - Month grid (Lin–Sab) with prev/next buttons and the month's total.
> - Each day shows its total spent; days inside the budget period are tinted; days over the daily allowance are red; today is outlined.
> - Tap a day to list its entries sorted by time, with notes. Tap an entry to edit (date, time, note).
> - Speaking on this page adds to the selected day unless another date is said.
>
> **5. Developer page**
> - Developer card: avatar "K&A", **K & A Studios**, "Developer · Gastos Ko", link to github.com/Kenaya22, footer "© K & A Studios".
> - About the app: name, version, tech used, where data is stored, link to the repo.
> - List of all voice commands.
> - Settings: voice language (Tagalog / English PH / English US), speech speed, talk-back on/off, test voice, new budget.
> - Diagnostics: voice input/output support, offline support, installed or not, transaction count, storage used.
> - Data: export CSV, backup JSON, restore JSON, install app, erase everything (with confirmation).
>
> Bottom tab bar: 🏠 Home · 📅 Kalendaryo · 🎤 (big center mic) · 🎯 Budget · 👨‍💻 Developer.
>
> ### Voice commands (Home)
> | Say | Does |
> |---|---|
> | "Jollibee 180", "pamasahe 25", "kuryente 1,500", "kape 120 kahapon" | Add an expense (auto category and date) |
> | "Breakfast silog on Tuesday 9:10 am is 150 note with Ana" | Expense with date, time and note |
> | "Dinner kahapon alas siyete ng gabi 300", "merienda 3 ng hapon 60" | Tagalog date/time |
> | "Budget 5000", "Budget 5000 para sa isang linggo", "set budget to 8000 for 2 weeks" | Set the budget by voice |
> | "Magkano nagastos ko noong Martes?" | Spending on that day |
> | "Kalendaryo" | Open the calendar |
> | "Sweldo 15000", "bonus 2000" | Add income |
> | "Magkano pa natitira?" / "How much is left?" | Speak remaining budget, days left, daily allowance |
> | "Magkano nagastos ko ngayon?" | Speak today's spending vs today's allowance |
> | "Saan napunta?" | Speak top 3 categories |
> | "Undo" / "Burahin yung huli" | Delete the last entry |
> | "Dagdag budget 500" | Add to the budget |
> | "Bagong budget" | Restart the setup wizard |
> | "Tahimik" / "Magsalita ka" | Talk-back off / on |
> | "Developer" / "Home" | Switch page |
> | "Tulong" | List commands |
>
> After adding an expense the app replies out loud, e.g. *"Nai-save. Jollibee, 180 pesos. Natitira: 4820 pesos."*,
> and warns when over the daily or total budget.
>
> ### Understanding speech
> - Amounts: digits with commas/decimals, `k` suffix, Tagalog and English number words
>   (*isa, dalawa… sampu, dalawampu… daan, libo*; *one… hundred, thousand*).
> - Categories by keyword: Pagkain (jollibee, kape, lunch…), Transportasyon (jeep, grab, pamasahe…), Bills (meralco, load, upa…),
>   Grocery (palengke, puregold…), Shopping (shopee, damit…), Kalusugan (gamot…), Libangan (sine, netflix…),
>   Edukasyon (tuition, baon…), Pamilya (padala…), Iba pa.
> - Income words: sweldo, sahod, kita, bonus, benta, refund.
> - Dates: "kahapon", "kamakalawa", weekdays in English/Tagalog ("on Tuesday", "noong Martes" = most recent), "November 25", "the 15th".
> - Times: "9:10 am", "910 am", "9 pm", "alas nuwebe ng umaga", "alas dose y media", "3 ng hapon". Time is removed before reading the amount, so "910 am is 150" = ₱150 at 9:10.
> - Notes: everything after "note", "tala", "paalala" or "memo".
> - Pick the speech alternative that contains an amount.
>
> ### Files
> `index.html` (all pages), `style.css`, `parser.js` (amounts, categories, durations, yes/no, commands; also runs in Node for tests),
> `voice.js` (speak/listen helpers), `app.js` (pages, wizard, commands, storage), `sw.js` (offline cache),
> `manifest.webmanifest`, icons, `test.js` (run with `node test.js`).

---

## Ideas for the next phase
- Wake word / hands-free mode ("Hey Gastos").
- Savings goals ("Ipon para sa cellphone, 15,000 sa 3 buwan").
- Recurring bills reminders (Meralco every 5th).
- Charts per week, compare with the previous budget.
- Sync between phones (needs a backend).
