# UI Audit

## 1. Files and screens

- `index.html` — Main app shell: header, side panel, page container and 5-slot bottom nav.
- `admin.html` — Separate Admin console page shell (feature flags, users, plans, label templates).
- `account.js` — Account/profile screen and plan/subscription entry points.
- `admin-labels.js` — Admin screen for publishing and assigning label templates (free/paid).
- `admin.js` — Admin console logic: user search, plan assignment and feature-flag toggles.
- `backup.js` — Settings > Backup screen: JSON export/import and restore.
- `barcode.js` — No screen; barcode/QR generation helpers used by labels and UPI QR.
- `billing.js` — POS Billing screen (`#billing`): item tiles, cart, calculator billing and save bill.
- `boot.js` — No screen; bootstraps the app and injects icons.
- `catalog.js` — Item catalog/master screen used by inventory and billing.
- `cloud.js` — No screen; Firebase auth, profile, feature flags (`MexigoAccess`) and sync engine.
- `core.js` — App shell behaviour: header, drawer, themes, `openSheet()` dialogs, routes and bottom nav.
- `docstudio.js` — A4 Document Studio: Tax Invoice (`#a4templates`), Quotation, Delivery Challan/E-Way Bill and Credit Note screens.
- `firebase-config.js` — No screen; Firebase project configuration.
- `gdrive.js` — Google Drive backup/restore feature.
- `icons.js` — No screen; shared icon definitions.
- `kot.js` — Kitchen Order Ticket (KOT) screen/print feature.
- `labeldesign.js` — Label Studio (`#labels`): template browser, canvas editor, preview and label printing.
- `ledger.js` — Party ledger/khata statement screen (`#party`).
- `native.js` — No screen; Android bridge for printing and hardware actions.
- `people.js` — Parties screens: Customers, Suppliers and the `#parties` overview.
- `phase1.js` — Home dashboard helpers for the Phase 1 home/navigation experience.
- `print.js` — No screen; thermal receipt templates, A4 renderers, label languages and Print Queue.
- `pwa.js` — No screen; PWA install prompt and service-worker registration.
- `reports.js` — Home dashboard (`V.home`) and reports/overview screens.
- `returns.js` — Sales return / credit-note entry feature.
- `settings.js` — Settings screen: printer profile, UPI QR, calibration, Label Studio and backup entries.
- `stock.js` — Inventory/Stock screen (`#stock`): stock list, adjustments, low-stock and purchase entry.
- `sw.js` — No screen; service worker caching for offline use.
- `thermal.js` — No screen; thermal printer transport (BLE, USB, RawBT).

## 2. Print and PDF

All output is HTML + the browser print dialog (or ESC/POS bytes). There is no PDF library: every "Download PDF" button just opens the print dialog and expects the user to choose **Save as PDF**.

### 2.1 Which file / function generates each document

| Document | HTML / byte generator | Print entry point | PDF path |
|---|---|---|---|
| Thermal bill (and KOT) | `print.js` `Print.model()` (line 15) → `Print.txt()` (line 40, ESC/POS text) or `Print.gfx()` (line 44, raster) for direct printers; `Print.html()` (line 69) / `Print.htmlSheet()` (line 62) for system print | `Print.run()` (line 80) picks bytes vs `Print.sys()` (line 78); called from `billing.js:46`, `billing.js:126`, `kot.js:2`, `returns.js:11`, `settings.js:27` (`testPrint`) | `Print.sys()` → `window.print()` (line 77) for roll paper (`s.conn==='browser'` or no native printer) |
| A4 invoice (generic, non-Tally) | `print.js` `Print.a4Doc('invoice', …)` (lines 96–99) → `Print.a4Html()` (line 113) | `Print.a4Print('invoice', …)` (line 131) → `Print.raw(html,'A4',0)` | Same print dialog ("Save as PDF"). Triggered from `reports.js:152` (A4 Invoice button) |
| Tax invoice (Tally studio) | `docstudio.js` `Doc.invoiceHTML()` (line 277, full standalone A4 document, includes `A4_CSS` at line 304); builder preview uses the same via `dsInvHtmlFull()` (line 380). `dsInvHtml()` (line 124) is the in-app A4 body fragment | `dsPrint('inv')` (lines 603–608) → `dsPrintHtml()` (line 394) | `dsPrint('inv',null,1)` only toasts "Choose Save as PDF" (line 608) |
| Quotation (Tally studio) | `docstudio.js` `Doc.quotationHTML()` (line 317, includes `A4_CSS` + `A4_QUOTE_CSS` at line 331); preview via `dsQuoteHtmlFull()` (line 383). `dsQuoteHtml()` (line 135) is the fragment fallback | `dsPrint('quo')` (lines 610–615) → `dsPrintHtml()` (line 394) | `dsPrint('quo',null,1)` toasts "Choose Save as PDF" (line 614) |
| Delivery challan / E-way | `docstudio.js` `dsChallanHtml()` (line 146) | `dsPrint('chal')` (lines 616–619) → `Print.raw(html,'A4',0)` | Same print dialog (toast at line 619) |
| Credit note / sales return | `docstudio.js` `dsCreditHtml()` (line 156) | `dsPrint('cn')` (lines 616–619) → `Print.raw(html,'A4',0)` | Same print dialog (toast at line 619) |
| Purchase bill (A4) | `print.js` `Print.a4Doc('purchase', …)` (lines 100–102) → `Print.a4Html()` (line 113) | `Print.a4Print('purchase', …)` (line 131) → `Print.raw(html,'A4',0)`; invoked from `reports.js:133` | Same print dialog |
| A4 quotation (generic, non-Tally) | `print.js` `Print.a4Doc('quotation', …)` (lines 103–106) → `Print.a4Html()` (line 113) | `Print.a4Print('quotation', …)` (line 131); invoked from `billing.js:131` (Fast Calc "Quote A4") and `reports.js:152` | Same print dialog |

Note: `V.a4templates` and `V.quotation` are defined twice — first in `print.js` (lines 143–159), then replaced in `docstudio.js` (lines 622, 658). `docstudio.js` loads later (`index.html:24`), so the Tally studio versions win. The generic `Print.a4Doc/a4Html` invoice/quotation renderers are still reachable from `reports.js`, and `Print.a4Doc('purchase')` from `reports.js:133`.

