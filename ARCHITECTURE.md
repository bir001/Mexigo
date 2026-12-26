# MEXIGO — UPGRADE PLAN (LOCKED)

> Status: **Phases 1–5 implemented. Phase 6 Part A (feature permissions & admin control) implemented. Polish Batch 2 (Tally A4 studio, challan/e-way, credit notes, party khata) implemented.** Local-first is mandatory: **LocalStorage / IndexedDB is the source of truth**, cloud is a sync layer on top. Firebase flag sync / rules changes remain for Phase 6 Part B.
>
> Step 3B: the `#a4templates` Tax Invoice tab now renders `Doc.invoiceHTML` in a scaled A4 iframe (794px, CSS transform) with a buyer-state/GST% form and a `mx_studio_v1` register (paid toggle, duplicate, delete). Print/PDF reuse the exact preview HTML in a hidden iframe.
>
> Step 3C: Home Quick Access now opens Tax Invoice (`#taxinvoice`) and Quotation (`#quotation`) as separate routes; the generic A4 Templates tile was removed.
>
> Step 4: `#quotation` is now a real Quotation Manager — `Doc.quotationHTML` renders a Tally-style A4 quotation (shared A4 CSS with the invoice, Quote No./date/valid-till, party, items, totals, words, terms, bank/UPI QR, signature), the form reuses the invoice stacked item cards with a scaled iframe preview, quotes are saved additively in `mx_studio_v1` on a separate `QT-0001` series, and Convert to Tax Invoice opens a pre-filled unsaved invoice.
>
> Step 4-FIX: Tax Invoice and Quotation pages now use a stacked header (title/subtitle, then equal-width action buttons), 2-column item cards with header duplicate/delete buttons, 3-row textareas for addresses/terms/notes, 46px inputs/selects, grouped Save/Print/PDF actions, and 120px bottom padding. No data, logic, or A4 print layout changed.
>
> Home polish: CREATE and QUICK ACCESS now sit inside single rounded cards (one per section) with a 4-column borderless tile grid, centered 2-line labels, equal tile heights, and a 760px centered card width. Home gets 120px bottom padding; the overview card and chart are unchanged.
>
> Bills history: the bottom-nav Bills item now opens `#bills`, a 900px history screen with Sales / Purchases / Quotations / More tabs, a search + period + Total/Pending card, status chips, saved rows that reopen the existing bill/quote/purchase view, a context-aware floating create button, and a More card of existing tool shortcuts. It reads the existing `DB.d.bills`, `DB.d.buys` and `mx_studio_v1` quotes; the POS `#billing` route and the centre New Bill FAB are unchanged. The duplicate Quotation tile was removed from Home Quick Access.

Repo: `github.com/bir001/Mexigo` · Static PWA (no build step) · Vanilla HTML/CSS/JS · Firebase 10.12.2 compat SDK.

---

## 0. Ground Rules

1. **One feature per file.** Do not move code between files. Add new code to the file that already owns the feature (see the file map below).
2. **No framework, no bundler, no build step.** New code must run from plain `<script>` tags in the existing load order.
3. **Offline-first always.** Every new feature must work with zero network. Local write first (`DB.save()` / IndexedDB), sync later.
4. **Backward-compatible storage.** Never break `mx_pos_v2`, `mx_tabs`, `mx_prof`, `mx_sub`, `mx_plans`, `mx_branch`. Migrate additively with versioned keys (e.g. `mx_studio_v1`) and fallbacks.
5. **No Firebase changes early.** Firebase Auth, Firestore rules, and Admin logic stay frozen until Phase 6.
6. **No regressions.** After each phase, open the app once and check the browser console for red errors. Take `Settings > Backup > Export JSON` before starting a phase.
7. **Bump the service worker** (`sw.js`, `mexigo-vN`) whenever shipped files change, and add new files to its cache list.

---

## 1. Preserve Intact (do not redesign, do not rename, do not remove)

These are the app's shell and money-path. They may be *extended* additively, but their structure, IDs, and public functions must keep working exactly as today.

