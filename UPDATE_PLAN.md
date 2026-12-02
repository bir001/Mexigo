# MEXIGO — UPDATE_PLAN.md

Isko repo ke root (`~/Mexigo/`) mein rakho. OpenCode mein har baar sirf ek step chalao:

> Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY "STEP N". Stop when it is done and do not start the next step.

Ek step khatam hone par: phone pe test karo -> theek hai to hi agla step.

---

## GLOBAL RULES (har step pe lagu)

1. Sirf wahi step karo jo bola gaya hai. Agla step shuru mat karo.
2. Ye files mat chhuo: `firebase-config.js`, `firestore.rules`, `native.js`, `cloud.js` (auth hissa), `admin.html`.
3. Thermal receipt ke 8 templates (`TPLS` in `print.js`) aur `Print.run()` receipts ke liye mat badlo.
4. CSS mein sirf ye variables use karo: `--bg --sf --ink --mut --ln --b --b2 --ok --bad --gold --grad --sh` (pehle `style.css` / `pos.css` mein check karo ki ye sach mein defined hain). Ye naam MAT use karo: `--card`, `--text`, `--accent`, `--border` (ye is app mein nahi hain, isse styling toot jaati hai).
5. A4 print preview/PDF ke andar hi `#fff` kagaz aur `#000` text allowed hai. Baaki app mein hard-coded colour nahi.
6. Naye forms/dialogs `openSheet()` / `Dlg.confirm()` / `Dlg.prompt()` se. Naya modal system mat banao.
7. Koi framework, bundler, ya external CDN nahi. Sab offline chalna chahiye.
8. Har step ke end mein:
   - Har `.js` file pe `node --check file.js` chalao, error ho to theek karo.
   - `sw.js` ka cache naam ek version badhao (`mexigo-vN` -> `mexigo-vN+1`) aur nayi file cache list mein jodo.
   - `ARCHITECTURE.md` mein 1-2 line likho ki kya hua (sirf jo sach mein code mein gaya).
   - `git add -A && git commit -m "step N: ..." && git push`
9. Agar kuch pehle se toota mila aur step se related nahi, to bas end mein list kar do. Khud mat badlo.
10. End mein 5 line ka report do: kaun si files badli, kya test karna hai.

---