`Print.raw()` injects the print page rules in three places:
- native app: inline `<style>@page{...}</style>` in `print.js:75`
- browser: creates/updates `#pgstyle` and writes `@page{size:${size};margin:${margin}mm}` at `print.js:76–77`
- target container: `#printarea` (`index.html:23`), hidden on screen by `pos.css:29` and shown only in `@media print` at `pos.css:30`

`dsPrintHtml()` uses a different transport: a hidden `210mm × 297mm` iframe at `docstudio.js:395`, prints `f.contentWindow.print()` at line 397, and removes the iframe after 60 s.

### 2.2 Page size, @page, margin, padding and font size per document

**Thermal bill — direct ESC/POS (txt/gfx)**
- Paper width: `print.js` `Paper.mm()` / `Paper.dots()` / `Paper.chars()` lines 5–11, driven by `DB.d.set.paper` (`58`/`80`/`104`/`a5`/`a4`/`custom`).
- No `@page`, CSS margin or CSS padding — the printer's own head width is used.
- Font/size is ESC/POS, not CSS: `Print.txt()` line 41 emits `27,97,0` (align) and `29,33,x` (double width/height); `Print.gfx()` line 44 sets canvas font family and lines 48 (`24px`, `34px` when bold) set raster font size.
- System-print fallback for the same receipt: `Print.html()` line 72 sets `width:${Paper.mm()}mm` and `font-size:${s.font}px`; `.rc` has no padding (`pos.css:31`); `pos.css:30` handles page breaking via `.pg`.

**Thermal bill / A5–A4 receipt sheet (system print)**
- `@page` size and margin: `Print.sys()` line 79 passes `Paper.sheet()?s.paper.toUpperCase():Paper.mm()+'mm auto'` and `s.margin` to `Print.raw()`; the rule is written at `print.js:75` (native) and `print.js:77` (browser).
- Body margin: hardcoded `body{margin:0}` in `print.js:73`.
- Padding: `.rc` has none (`pos.css:31`); `.rc.a4` cells use `padding:8px` and `max-width:720px`/`font-size:13px` (`pos.css:33`, overridden by the inline `font-size:${s.font}px` in `print.js:65`/`72`).
- Font size: inline `font-size:${s.font}px` at `print.js:65` (`htmlSheet`) and `print.js:72` (`html`); settings field at `settings.js:19` (`t('font',…)`), default `font:12` at `core.js:8`.

**A4 invoice and purchase bill (generic `print.js` renderer)**
- `@page`: hardcoded `A4` and margin `0` — `Print.a4Print()` line 131 calls `this.raw(html,'A4',0)`; rule generated at `print.js:75/77`.
- Document body: `.rc.a4doc` at `pos.css:334` sets `width:210mm`, `min-height:297mm`, `padding:12mm 12mm 10mm`, base `font-size:10.5px`; print override at `pos.css:393` sets `width:auto`, `min-height:auto`, keeps `padding:12mm 12mm 10mm`.
- Inner type sizes are millimetre-based: `.a4-top`/`.a4-brand` `pos.css:337–343`, `.a4-doct h1` 6.5 mm (`pos.css:347`), `.a4-table` 2.7 mm (`pos.css:360`), `.a4-grand b` 5 mm (`pos.css:389`).
- The Settings `font` / `margin` values are **not** used here.

**Tax invoice (`Doc.invoiceHTML`)**
- `@page{size:A4;margin:8mm}` — `docstudio.js:186` (`A4_CSS`, injected at line 304).
- `html,body{margin:0;padding:0}` — `docstudio.js:188`; `body{font:11px Arial…;line-height:1.35}` — line 189.
- Content width `.page{width:194mm;margin:0 auto}` — line 190 (194 mm + 2 × 8 mm = 210 mm).
- Table font/padding: `th,td{…padding:3px 4px;font-size:11px}` — line 192; repeated header/row rules lines 193–194.
- Title font: `.title h1{font-size:17px}` — line 202.
- The screen preview embeds the same document in the iframe, so the preview and print use identical geometry.

**Quotation (`Doc.quotationHTML`)**
- Shares `A4_CSS`: `@page` 8 mm — `docstudio.js:186`; body 11 px / line 189; `.page` 194 mm — line 190; cells 11 px + `3px 4px` — line 192.
- Quotation-only CSS `A4_QUOTE_CSS` — `docstudio.js:225–231`: `.qhead h1` 17 px (line 228), `.totals .totalrow` 13 px (line 230). Injected at line 331.

**Delivery challan / E-way bill**
- Printed through `Print.raw(html,'A4',0)` at `docstudio.js:619`, so `@page` is fixed A4 with **0 margin** (`print.js:75/77`).
- Body is `.rc.a4doc` — `width:210mm; min-height:297mm; padding:12mm 12mm 10mm; font-size:10.5px` (`pos.css:334`); print override `pos.css:393` (`width:auto`, same padding).
- Extra challan rule: `.a4-challan .a4-sign{min-height:22mm}` (`pos.css:381`).

**Credit note**
- Same print path and geometry as the challan: `Print.raw(html,'A4',0)` at `docstudio.js:619`; `.rc.a4doc` at `pos.css:334`; print override `pos.css:393`; `.a4-credit .a4-sign{min-height:22mm}` (`pos.css:382`).

**Settings-driven values — summary**
- Paper size: `settings.js` Bill Format sheet (`fmtSheet()` in `print.js:135`) → `DB.d.set.paper`; default `paper:'80'` at `core.js:8`.
- Margin (mm): `settings.js:19` → `DB.d.set.margin`; default `margin:2` at `core.js:8`.
- Font size: `settings.js:19` → `DB.d.set.font`; default `font:12` at `core.js:8`.

### 2.3 Where the Settings "Margin (mm)" is read and used