### 1.1 Header
- Markup: `index.html` — `<header>` with `#hmenu`, centered `.logo`/`.wm`, `.hr` containing `#hbt` (printer) and `#hset` (account).
- Behaviour: `core.js` `hdr()`, `boot.js` icon injection, `native.js` `hdrBT()` / `btState()` / `btClick()`.
- Styling: `style.css` (`header`, `.hr`, `.ib`, `.logo`, `.wm`) + `pos.css` (`.btb`, centered wordmark).
- **Rule:** keep the printer status dot and account entry point. Any new header control must fit inside the existing `.hr` without breaking the centered logo.

### 1.2 Side Panel (`openSheet()`)
- The existing slide-down panel system: `core.js` `openSheet()` / `closeAll()`, `#sheet` / `#sheet-body` / `.grab` / `.sx`, overlay `#ov`.
- Also preserve the left drawer: `core.js` `openDrawer()` / `setTheme()` / `menuLinks()` + `MENU`.
- **Rule:** all new forms/dialogs must use `openSheet()` and `Dlg.confirm()` / `Dlg.prompt()`. Do not introduce a second modal system.

### 1.3 Color Theme
- Themes defined in `core.js` `THEMES` / `THEME_IDS`; applied via `document.documentElement.dataset.theme`; bootstrapped inline in `index.html`/`admin.html`; CSS variables in `style.css` + `pos.css`.
- **Rule:** all new UI must consume existing CSS variables (`--bg`, `--sf`, `--ink`, `--mut`, `--ln`, `--b`, `--b2`, `--ok`, `--bad`, `--gold`, `--grad`, `--sh`). No hard-coded colors that break the 6 themes (`royal`, `dark`, `ocean`, `light`, `emerald`, `rose`).

### 1.4 Bottom Navigation (5 items + center FAB)
- Current shell: `index.html` `<nav id="nav">`; built in `core.js` `render()`.
- **Locked target layout:** `Home · Billing · Center + (FAB) · Labels · Stock/Parties`.
- The center `+` FAB stays the "New Bill" action (`newBillGo()`).
- Styling stays `style.css` (`nav`, `nav a`, `nav a.fab`) + `pos.css` keyboard-hide rule.
- **Rule:** exactly 5 slots, center is the FAB, active state via `.on`. No more, no fewer.

### 1.5 Firebase Auth & Admin (FROZEN until Phase 6)
- Files: `cloud.js`, `firebase-config.js`, `admin.js`, `admin.html`, `firestore.rules`.
- **Do not modify** login/signup/reset/logout, `Cloud.init()`, profile loading, `Sub`/`Branch`, sync engine (`startSync`/`push`/`listen`/`apply`), or Admin auth (`admins/{uid}` check).
- `firebase-config.js` `apiKey` may remain empty (local-only mode) during Phases 1–5.

