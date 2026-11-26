[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/verrysimatupang99/saku-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/verrysimatupang99/saku-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=best-household-budget-site-20261126-1457)

# SAKU — meja uang keluarga

SAKU is a household-budget desk for an Indonesian family: a fast, dependency-free static site (plain HTML, CSS and ES modules — no framework, no build step, no network requests) that actually keeps a budget rather than just talking about one. It ships filled with the fully worked sample ledger of **Keluarga Prasetyo, Jakarta Selatan — 2 adults + 2 kids, November 2026**, so every screen is alive with consistent figures in Rupiah.

## What is inside

- **Dasbor** — this-month budget vs actual with pace-aware progress bars, a six-month income vs expense trend, a cash-flow waterfall of where the salary goes, upcoming bills with countdowns, savings-goal rings, a safe-to-spend-today figure and the latest transactions.
- **Anggaran** — a zero-based budget planner: editable envelope amounts with live totals, 50/30/20 needs/wants/savings gauge adapted for Indonesian city households, envelope cards, copy-last-month and reset actions.
- **Transaksi** — the expense ledger: 60+ realistic seeded transactions (Pasar Santa groceries, Gojek, PLN, PDAM, BPJS, SPP sekolah, arisan, bensin motor, Indomaret, e-commerce), a working add-transaction form, category filter chips, search, sorting and paging.
- **Laporan** — spending reports: category donut, month-over-month bars, top payees, average daily spend and a ranked where-the-money-went list with shares.
- **Tujuan** — savings goals: emergency fund measured in months of expenses, plus motor, school-fee and mudik/Lebaran sinking funds, each with progress rings, monthly contribution plans and projected completion dates.
- **Tagihan** — recurring bills and debts: due-date countdowns (KPR BTN, PLN pascabayar, arisan, SPP, PDAM, BPJS), mark-as-paid tracking and a KPR mortgage payoff projection.
- **Panduan** — practical money guides written as real articles: splitting a payday, building a 3–6 month dana darurat, how arisan works, BPJS vs private insurance, 50/30/20 for Indonesian households, cutting bensin and ojek costs.
- **Tentang** — methodology, data-stays-in-your-browser honesty and a glossary.

All charts (trend lines, donut, bars, waterfall, progress rings) are hand-rolled inline SVG; figures use tabular numerals and `Rp 4.250.000` formatting. State lives in memory with optional localStorage persistence — nothing ever leaves the browser.

## Running it

```
node serve.ts
```

then open http://localhost:8080. Any static file server pointed at `app/` works just as well.

## Handing it in

```
node main.ts                # writes /output (or $MAKEFUN_OUTPUT_DIR / --output dir)
node tools/check.mjs        # contract checks: no network refs, links resolve, byte budgets
node tools/verify.mjs       // click-through: every route renders, controls work, no console errors
node tools/shoot.mjs        # re-captures the screenshots in screenshots/
```

`main.ts` copies `app/` and `screenshots/` into the output directory and regenerates `dossier.json` with the kit's `buildDossier`; running it twice produces byte-identical trees.

## Repository layout

```
app/            the site: index.html, css/, js/ (router, state, charts, data, views)
screenshots/    the four contact-sheet images
tools/          check.mjs, verify.mjs, shoot.mjs
main.ts         deterministic hand-in program
serve.ts        dev server
vendor/         the make.fun kit's buildDossier (byte-identical to the kit)
```

<sub>Entered on [make.fun](https://make.fun/?ref=&amp;utm_source=github&amp;utm_medium=readme&amp;utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