- Input: `settings.js:19` — `t('margin','Margin (mm)','number')` renders the field; `oninput` calls `draft('margin', +this.value)` (`settings.js:11`).
- Persistence: `saveDraft()` (`settings.js:3`) merges `SD` into `DB.d.set` and calls `DB.save()`.
- Default: `core.js:8` — `margin:2` (2 mm).
- Sync: `cloud.js:81` includes `'margin'` in `PREF_SET_KEYS`, so it is cloud-synced with other printer settings.
- **Only consumer:** `print.js:79` — `Print.sys()` passes `s.margin` as the third argument to `Print.raw()`; `Print.raw()` writes it into `@page{size:${size};margin:${margin}mm}` at `print.js:75` (native) and `print.js:77` (browser).
- It applies **only to the thermal/receipt system-print path** (`Print.sys`, i.e. roll paper through the browser dialog, or A4/A5 receipt sheets through `htmlSheet`).
- It is **not** read by any A4 document renderer:
  - `Print.a4Print()` hardcodes margin `0` (`print.js:131`);
  - `dsPrint()` for challan/credit hardcodes `0` (`docstudio.js:619`);
  - the Tally tax invoice/quotation hardcode `8mm` in `A4_CSS` (`docstudio.js:186`) and also hardcode `padding:12mm 12mm 10mm` on `.rc.a4doc` (`pos.css:334`).
  - `Print.html()`/`htmlSheet()` do use `s.font`, but not `s.margin` except through `Print.sys`.

So changing "Margin (mm)" in Settings has no effect on A4 invoices, tax invoices, quotations, challans, credit notes or purchase bills.

### 2.4 How the A4 live preview is rendered (and why it scrolls horizontally)

There are two different preview implementations, both inside `.ds-preview`:

**Tax invoice and quotation — scaled `<iframe>`**
1. `dsPreview()` (`docstudio.js:386`) calls `dsInvHtmlFull()` (line 380) or `dsQuoteHtmlFull()` (line 383), which build the complete standalone HTML document (`Doc.invoiceHTML` / `Doc.quotationHTML`, including `@page`).
2. It assigns that HTML to `iframe#dsPreview.srcdoc` (`docstudio.js:391`). The iframe is declared at `docstudio.js:469` (invoice) and `docstudio.js:516` (quotation) inside `<div class="a4-live ds-a4-wrap">`.
3. `onload` measures the rendered document height and stores it in `el.dataset.h` (default 1123 px) — `docstudio.js:390`.
4. `dsFitPreview()` (`docstudio.js:376–379`) computes `sc = clamp((wrap.clientWidth - 2) / 794, 0.2, 1)`, sets the iframe to `width:794px` (the CSS pixel equivalent of 210 mm at 96 dpi), sets `height = dataset.h`, applies `transform: scale(sc)` with `transform-origin: top left`, and sets the wrapper height to `h * sc` so the layout reserves only the scaled height.

Why it still scrolls/clips horizontally:
- A CSS `transform` only changes painting; the iframe's **layout box remains 794 px wide** (`dsFitPreview` explicitly sets `width:794px`). Nothing sets the iframe's layout width to the scaled size.
- The fit calculation depends on `wrap.clientWidth`. If the wrapper has not been laid out yet (first paint), or is narrower than expected, the scale is computed from the wrong width; if the script has not run yet, the raw 794 px iframe is already wider than the panel.
- In the studio grid, the preview column is `minmax(0,.95fr)` (`pos.css:517`) and collapses to one column below 960 px (`pos.css:570`); on phones the available width is far below 794 px.
- `.a4-live` declares `overflow:auto` with 10 px padding and `max-height:80vh` (`pos.css:551`, 6 px padding below 520 px at `pos.css:571`). `.ds-a4-wrap` later overrides it to `overflow:hidden` (`pos.css:611`) for the iframe variants, so those normally **clip** the unscaled right edge rather than show a scrollbar. If the wrapper class/style is missing or the page overflows the grid, the outer page scrolls horizontally instead.
- `.ds-a4-frame` (`pos.css:612`) only sets `display:block`, border and `transform-origin`; it does not constrain width.

**Challan and credit note — unscaled 210 mm `<div>`**
- `dsPreview()` takes the non-iframe branch at `docstudio.js:392`: `el.innerHTML = dsHtmlFor(kind,d)`, where `dsHtmlFor` returns `dsChallanHtml()` (line 146) or `dsCreditHtml()` (line 156).
- The preview container is `<div class="a4-live" id="dsPreview">` (`docstudio.js:633` for challan, `docstudio.js:647` for credit note) — note there is **no** `ds-a4-wrap` and no `dsFitPreview()` call for these kinds.
- The injected `.rc.a4doc` is fixed at `width:210mm` (≈794 px) with `min-height:297mm` (`pos.css:334`).
- `.a4-live` is `overflow:auto` (`pos.css:551`), so the 794 px page inside a phone/tablet-width card produces a real horizontal scrollbar. That is the primary cause of the horizontal scrolling A4 preview.
- The same fixed 210 mm width also forces `.ds-preview`/`.ds-studio` content wider than the viewport until the `max-width:960px` rule (`pos.css:570`) switches the studio to one column.

In short: the A4 page is always authored at a fixed physical size (210 mm / 794 px, 194 mm inside 8 mm margins) and the preview only visually scales the iframe variants with a CSS transform that leaves the layout width untouched; the challan/credit variants are not scaled at all and sit inside an `overflow:auto` container.

## 3. Storage keys

Everything is **localStorage only** — there is no IndexedDB in the app. Most business data lives inside one JSON object under `mx_pos_v2` (or `mx_pos_v2_<branch>` for non-main branches); separate versioned keys are used for documents, ledgers, stock movements and print state.

Branch scoping: `DB.k` (`core.js:10`) returns `mx_pos_v2` when `Branch.cur==='main'`, otherwise `mx_pos_v2_<Branch.cur>`; `Branch.cur` itself is `mx_branch` (`cloud.js:13`). Only the main object is branch-scoped. The standalone keys (`mx_docs_v1`, `mx_studio_v1`, `mx_ledger_v1`, `mx_stock_mv_v1`, `mx_theme`, `mx_tabs`, `mx_calc_v1`, label/print keys) do **not** include the branch name and are therefore shared by all branches on the device.

### 3.1 Keys, writers and one saved record

**Sales bills**
- Key: `mx_pos_v2` → `DB.d.bills[]` (array inside the main object).
- Saved by: `billing.js` `saveBill()` at line 46 (touch billing) and `calcSave()` at line 124 (fast calculator), both via `D.bills.unshift(b)` + `DB.save()`.
- `DB.save()` → `DB.raw()` → `localStorage.setItem` (`core.js:14–15`).
- Record shape: `{id, no, t, items:[{id,name,price,cost,gst,cat,qty}], sub, disc, tax, total, pay, custId, cust, phone, note}`; later fields `cancelled:true` (`reports.js:154`), `calc:true` (calculator bills), and `rq` (returned qty) on items (`returns.js:8`).
- Number: `D.seq++` (`billing.js:44`, `billing.js:122`) — plain integer, shown as `Bill #123`, not zero-padded.