### 1.6 Thermal Print transport & 8 receipt templates
- Transport: `thermal.js` (BLE, USB, RawBT, `send()`), `native.js` (Android bridge).
- Templates: `print.js` `TPLS` — **all 8 must remain**: Classic, One line, Table, Compact, Minimal, GST detail, Bold, Dotted.
- Paper sizes: `FMT` / `FMTD` / `Paper` (2"/3"/4"/A5/A4/custom).
- **Rule:** Phases 2 and 5 are *additive* — new A4 documents and new printer languages must not change the existing 8 receipt templates or the current `Print.run()` behaviour for receipts.

---

## 2. Upgrade Roadmap (Offline-first)

Order is fixed. Each phase ships independently, stays local-first, and must not require the next phase to work.

### Phase 1 — Home & Navigation
**Goal:** a swipe-style business dashboard and the final 5-tab bottom menu.
- **Home dashboard** (in `reports.js` `V.home` + new dashboard module/helpers):
  - Swipeable hero cards (touch/swipe + dots, reusing the `.hslider`/`.hs`/`.dots` pattern) for Today / Week / Month.
  - Interactive sales vs purchase graphs (canvas or inline SVG — no external chart lib) with tap-to-inspect values.
  - Quick stats: today's sales, bills count, profit estimate, low stock, dues, top items.
  - Date-range aware; computed from `DB.d.bills` / `DB.d.buys` / `DB.d.prods` / `DB.d.custs`.
  - Must render instantly from local data with zero network.
- **Bottom menu finalize** (`core.js` `render()`): `Home · Billing · + · Labels · Stock/Parties`.
  - "Stock/Parties" opens a chooser or a combined hub page (Inventory + Customers + Suppliers) via `openSheet()`/route, without breaking existing `#stock`, `#customers`, `#suppliers` routes.
- **Acceptance:** 5 tabs exactly, FAB = New Bill, swipe works on mobile, graphs render offline, all 6 themes look correct.

### Phase 2 — Billing, Fast Calculator & A4
**Goal:** speed billing, UPI collection, and professional A4 documents.
- **Calculator Billing mode** (in `billing.js`):
  - Ultra-fast keypad entry: `Quantity × Amount` per line, running total, change/round-off, add-to-cart or direct-save.
  - Works alongside the existing tile/cart flow; must not break `Cart` / `TAB` / `saveBill()`.
  - Keyboard-first for hardware numpads/scanners; big touch targets for phones.
- **Dynamic UPI QR:**
  - Settings (in `settings.js`) to upload a static QR image **or** enter a UPI ID / payee name.
  - On bill print, auto-generate an **amount-embedded UPI QR** (`upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...`).
  - Generation must be offline (reuse `barcode.js` QR generator, already local). Static QR fallback if no UPI ID.
  - Stored in `DB.d.set` (additive fields only).
- **A4 document templates** (in `print.js` + `docstudio.js`, additive):
  - Dedicated **Invoice**, **Purchase**, **Quotation**, **Delivery Challan / E-Way Bill** and **Credit Note** A4 layouts (header, party block, item table, tax summary, totals, terms, signature).
  - **Tally-style Document Studio** (`#a4templates`): tax invoice builder with party GSTIN / address / place of supply, per-row HSN, qty, rate, discount and CGST/SGST/IGST, bank details, dynamic UPI QR, live A4 preview, direct print, save and PDF, plus a searchable invoice register.
  - **Quotation manager**: separate builder with valid-till date, terms and conditions, A4 print/PDF, history register and 1-click **Convert to Tax Invoice**.
  - **Delivery Challan / E-Way Bill** (`#challan`) and **Credit Note / Sales Return** (`#creditnote`) are real modules with saved history. Credit notes restore stock and post a credit entry to the party ledger.
  - Keep the existing 8 thermal templates untouched. A4 documents are a separate renderer/selection.
- **Acceptance:** calculator mode saves a valid bill; UPI QR scans and shows the correct amount; all three A4 docs print correctly via system print; offline throughout.

### Phase 3 — Inventory & Parties
**Goal:** real stock control and ledger-grade parties. **Status: implemented (offline-first).**
- **Inventory** (`stock.js`, `catalog.js`):
  - Search + category filters, low-stock badge/filter, quick `+` / `−` stock adjustment.
  - Stock adjust with reason codes, movement history (sales/returns/purchases + manual logs), purchase entry with supplier payable.
  - Offline-first bulk import/export: `.xlsx` when SheetJS is cached/online, `.csv` fallback that always works offline.
- **Parties** (`people.js` + `ledger.js`):
  - Separate Customers (**Receivable**) and Suppliers (**Payable**) tabs, with clean English labels throughout.
  - Bills / returns / purchases derived live; manual payment and credit entries stored in `mx_ledger_v1`.
  - Running balance, WhatsApp payment reminder link, editable opening balance.
  - Full Tally ledger / khata statement (`#party`) with date-wise bills, **You Gave / You Got** payment entries, running Dr/Cr balance, and an A4 print / PDF statement.
  - `#parties` is a Tally-style overview: stock value, receivable and payable KPI cards, a theme-aware receivable/payable + cashflow graph, quick masters and a day book.
- **Acceptance:** ledger balances reconcile with bills/purchases; works offline; no changes to sync schema.

### Phase 4 — Pro Label Studio (4Barcode-class)
**Goal:** full precision label design studio. **Status: implemented (offline-first).**
- Upgraded `labeldesign.js` (canvas editor) + `barcode.js` (symbologies):
  - **Precision units:** internal mm, mm / inch display + input with rulers, grid, snapping and zoom.
  - **Transforms:** drag, 8 resize handles, rotate `0/90/180/270`, multi-select, align/distribute, lock.
  - **View:** zoom / pan, layer manager (forward / backward / lock / delete), full undo / redo history.
  - **Objects:** single/multi-line text with auto-fit, bold/italic/underline, voice dictation (Web Speech API), barcode, QR, shapes (rect/line/ellipse), image/logo upload, borders, icons and custom/nutrition tables.
  - **Symbologies:** Code128 A/B/C, GS1-128 (AI parser), EAN-13, EAN-8, Code39 / Code39 Extended, Codabar, ITF-14 with bearer bars, QR, and local ECC200 DataMatrix (digits only, 10x10 to 16x16); PDF417 uses cached `bwip-js@4.4.0` for legacy labels.
  - **Variable data (11 sources):** Direct text, Input Form, Date & Time (incl. day-of-year), Date Offset, Counter, Field Link, Database/Excel rows, List, Check Digit, Read & Print, Math Field.
  - **Templates:** free custom designs saved in coloured categories (Jewellery, Garments/MRP, Shipping, Food/Grocery, Other); paid pre-designed presets (`isPaid`) for jewellery `100×15 / 100×12 / 92×15 / 92×12 / 90×15 / 90×12 / 63×11`, garments `50×50 / 50×25` and shipping `100×100 / 100×150`.
  - **Rat-tail jewellery geometry (Batch 3):** the seven jewellery sizes store `rattail` metadata (`printW / fold / tail`). The printable area has **two flaps** split by a vertical dashed fold line; the right tail is shaded with hatching and labelled **“Tail — Do Not Print”** in the editor only. Element painting, thumbnails and every print path are clipped to the printable flaps, so the tail never prints.
  - **Studio UX (Batch 3):** `#labels` opens with two primary cards — **+ Create Blank Label** and **Browse Pro Templates** — with category filters for Jewellery, MRP/Garments, Shipping and Custom. The editor adds a persisted **Live Preview (ON/OFF)** zoom window docked above the canvas, live X/Y ruler highlights and dotted selection guides, a prominent **✓ Done** in the selection bar, a compact two-row tool ribbon, and **Align & Distribute** measured against the active printable area.
  - **Auto-Generate Designs (Batch 3):** a modal takes Shop Name, Item, Purity, Gross/Net Weight, Price and Barcode/QR value, then builds **6 distinct balanced layouts** for the chosen rat-tail size. The chosen design is saved to My Labels and can be opened or printed immediately.
  - **Shared Template Store (Batch 3):** Admin publishes custom designs to `labelTemplates` with assignment to all or selected customers and a **Free / Paid (Pro)** toggle. Presets default to Paid; custom templates default to Free. Locked Pro templates still show a clean white-paper preview with **Unlock / Buy Pro Plan**, sending a `requests` entry (`kind:'label-template'`) and linking to the Gold Pro plan or Admin WhatsApp/UPI upgrade.
- **Storage (additive):** `mx_studio_v1` (counters + category colours) and `mx_studio_import_v1` (imported Excel/CSV rows, capped).
- **Paid gating:** `LD.pro()` allows Admin and `MexigoAccess.can('allowPaidLabelTemplates')` in cloud mode (Gold Pro or an admin override); local-only mode still uses `DB.d.set.studioPaid` for Free-vs-Paid testing. Custom tools stay free for everyone. Settings has a temporary local **Label Studio** card (`studioPaid`, default unit, snap).
- **Rule:** keep the existing label print path working (`Thermal.send`, ESC/POS); new features degrade gracefully to system print. `cloud.js` is unchanged; Phase 5 adapters and the Print Queue consume this label model additively.
- **Acceptance:** mm-accurate rendering, undo/redo stable, all symbologies scannable, `.xlsx` import offline.

### Phase 5 — Printer Languages, Calibration & Print Queue
**Goal:** speak TSPL, ZPL, CPCL and ESC/POS raster, auto-calibrate media, and queue label jobs. **Status: implemented (offline-first).**
- **Adapters** (additive in `print.js`, `LabelPrint`):
  - `LabelPrint.bytes(label, bits, copies)` encodes the Phase-4 bitmap into **TSPL** (`SIZE`/`GAP`/`BLINE`, `SPEED`, `DENSITY`, `SET RIBBON`, `BITMAP`, `PRINT`), **ZPL** (`^PW`/`^LL`/`^LH`/`^MD`/`^PR`/`^MT`/`^MN`/`^GFA`/`^PQ`), **CPCL** (`! 0 …`, `PAGE-WIDTH`, `CONTRAST`, `EG`, `FORM`, `PRINT`) and **ESC/POS raster** (`GS v 0`).
  - `thermal.js` and `native.js` are **unchanged**; all languages use the existing `Thermal.send()` transport.
  - Language resolves from the printer profile (`lpLang`) or the label `mode` (`tsc` → TSPL, `zpl` → ZPL, `auto` → ESC/POS). Receipts still use `Print.run()` and the 8 templates unchanged.
- **Printer profile** in Settings (`settings.js`): language, 203/300 DPI, speed, density, Direct Thermal vs Thermal Transfer, media sensor (Auto / Gap / Black mark / Continuous), X/Y offsets, gap and inter-label delay. Stored additively on `DB.d.set` (`lpLang`, `lpDpi`, `lpSpeed`, `lpDensity`, `lpPrintMode`, `lpSensor`, `lpX`, `lpY`, `lpGap`, `lpDelay`).
- **Calibration:**
  - **1-Tap Auto-Calibrate Paper & Gap** sends `GAPDETECT` + `SIZE` + `GAP 0,0` (TSPL), `~JC` (ZPL) or `FORM` (CPCL), then opens the fine-tune wizard.
  - **Universal Smart Alignment Wizard** prints a millimetre boundary box, centre crosshair and ruler ticks; the user enters or nudges the measured X/Y shift and gap. Saved **per label size** in `mx_label_cal_v1` (plus the profile defaults), and applied automatically to every subsequent label print.
  - ESC/POS printers skip hardware sensing and use the same ruler wizard.
- **Print queue** (`PrintQueue` in `print.js`): local `mx_print_queue_v1` / `mx_print_history_v1`, pending/active/failed jobs, Pause, Resume, Retry, Cancel, inter-label delay, and a 30-job Print History with 1-tap Reprint. Route `#printqueue`; Settings shows a live queue summary.
- **Rule:** receipt printing via the 8 templates must remain byte-identical unless the user opts into calibration.
- **Acceptance:** same label renders correctly on ESC/POS, TSPL, ZPL and CPCL; offsets apply consistently per label size; queue survives reloads; receipts unaffected by default.

### Phase 6 — Admin Feature Flags & Firebase Sync
**Goal:** Admin controls features per user/plan. **This is the only phase allowed to touch Firebase.**
**Status (Parts A & B):** implemented.
- **Part A:** `MexigoAccess` in `cloud.js` reads `users/{uid}.accessPlan` (`free` / `silver` / `goldpro`) plus optional `users/{uid}.features` overrides and caches the resolved flags in `mx_access_v1`. Admin can search users, assign Free / Silver / Gold Pro and toggle the 7 feature keys live from `admin.js`. Gating is wired for calculator billing, A4 documents, UPI QR, paid label templates, variable data, Excel import and auto-calibration.
- **Part B:** `CloudPrefs` in `cloud.js` batch-syncs UPI/printer settings, per-size calibration (`mx_label_cal_v1`) and custom `DB.d.labels` templates to `users/{uid}.settings`, `.calibration` and `.labelTemplates`. It writes only when the payload hash changes, debounces 2.5 s, keeps a 15 s minimum gap between writes and enforces a 700 KB size guard, so Free Tier write counts stay low. On login it restores newer remote prefs (last-write-wins) and is armed only after an authoritative profile read. `mx_prefs_v1` stores the last synced hash/time per uid.
- **Rules:** `firestore.rules` lets users read/write only their own profile and sync fields (`settings`, `calibration`, `labelTemplates`, `prefsAt`, `prefsV`). `plan`, `accessPlan`, `features`/`permissions`, `status` and subscription dates are admin-only, and `plans/{id}` is writable only by verified admins in `admins/{uid}`.
- **Local gating first:** a feature-flag registry (e.g. `Flags` module) that reads local defaults + a cached plan/flag payload; the app works offline with cached flags.
- **Connect to Admin & Cloud** (now unlocked):
  - `admin.js`: UI to toggle any feature per user and per plan; write flags to Firestore (`users/{uid}` / `plans/{planId}`).
  - `cloud.js`: load flags into `localStorage` cache, apply on login/profile change; sync like other profile data.
  - `firestore.rules`: extend rules so only admins write flags; users read their own.
- **Feature flag examples:** calculator billing, UPI QR, A4 docs, ledgers, label studio, symbologies, TSPL/ZPL/CPCL, calibration, xlsx import.
- **Rule:** Auth logic stays untouched; only *add* flag fields and gating checks. Expired/suspended paywall behaviour must not regress.
- **Acceptance:** Admin toggles a feature → user sees it enabled/disabled on next load; offline uses cached flags; no auth regressions.

---

## 3. File Ownership Map (where each phase lands)

| Area | Files | Phases |
|---|---|---|
| Home dashboard / graphs | `reports.js` (`V.home`), `core.js` (nav), new dashboard helper | 1 |
| Bottom nav | `core.js` (`render`), `index.html` (`#nav`), `style.css`, `pos.css` | 1 |
| Calculator billing, UPI QR | `billing.js`, `settings.js`, `barcode.js` (QR reuse) | 2 |
| A4 Invoice / Purchase / Quotation | `print.js` (additive renderer) | 2 |
| Tally A4 studio, challan / e-way, credit notes | `docstudio.js` (new, after `phase1.js`), `print.js` | 2 |
| Inventory | `stock.js`, `catalog.js` | 1, 3 |
| Parties / ledgers | `people.js`, `ledger.js` (new helper) | 3 |
| Label studio | `labeldesign.js`, `barcode.js` | 4 |
| Printer languages / calibration | `print.js`, `thermal.js`, `settings.js` | 5 |
| Feature flags | new `Flags` module, `admin.js`, `cloud.js`, `firestore.rules` | 6 |
| Service worker cache | `sw.js` (bump `mexigo-vN`, add new files) | every phase |

**Never touched (unless a phase explicitly says so):**
- `firebase-config.js`, Firebase Auth code in `cloud.js`, `admin.html`, `firestore.rules` → **Phase 6 only**.
- `thermal.js` transport internals & `native.js` bridge → **extend only** in Phase 5.
- The 8 `print.js` receipt templates (`TPLS`) → **never replace**.
- `index.html` header markup, `openSheet()` system, theme variables, 5-item nav → **preserve** in all phases.

---

## 4. Definition of Done (every phase)

- Works fully offline from LocalStorage/IndexedDB; no network required for core use.
- No new build step; new files added to `index.html` (and `sw.js` cache) in the existing order.
- All 6 themes render correctly; mobile + keyboard-safe (`body.kb`) behaviour preserved.
- Existing routes, `openSheet()` panels, printer status dot, and 5-tab nav still work.
- Browser console clean (no red errors).
- `ARCHITECTURE.txt` and this file updated with any new file/feature additions.
- Backup (`Settings > Backup > Export JSON`) taken before and verified after.

---

## 5. Non-Goals / Explicitly Deferred

- No Firebase schema/auth changes before Phase 6.
- No replacement of the vanilla stack with a framework or build pipeline.
- No removal or redesign of the existing Header, Side Panel, Themes, or Bottom Nav.
- No changes to the existing 8 thermal receipt templates.
- No cloud dependency for any new feature's core function.