## STEP 0 — Diagnosis (sirf padho, kuch badlo mat, sirf report)

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 0. Do not edit any file.
1. Run `node --check` on every .js file in the repo root and list the ones with errors (file + line + message).
2. Open index.html and list the <script> tags in order. Tell me if any of these are missing or after a file that uses them: core.js, phase1.js, docstudio.js, ledger.js, people.js, stock.js, billing.js, print.js, labeldesign.js, settings.js, reports.js.
3. Open sw.js: tell me the current cache name and whether every file from index.html (including docstudio.js and ledger.js) is in its cache list.
4. Find the route table in core.js. For every route (#home, #billing, #parties, #customers, #suppliers, #party, #a4templates, #challan, #creditnote, #stock, #reports, #labels, #settings, #printqueue, #fastcalc) tell me if the view function it points to exists and is defined.
5. grep the repo for the CSS variable names --card, --text, --accent, --border that are used but not defined in style.css/pos.css. List file + count.
6. grep the repo for "Coming in Phase 2" and Hindi characters (U+0900-U+097F) and list where.
Give a short report. No edits.
```

---

## STEP 1 — Toote hue tabs aur functions theek karna

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 1.
Fix everything the STEP 0 style checks find, in this order:
1. Any JS syntax error or "x is not defined" error: fix at the source (do not wrap in try/catch to hide it).
2. Every route in the core.js route table must open without a console error. Add a safe fallback view only if the real view is truly missing.
3. Replace any use of --card, --text, --accent, --border with the real variables (--sf, --ink, --b, --ln) in all files except inside A4 print previews.
4. Make sure index.html loads every file in the correct order and sw.js caches all of them. Bump the sw.js cache version.
5. Remove the "Coming in Phase 2" placeholder only if a real module for that route already exists; otherwise leave it for its own step.
6. Remove Hindi text from #customers and #suppliers tab labels (use "Receivable" and "Payable").
Do not redesign anything. Only repair. At the end list each route and write OK / BROKEN.
```

Test: har tab kholo (Home, Billing, Labels, Stock/Parties, Settings, Reports, Customers, Suppliers). Chrome mein site data clear karke ya incognito mein kholo, kyunki purana cache dikhta hai.

---

## STEP 2 — Stock & Parties hub (#parties)

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 2. Edit only the file that owns #parties (people.js / ledger.js / stock.js, check ARCHITECTURE.md file map).
Rebuild the #parties screen so it fills the page:
1. Three KPI cards in one row: Stock Value, Receivable (To Collect), Payable (To Pay). Values from DB.d.prods, bills, buys and mx_ledger_v1.
2. One compact SVG bar chart: Receivable vs Payable (no external library, theme variables only).
3. A "Masters" list card with rows and chevrons: Inventory & Stock, Customer Ledgers, Supplier Ledgers, Low Stock Alerts, Day Book, Reports, Items & Categories.
4. Add padding-bottom: 115px so nothing hides behind the bottom nav.
Keep the old routes #stock, #customers, #suppliers working. Use openSheet only for dialogs.
```

---

## STEP 3 — Tally-style A4 Tax Invoice template (docstudio.js + print.js)

Problem: A4 invoice ka asli Tally jaisa layout nahi bana. Ye exact layout banao.

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 3. Edit docstudio.js and print.js (A4 renderer only).
Build `Doc.invoiceHTML(inv, shop)` that returns a full A4 page string, used by the live preview, direct print and PDF.
Page CSS: @page { size: A4; margin: 8mm } ; body white, text black, font 11px Arial/Helvetica ; every section in a 1px solid #000 box ; table thead repeats on each page (display: table-header-group) ; tr { page-break-inside: avoid }.
Layout top to bottom (Tally Prime style):
 A. Title row: "TAX INVOICE" centered, small right text "(ORIGINAL FOR RECIPIENT)".
 B. Two columns: LEFT = shop name (bold), address, GSTIN, State name + code, phone, email. RIGHT = grid of: Invoice No., Dated, Delivery Note, Mode/Terms of Payment, Buyer's Order No., Dispatch through, Destination.
 C. Two columns: LEFT "Consignee (Ship to)" then "Buyer (Bill to)" with name, address, GSTIN, State name + code, Place of Supply. RIGHT = terms of delivery.
 D. Items table, columns: Sl No | Description of Goods | HSN/SAC | Quantity | Rate | per | Disc. % | Amount. Below the rows add CGST / SGST (or IGST) lines and Round Off line, then a bold Total row with total quantity and total amount in Rs.
 E. "Amount Chargeable (in words)": INR ... Only. Write a helper `rupeesInWords(n)` using the Indian system (Thousand, Lakh, Crore) with paise.
 F. HSN/SAC tax summary table: HSN/SAC | Taxable Value | CGST Rate | CGST Amount | SGST Rate | SGST Amount | Total Tax Amount (use IGST Rate/Amount columns instead when inter-state). Last row = totals. Below it: "Tax Amount (in words): INR ... Only".
 G. Footer two columns: LEFT = Company's Bank Details (Bank name, A/c no., IFSC, Branch) + UPI QR (existing offline QR generator) + "Declaration" text + Terms. RIGHT = "for <shop name>" and blank space then "Authorised Signatory".
 H. Last centered line: "This is a Computer Generated Invoice".
Tax rule: if shop state code equals Place of Supply state code, use CGST + SGST (rate/2 each), else IGST. Compute tax per HSN group from item rows.
Form in #a4templates: Party name, GSTIN, address, state, place of supply, invoice no (auto from a counter in mx_studio_v1), date, items (add/remove rows: name, HSN, qty, rate, disc %, GST %), bank details (saved in settings and reused), notes. Live preview below the form (scaled to fit the phone width with CSS transform: scale, inside a horizontally scrollable wrapper).
Buttons: Save (to register), Print (window.print on a clean iframe/popup with only the invoice), Save PDF (same print dialog, tell the user to choose "Save as PDF"), Share (navigator.share if available).
Register: searchable list (invoice no, date, party, amount, Paid/Unpaid toggle), tap a row to reopen, duplicate, delete. Store in mx_studio_v1 additively.
Do not touch the 8 thermal templates. Test with 3 items at 5%, 12% and 18% GST.
```

---

## STEP 4 — Quotation A4 template

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 4. Edit docstudio.js and print.js only.
Build `Doc.quoteHTML(q, shop)` for A4, same page CSS as the invoice (white, black text, @page A4 margin 8mm).
Layout: 
 A. Header: shop logo (if set), shop name, address, phone, GSTIN on the left; "QUOTATION" big on the right with Quote No., Date, Valid Till.
 B. "Quotation For" box: party name, phone, address, GSTIN (optional).
 C. Items table: Sl | Item / Description | HSN | Qty | Rate | Disc % | GST % | Amount. Totals block: Subtotal, Discount, GST, Grand Total, amount in words (reuse rupeesInWords).
 D. Terms & Conditions (numbered list, editable default text saved in settings), bank/UPI details with UPI QR, "Thank you for your business".
 E. Signature box: "for <shop name>" and "Authorised Signatory".
Quotation Manager in the Quotations tab of #a4templates: form (party, valid-till date picker, items, terms), live preview, Save, Print, Save PDF, WhatsApp share (wa.me link with a short summary text), register list with status chips (Draft / Sent / Accepted / Expired — Expired is automatic when valid-till has passed), and a "Convert to Tax Invoice" button that copies party + items into a new invoice form and marks the quote Accepted.
Fix the Home "Quotation" tile so it opens this Quotation Manager (not Fast Calc). In Fast Calc the "Quote A4" button must pass its lines into the same quote form.
Store in mx_studio_v1 additively. Test: create quote, print, convert to invoice, reopen from register.
```

---

## STEP 5 — Challan / E-Way + Credit Note check

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 5.
Open #challan and #creditnote. If either still shows a placeholder or a button that does nothing, make it real:
 - Delivery Challan: consignee, transporter name, vehicle no, E-Way Bill no, distance (km), item list, A4 print (use the same white A4 CSS as the invoice) + history register. No stock-value or sales total change.
 - Credit Note: pick original bill/party, choose returned items + qty, auto refund amount, restores stock, posts a credit entry to the party ledger (mx_ledger_v1), A4 print + register.
If they already work, just fix visible bugs (empty buttons, missing labels, no bottom padding 115px). Report what you changed.
```

---

## STEP 6 — Home screen polish

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 6. Edit the files that own V.home (reports.js / phase1.js) and style.css / pos.css.
1. CREATE and QUICK ACCESS become two single cards (background var(--sf), border 1px var(--ln), radius 16px, padding 14px 8px), each with a 4-column grid, row-gap 16px. Remove the inner coloured square behind each icon. Icon 24px, colour var(--b); label 11.5px, weight 500, 6px below the icon.
2. CREATE items (7 + More): Invoice, Fast Calc Bill, Purchase, Quotation, Print Label, Challan, Credit Note, More. QUICK ACCESS items (7 + More): Label Studio, Customers, Suppliers, Reports, A4 Templates, UPI QR Setup, Printers, More. "More" opens openSheet() with the rest of the tools.
3. Header wordmark must keep the two-colour mexi/go style that already exists (do not change it) — only fix it if it is wrong on a light theme.
4. Add padding-bottom: 115px to #home, #settings, #reports, #customers, #suppliers, #stock, #labels, #parties so charts and inputs do not hide behind the floating nav.
5. Remove the redundant grid icon next to "My Shop" and use a small theme-switch icon (opens the existing theme chooser).
Check all 6 themes.
```

---

## STEP 7A — Desktop split-screen POS (#billing)

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 7A. Edit billing.js and pos.css.
At min-width: 768px render #billing as two columns: LEFT 60% = bill tabs, search/barcode, category chips, item grid (auto-fill, min 150px). RIGHT 40% = sticky cart panel: item rows with qty +/- , discount, customer mobile/name, note/table, payment chips (Cash/UPI/Card/Credit), paper size chip, subtotal / GST / grand total, and big Save & Print, Save, KOT, Discard buttons always visible (no popup).
Below 768px nothing changes. Reuse the existing Cart / TAB / saveBill() functions, do not rewrite them. Keyboard: F2 focus search, Enter add item, F9 Save & Print.
```

## STEP 7B — Pro UPI QR + waiting status + customer display

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 7B. Edit billing.js and pos.css. Gate with the existing MexigoAccess flag for UPI QR.
When payment mode = UPI and the user taps Save/Print: open openSheet() with a large amount-embedded UPI QR (reuse the offline QR generator and existing UPI settings), the exact total, a pulsing "Waiting for payment…" line, a green "Payment Received ✓" button (marks paid, saves bill, prints) and a "Cancel" button. A bill is NOT saved as paid until the cashier taps Payment Received.
Add "Open Customer Display ↗": opens window.open() with a clean page that shows live cart lines, total and (during UPI) the same QR, updated through BroadcastChannel / localStorage events. Works on a second monitor or tablet.
```

## STEP 7C — Cash drawer

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 7C. Do NOT change thermal.js transport internals; only add a helper next to it.
Add `Thermal.openDrawer()` sending ESC p 0 25 250 (bytes 0x1B 0x70 0x00 0x19 0xFA) through the existing Thermal.send(). Add Settings: toggle "Open cash drawer on cash sale" and a manual "Open drawer" button. When a Cash bill is saved/printed and the toggle is on, call it after the receipt bytes. Never call it for UPI/Card/Credit.
```

---

## STEP 8 — Settings clean-up

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 8. Edit settings.js and style.css/pos.css.
1. Active printer card: replace the huge solid circle with a small checkmark badge (22px).
2. Group the long page into collapsible sections with a one-line helper under each title:
   (a) Printer Connection: RawBT, System print, Android app, Test Print, Cash drawer.
   (b) Receipt & Paper: paper size (2"/3"/4"), bill template, header, footer, UPI ID and QR, font size, margin.
   (c) A4 Documents: heading, terms, bank details, signature name.
   (d) Label Printer & Calibration: language, DPI, speed, darkness, sensor, X/Y offset, gap, 1-Tap Auto-Calibrate, Alignment wizard, Print queue.
3. Add padding-bottom 115px.
Do not rename any stored setting keys.
```

---

## STEP 9 — Alignment wizard (clean redesign)

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 9. Edit the alignment wizard only (labeldesign.js / settings.js / print.js, wherever it lives).
1. Preview area: plain light-grey background (no pink checkerboard), the ruler label drawn large and crisp.
2. Replace the two nudge rows + Left/Right/Up/Down by ONE pad: 4 arrow buttons + a step selector chips (0.1 / 0.5 / 1 mm).
3. X shift, Y shift, Gap in one compact row.
4. Buttons: Print ruler label, Hardware auto-calibrate, Save calibration, Reset. Move the long help text behind a "?" icon that opens a short tip.
5. Save the offset per printer profile + label size in mx_label_cal_v1 as today.
```

---

## STEP 10A — Label editor: select, done, ruler guides

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 10A. Edit labeldesign.js.
1. Add a clear "✓ Done" button in the selection bar that deselects the object.
2. Dotted guide lines from the selected object's edges onto the top and left rulers, with the X / Y mm value highlighted on the rulers.
3. Tool ribbon: show a visible scroll hint (fade + small arrow) or a 2-row layout so users see there are more tools.
4. Overlap guide: show a red outline when two barcode/QR objects overlap.
```

## STEP 10B — Label editor: Align + live preview

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 10B. Edit labeldesign.js.
1. Align & distribute: with 1 item selected, Left/Center H/Right/Top/Center V/Bottom align to the printable area (on rat-tail tags, the printable flap area). With 2+ items, align to the selection. Distribute H/V needs 3+ items; show a short message otherwise.
2. Live Preview ON/OFF mini window above the canvas that shows a zoomed copy while dragging, so the finger never hides the object. Remember the on/off choice.
```

## STEP 10C — Label printing and preview

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 10C. Edit print.js and labeldesign.js.
1. Print label sheet: remove the pink transparent checkerboard behind the preview; use a plain white label on light-grey.
2. Print to printer must go through Thermal.send / the Android bridge directly. The Android system print dialog (A4, "Printer: Not selected") must open only when the user taps the separate "System print" button. For system print set @page size to the exact label size (e.g. 50mm 25mm), margin 0, one label per page.
3. If label width is larger than the printer paper width, show a clear warning with a "Fit to paper" button and the exact paper size.
4. Template cards: print button must have a text label ("Print"), Unlock button label clear.
```

## STEP 11 — Label Studio landing and admin template store (check)

Prompt:

```
Read ARCHITECTURE.md and UPDATE_PLAN.md. Do ONLY STEP 11.
Open #labels. Make sure the first screen has two big cards: "Create Blank Label" and "Browse Templates" with category filters, and that jewellery templates show the tag shape (printable flaps + fold line + shaded tail). Test Auto-Generate Designs produces 6 layouts. In admin (admin.js / admin-labels.js): publish template, Free/Paid toggle, assign to users. Fix only what is broken and report.
```

---

## Order yaad rakho

0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7A -> 7B -> 7C -> 8 -> 9 -> 10A -> 10B -> 10C -> 11

Har step ke baad: phone pe incognito mein test, phir agla.