**Purchases**
- Key: `mx_pos_v2` → `DB.d.buys[]`.
- Saved by: `stock.js` `buySave()` lines 112–121 (`D.buys.unshift(b)` + `DB.save()`).
- Record shape: `{id, t, name, qty, cost, sup, supId, pid, amt, note}`.
- No stored sequence. The display number `PUR-XXXXXX` is derived from the last 6 characters of `id` at print/view time (`print.js:100`, `reports.js:129`).

**Quotations** — two stores:
1. Legacy/Fast Calc: key `mx_pos_v2` → `DB.d.quotes[]`; saved by `billing.js` `calcQuote()` lines 128–130; record `{id, no:'Q0001', t, items:[{...}], sub, disc, tax, total, cust, phone, note, valid}`. Number from `D.qseq++` (`billing.js:128–129`). `DocStore.load()` migrates these once into the Tally store (`docstudio.js:17–21`).
2. Tally studio: key `mx_studio_v1` → `quotes[]`; saved by `docstudio.js` `dsSave('quo')` lines 553–555 → `StudioStore.upsertQuote()` (`docstudio.js:73`).
- Tally record shape: `{id, no:'QT-0001', date, valid, party, gstin, phone, addr, pos, state, items:[{name,hsn,qty,rate,discPct,gst,cgst,sgst,igst}], terms, note, status:'draft', t, validT, total, updated, bankName, bankAcc, bankIfsc, bankBranch, upiId, upiName}` (+ `converted`, `acceptedAt` when converted at `docstudio.js:582–586`).

**Challans / E-way bills**
- Key: `mx_docs_v1` → `challans[]` (container also holds legacy `invoices[]`, `quotes[]`, `credits[]`, `seq`, migration flags).
- Saved by: `docstudio.js` `dsSave('chal')` lines 556–557 → `DocStore.upsert('chal', doc)` (`docstudio.js:27`) → `DocStore.save()`/`_persist()` (`docstudio.js:23`, `61`).
- Record shape: `{id, no:'DC-0001', date, consignee, phone, gstin, addr, transport, vehicle, eway, distance, pos, invRef, notes, items:[{name,hsn,qty,unit,rate}], t, total, updated}`.

**Credit notes / sales returns**
- Key: `mx_docs_v1` → `credits[]`.
- Saved by: `docstudio.js` `dsSaveCredit()` lines 560–574 → `DocStore.upsert('cn', doc)` (line 573) → `DocStore.save()`.
- Record shape: `{id, no:'CN-0001', date, billId, billNo, custId, party, phone, gstin, addr, reason, items:[{id,name,hsn,max,qty,rate,gst,cgst,sgst,igst}], notes, t, total, updated}`; `ledgerId` is added when a ledger credit entry is posted (`docstudio.js:570–572`). Saving also restores stock and adjusts the bill's returned qty (`docstudio.js:564–569`).

**Tax invoices**
- Key: `mx_studio_v1` → `invoices[]` (with `invSeq`, `quoteSeq`, `at`).
- Saved by: `docstudio.js` `dsSave('inv')` lines 548–552 → `StudioStore.upsert()` (`docstudio.js:67`) → `_persist()` (line 61).
- Record shape: `{id, no:'INV-0001', date, party, gstin, phone, addr, pos, state, sameConsignee, consignee, shipAddr, consigneeGstin, shipState, pay, note, paid, items:[{name,hsn,qty,rate,discPct,gst,cgst,sgst,igst}], bankName, bankAcc, bankIfsc, bankBranch, upiId, upiName, t, total, updated}`.
- Legacy `mx_docs_v1.invoices[]` is migrated once into this store (`docstudio.js:44–51`).

**Customers**
- Key: `mx_pos_v2` → `DB.d.custs[]`.
- Saved by: `people.js` `perSave('custs', id)` lines 113–118 (`DB.d[kind].push/patch` + `DB.save()`); auto-created during billing at `billing.js:43` and `billing.js:120`.
- Record shape: `{id, name, phone, due}`; `due` is the receivable balance for credit bills and is adjusted on payment/return (`billing.js:45`, `returns.js:9`).
- Opening balance / manual entries: separate key `mx_ledger_v1` (`customer id → {open, items:[…]}`), saved by `ledger.js` `Ledger.persist()` line 15.

**Suppliers**
- Key: `mx_pos_v2` → `DB.d.sups[]`.
- Saved by: same `people.js` `perSave('sups', id)` lines 113–118.
- Record shape: `{id, name, phone, due}` (payable). Opening/manual entries are in `mx_ledger_v1` under `sup`.

**Products / stock**
- Key: `mx_pos_v2` → `DB.d.prods[]`.
- Saved by: `catalog.js` `prodSave()` lines 30–32 (`Object.assign` / `D.prods.push` + `DB.save()`), bulk import `stock.js` `stockImportRows()` lines 215–219, and stock changes in `stock.js` `stockQuick()` line 69 / `adjSave()` line 83 / `buySave()` line 116.
- Record shape: `{id, name, cat, price, cost, gst, stock, min, bc, img}` (defaults seeded at `core.js:13`). Category list is `DB.d.cats[]`.

**Stock movements**
- Key: `mx_stock_mv_v1` (standalone array, capped at 800 entries).
- Saved by: `stock.js` `StockLog.log()` lines 10–12 → `StockLog.save()` line 9.
- Record shape: `{id, t, pid, name, delta, reason, note, after}`; `delta` is the signed change and `after` is the resulting stock.
- Written by quick +/− (`stock.js:69`), manual adjustments (`stock.js:83`), bulk import (`stock.js:215`, `219`) and credit notes (`docstudio.js:568`).
- Not written by sales, returns or purchase entry: `billing.js`, `returns.js` and `stock.js` `buySave()` change `p.stock` directly without a `StockLog` entry.

**Settings**
- Key: `mx_pos_v2` → `DB.d.set` (nested object).
- Saved by: `settings.js` `saveDraft()` line 3 (`Object.assign(DB.d.set,SD)` + `DB.save()`); also `setK()` line 28, `setConn()` line 30, `dsBankSave()` (`docstudio.js:442–446`), and `Print.as()` (`print.js:84`).
- Record fields (defaults at `core.js:8`): `{name, addr, phone, gstin, head, hdr, foot, terms, pay, paper, font, margin, copies, tpl, gst, logo, bcOn, kotOn, conn, pname, style, cw}` plus additive keys: `upiId, upiName, upiQr` (`settings.js:36–42`), `bankName, bankAcc, bankIfsc, bankBranch` (`docstudio.js:442–445`), `studioPaid, studioUnit, studioSnap` (`settings.js:33–35`), and `lpLang, lpDpi, lpSpeed, lpDensity, lpPrintMode, lpSensor, lpX, lpY, lpGap, lpDelay, lpCalW, lpCalH` (`settings.js:71–91`, defaults `print.js:168`).

**Theme**
- Key: `mx_theme` — a single string (`royal`, `dark`, `ocean`, `light`, `emerald`, `rose`).
- Saved by: `core.js` `setTheme()` line 32 (`localStorage.setItem('mx_theme',n)`); read/validated at boot by the inline script in `index.html:4` and `core.js:19`.
- Not part of `DB.d`, not included in backups, and not cloud-synced.

### 3.2 Counters and number sequences

| Sequence | Stored in | Incremented by | Format |
|---|---|---|---|
| Sales bills | `mx_pos_v2` → `DB.d.seq` | `billing.js:44`, `billing.js:122` (`D.seq++`) | Plain integer (`Bill #123`) — no prefix, no padding |
| Legacy/Fast Calc quotations | `mx_pos_v2` → `DB.d.qseq` | `billing.js:128–129` (`D.qseq++`) | `Q` + 4 digits → `Q0001` |
| Tax invoices (Tally) | `mx_studio_v1.invSeq` | `StudioStore.next()` (`docstudio.js:63–64`) | `INV-0001` (`dsPad`, `docstudio.js:77`, `99`) |
| Tally quotations | `mx_studio_v1.quoteSeq` | `StudioStore.quoteNext()` (`docstudio.js:69–70`) | `QT-0001` (`docstudio.js:103`) |
| Delivery challans | `mx_docs_v1.seq.chal` | `DocStore.take('chal')` (`docstudio.js:24–25`, called at `557`) | `DC-0001` (`docstudio.js:106`) |
| Credit notes | `mx_docs_v1.seq.cn` | `DocStore.take('cn')` (`docstudio.js:24–25`, called at `563`) | `CN-0001` (`docstudio.js:110`) |
| KOT (not requested, for completeness) | `DB.d.kseq` | `kot.js:2` | Plain integer |
| Sales return (not requested) | `DB.d.rseq` | `returns.js:10` | `R` + integer (`R12`) |
| Purchases | — | No counter | `PUR-` + last 6 chars of `id`, display only (`print.js:100`) |

Notes:
- `mx_docs_v1.seq` also carries `inv` and `quo` from the pre-studio era; those are read during migration into `mx_studio_v1` (`docstudio.js:47`, `55`).
- The number fields (`no`) are editable inputs in the studio (`dsSet('inv','no',…)`, `dsSet('quo','no',…)`), so the next counter advances but a user can override the printed number.
- Existing saved numbers are scanned with `/(\d+)\s*$/` on load to bump the counter past the highest used value (`docstudio.js:48`, `56`).

### 3.3 Cloud / Firebase sync

The main sync engine is in `cloud.js`:
- Collection list: `COLS=['prods','custs','sups','bills','buys','rets','prets','kots','labels']` — `cloud.js:2`.
- Firestore path: `users/{uid}/br/{branch}/rec/{k}__{id}` — `cloud.js:209`.
- Push: `Cloud.push()` lines 226–232 writes changed records; `cfg/set` (all settings) and `cfg/cats` are pushed at line 229.
- Pull/apply: `Cloud.listen()` lines 221–225 and `Cloud.apply()` lines 213–220 merge records back into `DB.d`; stock and due are synced as signed `mv` deltas (lines 214, 230).
- Therefore **cloud-synced**: products (`prods`), customers (`custs`), suppliers (`sups`), sales bills (`bills`), purchases (`buys`), sales returns (`rets`), purchase returns (`prets`), KOTs (`kots`), custom labels (`labels`), categories, and `DB.d.set` settings.
- **Not in the main sync schema**: legacy quotations (`DB.d.quotes`), Tally tax invoices and quotations (`mx_studio_v1`), challans and credit notes (`mx_docs_v1`), manual ledger entries (`mx_ledger_v1`), stock movements (`mx_stock_mv_v1`), and the theme (`mx_theme`).

Additional Firebase layers:
- `CloudPrefs` (`cloud.js:82–150`) writes a settings subset (`PREF_SET_KEYS`, line 81 — includes `margin`, `font`, `paper`, UPI and printer/label profile fields, but not the bank fields), per-size calibration from `mx_label_cal_v1`, and `DB.d.labels` as `labelTemplates` to `users/{uid}.settings / .calibration / .labelTemplates` (`cloud.js:97–100`, `144`). This is a debounced, hashed, 700 KB-capped preference sync, not a record sync. Bank fields still reach the cloud through the main `cfg/set` push at `cloud.js:229`.
- `Backup` (`backup.js:10–14`) uploads a full JSON snapshot to `users/{uid}/backups/{branch}` every 6 hours / on demand. The snapshot includes all of `DB.d` (`set, cats, prods, custs, sups, bills, buys, rets, prets, kots, quotes, labels`, counters) plus `mx_ledger_v1`, `mx_stock_mv_v1` and `mx_docs_v1` (`backup.js:3–6`). It does **not** include `mx_studio_v1` or `mx_theme`.
- Admin reads those backups via `admin.js:94–101`; user profile/plan/flags live in `users/{uid}` and cached locally in `mx_prof`, `mx_sub`, `mx_plans`, `mx_access_v1`, `mx_prefs_v1`.

Local-only keys not covered by any sync: `mx_tabs` (open billing tabs, `billing.js:4,7`), `mx_calc_v1` (`billing.js:50–51`), `mx_pv` (`catalog.js:3`), `mx_open` (`boot.js:2`), `mx_studio_v1` (invoices/quotes/counter plus label categories/counters — shared with Label Studio), `mx_studio_import_v1`, `mx_studio_live`, `mx_ltpl` (label template cache), `mx_label_cal_v1` (also prefs-synced), `mx_print_queue_v1`, `mx_print_history_v1`, `mx_print_queue_paused_v1` (`print.js:261`), `mx_lastbk`, `mx_pending`, `mx_noinst`.

## 4. Common components

### CSS variables and shared classes

- **Theme variables** — `style.css:2` (`:root`) defines the design tokens used everywhere: `--bg`, `--bg2`, `--sf`, `--sf2`, `--ink`, `--mut`, `--ln`, `--b`, `--b2`, `--gold`, `--foot`, `--glass`, `--sh`, `--sh2`, `--grad`, `--hero`, `--ok`, `--bad`, `--wm-mexi`, `--wm-go`. Theme overrides are `[data-theme=dark]` (`style.css:3–4`), `[data-theme=ocean]` (`style.css:5`), `[data-theme=light]` (`style.css:6–7`), plus `emerald`/`rose` in `pos.css:36–37`. The theme is set on `<html data-theme>` at boot (`index.html:4`) and by `setTheme()` (`core.js:32`).
- **Base / typography** — global reset `style.css:8`; `body` `style.css:9`; heading + `.logo`/`b`/`.btn` font family (Sora) `style.css:10`; links/buttons `style.css:11`; focus ring `style.css:12`.
- **Cards** — `.card` base (surface, border, 24px radius, `--sh`) `style.css:32`; `.panel` (`pos.css:6`, tightened at `pos.css:178`); `.stat` `pos.css:5`; Home dashboard cards `.hd-card` `pos.css:245`; `.li` list card `style.css:49` (responsive override `pos.css:179`). Card-like `.tpl`, `.plan`, `.rev`, `.od` are one-off classes near their screens.
- **Buttons** — `.btn` base `style.css:20`; variants `.btn.b` (gradient), `.btn.y`, `.btn.g`, `.btn.o`, `.btn.sm`, `.btn.w`, disabled state `style.css:21–22`. Additions: `.btn.dng` (danger) `pos.css:106`, `.busy`/`.btn.busy` `pos.css:95`. Icon button `.ib` `style.css:16`.
- **Inputs** — `input, textarea, select` `style.css:13`; focus ring and checkbox reset `style.css:14`. Field label `.lb` `pos.css:16`; two-column form grid `.fg` `pos.css:16` (desktop gap tweak `pos.css:178`); search wrapper `.sbox` `style.css:48` and `.sf` `pos.css:43`.
- **Chips / pills / segmented controls** — scrollable `.chips` `style.css:31`; `.pill` status chips `pos.css:14` (dark-theme variants `pos.css:219–221`); `.tabs` `pos.css:20`; `.seg` segmented buttons `pos.css:23`; `.sw` theme swatches `pos.css:59`; smaller badges `.tag` `style.css:37`, `.st` `style.css:57`, `.tg` `pos.css:96`.
- **Headers** — app header `header` `style.css:15`; right-side action group `.hr` and circular `.ib` `style.css:16`; logo `.logo` `style.css:17`; notification badge `.bd` `style.css:18`. Page header `.pagehead` `pos.css:4`; Home section header `.hd-sec` `pos.css:243`; hero header `.hero2` `pos.css:77`.
- **Page container** — `main` `style.css:19` (`max-width:760px`, horizontal 16px padding) and the later override `main{max-width:980px;padding-bottom:26px}` `pos.css:2`. Wider screens opt into their own wrappers, e.g. `.bl-wrap{max-width:900px}` `pos.css:667`.

### Modals and bottom sheets

- All modals/sheets go through **`openSheet(html)`** (`core.js:23`): it writes into `#sheet-body` with a built-in `.sx` close button, then adds `.open` to `#sheet` and `.on` to the backdrop `#ov`. There is no separate modal component — "bottom sheet" and "modal" are the same element.
- **Closing** is centralised in **`closeAll()`** (`core.js:24`): stops/removes any `<video>` previews, removes `#sheet.open`, `#drawer.open` and `#ov.on`. It is wired to the backdrop (`index.html:23`), the sheet's `.sx` button, Cancel buttons, and called by `go()` (`core.js:33`) / `newBillGo()` (`core.js:34`).
- Helpers `Dlg.confirm` and `Dlg.prompt` (`core.js:43–46`) are thin wrappers over `openSheet()`; `Dlg.go()` closes first, then runs the stored callback.
- Markup: `#ov` / `#drawer` / `#sheet` / `#toast` in `index.html:23`. Styling: `#sheet` base (bottom sheet, 30px top radius, translateY(105%)) `style.css:86`, grab handle and title `style.css:87`; `pos.css` overrides it into a **top-anchored** panel (`pos.css:66–68`, translateY(-112%), safe-area top padding, sticky `.sx`). Backdrop `.ov` `style.css:81`; toast `#toast` `style.css:88` (billing raises it via `body.posmode #toast` `pos.css:38`).

### Floating bottom nav

- Rendered by **`render()`** in `core.js:36–40`: the 5-slot array `L` is defined at `core.js:38` (`Home`, `Bills`, centred `fab` "New Bill", `Labels`, `Stock/Parties`) and injected into `#nav` at `core.js:40`. Empty string is injected while on `#billing`, hiding the nav there.
- CSS: `nav` `style.css:77` (fixed, centred, `bottom:calc(14px + env(safe-area-inset-bottom,0px))`, `width:min(92%,520px)`, `padding:9px 8px 8px`, 30px radius); nav items `style.css:78`; raised FAB `style.css:79` (`62×62`, `margin-top:-36px`). `pos.css:40–41` adds the FAB label and `margin-bottom:8px` / `12px` offsets.
- **There is no `--nav-h` variable in shipped CSS or JS.** The nav has no fixed height variable; its height comes from its content plus `padding:9px 8px 8px`, with the 62px FAB raised by `margin-top:-36px`, and it floats above the page instead of reserving space. `--nav-h` appears only in the untracked proposal `UI_POLISH_PLAN.md`, not in `style.css`, `pos.css`, or any `.js`.
- Visibility switches: `body.calcmode nav{display:none!important}` (`pos.css:312`), keyboard mode `body.kb nav` hidden (`pos.css:69`), and `.pdp nav` hidden (`style.css:93`).

### Side drawer and Home "More"

- **Drawer renderer**: `openDrawer()` (`core.js:26–31`) builds header logo + close, "New Bill" shortcut, theme swatches and the `MENU` link list, then sets `#drawer.open` and `#ov.on`. Menu data is `MENU` (`core.js:20`) rendered by `menuLinks()` (`core.js:21`).
- Drawer triggers: header hamburger `#hmenu` (`index.html:23`), Home page-header grid button and "All tools" links (`reports.js:31,38`), Home tile **More** `homeTile('dots','More','openDrawer()')` (`reports.js:27` helper, `reports.js:47` call), and the Bills "More" tab is a separate in-page tab (`reports.js:69,134–139`), **not** the drawer.
- Drawer CSS: `#drawer` and `#drawer.open` `style.css:82`, header/section/link styles `style.css:83`, `.dme` profile card `style.css:84`, theme grid `.dth` `pos.css:70` (legacy `.themes` `style.css:85`).

### Page-container bottom padding

There is no single shared `padding-bottom` token; each screen adds its own clearance for the floating nav:

- Global base: `body{padding-bottom:130px}` and `main{padding-bottom:26px}` (`pos.css:2`).
- Billing mode: `body.posmode{padding-bottom:168px}` (`pos.css:38`).
- Fast-calc mode: `body.calcmode{padding-bottom:120px}` (`pos.css:313`).
- Home: `.hd-home{padding-bottom:120px}` (`pos.css:242`).
- No-footer pages: `body.nofoot{padding-bottom:120px}` (`style.css:93`).
- Document Studio: `.ds-screen{padding-bottom:115px}` and `.ds-screen-docs{padding-bottom:120px}` (`pos.css:574–575`).
- All Bills: `.bl-wrap{padding-bottom:120px}` (`pos.css:667`); its FAB sits at `bottom:calc(96px + env(safe-area-inset-bottom,0px))` (`pos.css:707`).
- Toast clearance follows the same offsets (`#toast` `style.css:88`, `pos.css:38`).

## 5. Broken

### 5.1 Links that call or target something that does not exist

All inline handler bodies were parsed (477 in the customer-app files, 518 including `admin.*`): every `go('route')` matches a `V.*` route, and every called function/method resolves. There are no literal `onclick="missingFn()"` calls. The broken targets are external data references:

- `firebase-config.js:5` — `ADMIN_WHATSAPP="91XXXXXXXXXX"` is still the placeholder. `account.js:52` interpolates it into `https://wa.me/91XXXXXXXXXX?...` for the plan-request button, so that WhatsApp link opens a non-existent number. (`labeldesign.js:173` does guard this placeholder, so it is the only path affected.)
- `firebase-config.js:6` — `APK_URL` points to `https://github.com/bir001/billora-android/releases/latest/download/app-release.apk`, while this repository is `bir001/Mexigo`. Used at `account.js:25`, `settings.js:61` and `pwa.js:4`, so "Download Android app" / install banner links to an APK that is not published there.
- `admin.js:55` — the WhatsApp `<a target="_blank">` has no `rel="noopener noreferrer"` (security issue, not a missing function).

### 5.2 Screens, routes and functions that are dead or never render

- `print.js:143` `V.a4templates` and `print.js:154` `V.quotation` — dead route bodies. Both are reassigned later at `docstudio.js:622` (`V.a4templates`) and `docstudio.js:658` (`V.quotation`). Because `docstudio.js` loads after `print.js`, the older A4 hub / quotation list screens (including their bill, purchase and quote list markup through `print.js:165`) can never be shown.
- `people.js:52` `partyView(kind,id)` — never called; superseded by `partyOpen()`.
- `people.js:120` `perPay(kind,id)` — never called.
- `reports.js:168` `exportStock()` — never called; the stock export UI goes through the bulk sheet in `stock.js:149`.
- `docstudio.js:117` `dsInjectQr(html,uri)` — never called.
- `docstudio.js:407` `dsFull(label,val,handler,type)` — never called.
- `style.css:89–93` `#foot`, `.fcols`, `.fbot` — no `#foot` element (or `.fcols`/`.fbot` markup) exists in any HTML or template string, so the whole footer block is dead CSS.
- `style.css:23–30` `.hslider`, `.hs`, `.trust3`; `style.css:34–47` `.pc`, `.pi`, `.rail`, `.deal`, `.stars`; `style.css:52–62` `.shipbar`, `.psheet`, `.price`; `style.css:64–76` `.dinfo`, `.rsum`, `.rev`, `.pick`, `.buy`, `.auth`, `.menu`, `.chatbox`, `.bub`, `.cin` — leftover storefront/product-page CSS with no matching `class="…"` in any page or template.
- `style.css:80` `#cbar a` — never matches: billing renders `#cbar` as `<div class="chk">` (`billing.js:17`), not as anchors.
- `style.css:93` `body.nofoot` and the `.pdp` rules that follow it — no code ever adds `nofoot` or `pdp` to `<body>`, so those clearances and `#foot`/`#cbar` hiding rules never apply.

### 5.3 Duplicate and conflicting CSS rules

- `.chk` — `pos.css:51–52` defines the fixed billing checkout bar (`position:fixed;bottom:0;display:none;padding:10px 12px calc(10px + safe-area)`), but `pos.css:425–426` later redefines `.chk` as a form-checkbox label (`display:flex;padding:9px 2px;border-bottom:1px dashed`). The later rule wins per property, so the real checkout bar (`billing.js:17`, `billing.js:28–30`) loses its safe-area padding and fixed-bar styling, and any future `.chk` label would inherit `position:fixed;left:0;right:0;bottom:0` and become pinned to the viewport.
- `main` — `style.css:19` (`max-width:760px;padding:6px 16px 0`), `pos.css:2` (`max-width:980px;padding-bottom:26px`) and `pos.css:177` (`padding:6px 16px 0`) all target `main`; the last one resets `padding-bottom` to `0`, cancelling the earlier 26px.
- `header` — `style.css:15` (`position:sticky;top:0`) vs `pos.css:205` (`position:relative`). The relative rule wins, so the header no longer sticks while scrolling.
- `#sheet` — `style.css:86` (bottom sheet, `bottom:0;border-radius:30px 30px 0 0;transform:translateY(105%)`) vs `pos.css:66–67` (top sheet, `top:0;bottom:auto;transform:translateY(-112%)`), forced with `!important`. The two models conflict; the `!important` version wins.
- `.sum` — `style.css:51` (`padding:20px;margin:0 0 14px`, summary card) vs `pos.css:57` (`flex:1;display:flex;padding:8px 12px`, small settings/checkout row).
- `.stk` — `style.css:63` (`font-size:13px;margin:10px 0 16px`) vs `pos.css:49` (`font-size:11px;color:var(--mut)`).
- `.prof` — `style.css:71` (plain profile row) vs `pos.css:109` (hero-gradient profile card).
- `.themes` / `.sw` — `style.css:85` vs `pos.css:58–59`; the drawer now emits `.dth` (`pos.css:70`), so both older blocks are stale.
- `.chips` — `style.css:31` (`margin:0 -16px 16px;padding:2px 16px`) vs `pos.css:180` (`margin:2px 0 14px`).
- Rules declared twice inside `pos.css`: `.stats` at `pos.css:5` and `pos.css:180`; `.panel` at `pos.css:6` and `pos.css:178`; `.quick` at `pos.css:7` and `pos.css:180`; `.fg` and `.lb` at `pos.css:16` and `pos.css:178`; `.seg` at `pos.css:23` and `pos.css:179`; `.acts` at `pos.css:24` and `pos.css:179`.
- Smaller later duplicates: `.a4-live` `pos.css:550` vs `pos.css:571`; `.a4-live .a4doc` `pos.css:551` vs `pos.css:625`; `.bl-filters` `pos.css:673` vs `pos.css:712`; `.bl-tabs button` `pos.css:669` vs `pos.css:713`.
- `#printarea` is declared with opposite `display` values (`pos.css:28`, `pos.css:30`, `pos.css:391`), but this is intentional print-only toggling, not a UI defect.

### 5.4 Duplicate function names

- `V.a4templates` and `V.quotation` are defined in both `print.js:143`/`print.js:154` and `docstudio.js:622`/`docstudio.js:658`; the later `docstudio.js` definitions silently replace the `print.js` ones (see 5.2).
- `toast` (`core.js:22` / `admin.js:4`), `openSheet` (`core.js:23` / `admin.js:5`), `closeAll` (`core.js:24` / `admin.js:6`) and `render` (`core.js:36` / `admin.js:115`) are duplicated. `admin.html` loads `admin.js` without `core.js`, so the copies do not collide at runtime today, but they diverge (`admin.js`'s `closeAll` does not close `#drawer`; `admin.js`'s `render` is an empty stub).

### 5.5 Hardcoded colours that ignore the theme variables

- `pos.css:14` — `.pill.ok` / `.pill.low` / `.pill.bad` use fixed pastels (`#dcf7e8`, `#fff0d4`, …). Only `[data-theme=dark]` overrides them (`pos.css:219–221`); ocean/light/emerald/rose keep the same pastel chips.
- `pos.css:96` — `.tg.c` / `.tg.r` / `.tg.k` fixed pastels. Only dark has an override (`pos.css:222`).
- `pos.css:95` — `.busy` / `.btn.busy` forced `#16a34a` with `!important`.
- `pos.css:106` — `.btn.dng` fixed red gradient `#a3121e → #e5484d`.
- `pos.css:117` — `.logout` fixed pink/red border, background and text; `[data-theme=dark] .logout` (`pos.css:217`) only fixes dark mode.
- `pos.css:182` — printer status `.btb.ok/.warn/.off` fixed `#16a34a`, `#d97706`, `#f59e0b`, `#dc2626`.
- `pos.css:185` — `.pst` printer-status pastels (`#e4f8ec`, `#ffeaea`, `#9aa0b4`); only dark backgrounds are patched at `pos.css:214–216`.
- `pos.css:87` — `.lg-tile` fixed `background:#fff` (logo tile does not follow theme surface tokens).
- `index.html:1` — `<meta name="theme-color" content="#ffffff">` is fixed white; `manifest.json:11–12` fix `background_color` / `theme_color` to `#ffffff`. `core.js:32` `setTheme()` updates `document.documentElement.dataset.theme` and storage but never updates the meta `theme-color`, so the browser/status bar stays white for every theme.
- Print/receipt/A4 black-and-white values (`pos.css:30–34`, `pos.css:79`, `pos.css:326–393`, `pos.css:612–621`) are intentional paper output and are not counted above.

### 5.6 What breaks if `padding-bottom` is added to the page container

- The new padding is discarded if it is put on `main` before `pos.css:177`: that rule ends with `padding:6px 16px 0`, resetting the bottom value to `0` by source order.
- Clearance is already applied at several levels, so one more container padding stacks: `body` 130px (`pos.css:2`), `body.posmode` 168px (`pos.css:38`), `body.calcmode` 120px (`pos.css:313`), `.hd-home` 120px (`pos.css:242`), `.bl-wrap` 120px (`pos.css:667`), `.ds-screen` 115px and `.ds-screen-docs` 120px (`pos.css:574–575`). The visible result is a large blank gap above the nav, not extra usable space. (`body.nofoot` at `style.css:93` would also add 120px, but no code applies that class — see 5.2.)
- Fixed elements are anchored to the viewport, so extra page padding does not move them and cannot stop overlap: `.chk` `bottom:0` (`pos.css:51`), `.calcbar` `bottom:0` (`pos.css:306`), `.savebar` `bottom:106px` (`pos.css:107`), `#cbar` `bottom:100px` (`style.css:80`), `.cartbar` `bottom:100px` (`pos.css:21`), `.buy` `bottom:0` (`style.css:69`), `.bl-fab` `bottom:96px` (`pos.css:707`), `#toast` `bottom:130px` (`style.css:88`) and `190px` in POS mode (`pos.css:38`).
- Screens whose inner wrapper already pads (Document Studio `.ds-screen*`, All Bills `.bl-wrap`, Home `.hd-home`) get double clearance; the fixed checkout bar in billing is additionally mis-styled by the `.chk` conflict in 5.3.
- In keyboard mode the nav and checkout bar are hidden (`body.kb` rule, `pos.css:69`), so any added bottom padding there is pure empty space.
- Print is unaffected: `@media print` hides every `body` child except `#printarea` and forces `body{padding:0}` (`pos.css:30`), so a page-container padding will not shift printed invoices/receipts.

