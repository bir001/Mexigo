# Mexigo UI/UX Polish Plan (UI_POLISH_PLAN.md)

Is file ko repo root me rakho (UPDATE_PLAN.md ke saath). OpenCode ko ek baar me SIRF ek step do.
Prompt: `Read ARCHITECTURE.md and UI_POLISH_PLAN.md. Do ONLY STEP <N>.`

---

## GLOBAL RULES (har step pe lagu)

1. Purana architecture mat todo. Existing files, function names, route hashes (#home, #bills, #fastcalc, #challan, #quotation, #taxinvoice, #customers, #suppliers, #stock, #reports, #labels, #settings) aur storage keys (mx_ prefix) same rahenge.
2. Data format backward compatible rahe. Naya field add karo, purana field rename/delete mat karo. Agar migration chahiye to chhota migration function likho jo purana data safe rakhe.
3. In files ko TOUCH mat karo: firebase-config.js, firestore.rules, native.js (window.BilloraNative), FIREBASE-SETUP.txt.
4. Label Studio (#labels, label designer, label templates, label printing) ko bilkul mat chhedo. Baad me alag plan se update hoga.
5. Sirf existing CSS variables use karo: --bg --sf --ink --mut --ln --b --b2 --ok --bad --gold --grad --sh. (--card/--text/--accent/--border nahi.) Sab 6 themes (Rose, Royal Blue, Ocean, Emerald, Dark, Light) me sahi dikhna chahiye.
6. Ek baar me sirf ek file ya ek chhota hissa edit karo. Poori file dobara mat likho. Bade function ko naye helper file me alag karo.
7. Koi naya library download mat karo jab tak step me likha na ho. Charts ke liye plain SVG/Canvas use karo (no big library), taaki app halka rahe aur offline chale.
8. Har step ke end me:
   - `node --check` har badli hui .js file par
   - sw.js ka cache name +1 version
   - `git add -A && git commit -m "<step name>" && git push`
   - Incognito me test: kya sab purane tabs khul rahe hain (Home, Bills, Fast Calc, Challan, Quotation, Tax Invoice, Credit Note, Parties, Stock, Reports, Settings)
9. Agar koi purana feature toot gaya to step ruk jaye aur pehle usko fix karo. Naya kaam aage mat badhao.
10. UI English me hi rahe.
11. Naye code me native select/alert/confirm/prompt use nahi karna; shared themed components use karo.

---

## COMMON UI STANDARD (har screen par follow karna)

| Cheez | Standard |
|---|---|
| Page side padding | 16px (mobile) |
| Card inner padding | 14-16px |
| Card gap | 12px |
| Section title | 15-16px bold, top margin 18px |
| Tap target | minimum 44x44px |
| Body text | 14-15px, labels 12-13px (11px se chhota nahi) |
| Bottom space | page ke last me `padding-bottom: calc(var(--nav-h) + env(safe-area-inset-bottom) + 24px)` taaki floating bottom nav buttons ko na dhake |
| Header | status bar safe area ka dhyan, content header ke niche na chhupe |

**Problem jo screenshots me dikhi:** Challan, Credit Note, Quotation, Tax Invoice ke last wale buttons (Save / Print / PDF) floating bottom nav ke peeche chhup rahe hain. Isko global fix karo (Step 1).

---

## STEP 0 - Audit only (kuch edit nahi)

Goal: pura code padho aur `UI_AUDIT.md` banao. Koi code change nahi.

- Har screen ki file aur render function ki list (home, billing, fastcalc, bills, stock, parties, reports, challan, credit note, quotation, tax invoice, settings, drawer).
- Print/PDF kahan generate hota hai (thermal, A4, A5, custom) aur uska CSS/margin kahan set hai.
- Bill, challan, credit note, quotation, tax invoice kis storage key me save hote hain.
- Kaun se common components baar baar use ho rahe hain (card, modal/bottom-sheet, button, input).
- Jo cheez toot chuki ho (console error, dead button, khali tab) uski list `UI_AUDIT.md` ke end me "Broken" naam se likho.

Done when: UI_AUDIT.md bana, code unchanged.

---

## STEP 1 - Global layout, spacing aur bottom nav overlap fix

Observed: bottom floating nav neeche ke buttons dhak raha hai. Alag screens me padding alag alag hai.

Kaam:
1. Ek common CSS block banao: `--nav-h`, `--pad`, `--gap`, `.page`, `.card`, `.section-title` jaise helpers (sirf allowed variables use karke).
2. Har screen ke root container me `.page` ka bottom padding lagao (rule upar likhi hai).
3. Headings, card radius, card shadow ek jaisa karo.
4. Modal/bottom-sheet: close button, title, content padding, sticky action buttons same pattern.
5. Koi screen ka kaam/logic mat badlo, sirf spacing.

Done when: har screen me aakhri button nav ke peeche nahi chhupta, 360px aur 412px width par.

---

## STEP 2 - Home screen: bade icons aur text

Observed: Create aur Quick Access grid ke icons aur labels chhote hain.

Kaam:
1. Icon box 52-56px, icon 26-28px, label 13-14px semi-bold, 2 line tak wrap, center align.
2. Grid 4 column hi rahe, lekin row gap 16px, tile padding 10px.
3. Section titles (CREATE, QUICK ACCESS) 14-15px.
4. Overview card ke numbers (Sales, Purchases) thode bade, chips (Bills, Profit, Low stock) 13px.
5. Sab themes me contrast check.

Done when: Home pe icons aur text clearly bade dikhte hain, kuch kata nahi.

---

## STEP 3 - Home "More" ko inline expand banao (Google Pay style)

Observed: "More" par side panel khulta hai.

Kaam:
1. Create grid me "More" tap par panel side drawer nahi balki **usi card ke andar neeche expand** hoga (animation 200ms), aur "More" button "Less" ban jayega.
2. Expand hone par saare tools category-wise dikhen:
   - Sales: Invoice, Tax Invoice, Fast Calc Bill, Scan Billing (Step 7 ke baad), Quotation, Challan
   - Returns: Credit Note, Sales Return
   - Purchases: Purchase, Suppliers
   - Stock: Stock, Low Stock, Stock Take
   - Reports: Reports
   - Tools: Print Label, UPI QR Setup, Printers
3. Same icon style, wahi tile size jo Step 2 me bana.
4. Pehle se jo "All tools" link hai wo bhi isi expand ko trigger kare.
5. Side drawer apne tareeke se hi khule (3-dot icon se), More se nahi.

Done when: More tap par neeche tak tools khulte hain, drawer nahi khulta.

---

## STEP 4 - Side drawer ko category me arrange karo

Observed: drawer me 6 theme buttons upar jagah le rahe hain, menu lamba aur bina grouping ka hai.

Naya order:
```
[New Bill  Start touch billing]

SELL
  Dashboard, Fast Billing, Scan Billing, All Bills, KOT Management, Returns
BUY & STOCK
  Inventory & Purchase, Products & Categories, Suppliers
PEOPLE
  Customers, Suppliers
INSIGHTS
  Reports
TOOLS
  Label Designer, Printers & Bill Format
ACCOUNT
  Account, Plans & Pricing, Settings
  Theme (ek chhoti row jo tap par theme sheet kholti hai)
```
Kaam:
1. Theme picker ko drawer ke upar se hata kar ek single row "Theme: Rose >" me badlo jo bottom-sheet me 6 themes dikhaye.
2. Group titles chhote, bold, uppercase, mut color.
3. Active page highlighted.
4. "Billing Details & Printer" ka naam "Printers & Bill Format" rakho.
5. Wordmark (text-only, CSS vars --wm-mexi / --wm-go) jaisa hai waisa rahe.

Done when: drawer me groups clear hain, theme row se theme badalta hai.

---

## STEP 5 - Billing screen (New Bill) alignment + professional POS cart

Observed:
- Product cards me sirf naam aur "Qty" hai, price nahi dikh raha.
- Bill 1..5 tabs khali hone par bhi dikhte hain.
- Bottom me payment chips + format chip + cart bar + Save/Print cluttered.
- Discount sirf pure bill par hai, item par nahi.

Kaam A - Product grid:
1. Har card: naam (max 2 line), sell price bold, stock chhota "Stock 50", add karne par qty badge. Card size equal, text left align.
2. Search bar + scan icon + category chips ek hi row system me, equal height 44px.
3. List/Grid toggle (grid default).

Kaam B - Cart (bottom sheet) professional banao:
1. Header: "Bill 3 - 5 items - Rs 191" + close.
2. Har line: item naam, "Rs rate x qty", qty stepper (- qty +), line total, swipe ya delete icon.
3. **Per-item discount**: line par tap/"Discount" chip -> chhota popup: % ya Rs amount. Line me discount dikhe ("-10%") aur line total badle.
4. **Bill discount** alag rahe (% ya Rs).
5. Summary: Subtotal, Item discounts, Bill discount, GST (CGST/SGST), Round off, Grand Total (bada).
6. Customer (name/mobile) optional, "Add customer" se Customers list se choose bhi ho sake.
7. Payment mode chips (Cash/UPI/Card/Credit), Credit me customer zaroori.
8. Buttons: Save & Print (primary), Save, KOT (agar enabled), Discard.

Kaam C - Bottom bar:
1. Ek hi bar me: cart summary (items + total) left, Print/Checkout right.
2. **Bill format chip upar** (header ke paas): "58mm / 80mm / A4 / A5" ek tap me change hone wala chip, taaki billing ke time format badalna aasan ho. Printer select ka option jaisa hai waisa rahe.

Data: bill object me `itemDiscount` field add karo, purane bills bina is field ke bhi sahi dikhen.

Done when: item par discount lag sakta hai, totals sahi, purane bills khulte hain.

---

## STEP 6 - Empty Bill tabs auto-delete

Observed: Bill 1..5 tabs khali hote hue bhi dikhte hain.

Kaam:
1. Khali tab (0 items, koi customer/note nahi) me small "x" dikhe aur tap par delete ho.
2. Jab bill save/print/discard ho ya tab chhoda jaye aur wo khali ho, to auto-remove ho (kam se kam ek tab hamesha rahe).
3. Naam sequence reuse ho (Bill 1, Bill 2 ...) jisse 5-5 khali tabs na bane.
4. Non-empty tab delete karte time confirm: "Discard this bill?".
5. Maximum open tabs 10.

Done when: khali tabs automatically hat jate hain.

---

## STEP 7 - Fast Calc ko naye tarike se banao + alag history

Observed: abhi qty x amount do box wala keypad hai, flow confusing hai.

Naya flow (keyboard-first):
1. Screen me ek bada display: **Qty** field active. User qty type kare -> **Enter** (ya keypad ka "Next") -> focus **Price** field -> price type kare -> **Enter** -> line add ho jaye.
2. Line add hote hi qty field reset (default 1), focus wapas Qty par. Isi tarah continue.
3. Neeche list banti jaye: `1. qty x price = total`, har line par edit/delete.
4. Upar/niche running total aur items count hamesha dikhe.
5. Optional item name (collapsed "Add name").
6. On-screen keypad rakho (0-9, 00, ., backspace, Next/Add) kyunki mobile par asaan hai; Next button label step ke hisaab se badle: Qty step me "Next ->", Price step me "Add +".
7. Buttons: Clear, Save, Print, Checkout (Checkout ko normal billing me bhej de).
8. **History**: "Save" par bill `fastcalc` type ke saath alag collection me save ho (`mx_fastcalc_history` jaisa naya key). Fast Calc screen ke upar "History" button -> list: date/time, items count, total, tap karne par detail/reprint. Bills page me "Fast Calc" ka alag filter/tab ho; "Sales" me mix na ho jab tak user "Checkout" na kare.
9. Purane Fast Calc ka koi data hai to na hataye.

Done when: sirf qty+Enter, price+Enter se list banti hai, history alag dikhti hai.

---

## STEP 8 - Scan Billing (sirf scanner se billing)

Kaam:
1. Naya tab/page `#scanbill` "Scan Billing". Home More aur drawer me link.
2. Layout: upar scanner (camera) ya "Scan" button, hardware/USB scanner ke liye hidden input jo hamesha focused rahe (barcode + Enter se add).
3. Scan hote hi item list me add (same item dobara scan par qty +1), beep/vibrate feedback.
4. Barcode DB me na mile to "Item not found - Add item?" quick add sheet.
5. Neeche list wahi cart pattern jo Step 5 me bana (stepper, discount), "Bill" button se checkout.
6. Bill normal sales bills me save ho (type: sale, source: scan).

Done when: scan karte karte list banti hai aur ek tap me bill ban jata hai.

---

## STEP 9 - A4/A5 print margins aur preview fit (sab documents)

Observed:
- Quotation, Challan, Credit Note, Tax Invoice ke A4 preview ko width me cut dikhate hain (right side "DELIVERY CH...", "AMOUN...") - horizontal scroll hota hai.
- A4 margin default 2mm hai aur table border kagaz ke kinare ke paas chala jata hai.
- Table columns kuch jagah overflow ho jaate hain.

Kaam:
1. **Print CSS**: `@page { size: A4; margin: 0 }` rakho, aur document wrapper par fixed padding do: A4 par 12mm chaaron taraf, A5 par 8mm, thermal par 2-3mm. Settings me "Margin (mm)" ka default A4 ke liye 12 ho; user badal sake.
2. Content width = kagaz width - 2 x margin. Table `table-layout: fixed`, `width: 100%`, `word-break` lagao taaki kuch na kate.
3. **Preview**: A4 page ko container width ke hisaab se `transform: scale()` karke poora dikhao (no horizontal scroll). Pinch/zoom optional.
4. Page break: items zyada ho to header repeat ho, totals block `page-break-inside: avoid`.
5. Ye common helper `docPrintCss(size, marginMm)` jaisa ek jagah bane aur Invoice, Tax Invoice, Quotation, Challan, Credit Note, Sales Return, Purchase sab use karen.
6. Footer: "This is a computer generated document", signature box andar rahe, kinare se chipke na.

Done when: PDF aur Print me chaaron taraf barabar gap, koi text cut nahi.

---

## STEP 10 - Tax Invoice: kai items ke liye fast entry (Tally-like)

Observed: har item ek bada card hai, 20 items me bahut scroll aur boring.

Kaam:
1. Item cards ki jagah **compact table-style rows**: Item | HSN | Qty | Rate | Disc% | GST% | Amount, ek line me (mobile par horizontal scroll nahi - 2 line row: upar item name + amount, neeche qty/rate/disc/gst chhote inputs).
2. Item name par product search/autocomplete (Inventory se rate, HSN, GST auto fill).
3. Enter dabane par agla field/agli row; last field par Enter = new row.
4. Har row me duplicate/delete chhote icons.
5. **Sticky bottom bar**: Taxable | CGST | SGST | Total + Save button, taaki scroll kiye bina total dikhe.
6. Party select Customers se (auto GSTIN, address, state).
7. Preview Step 9 ke margin/fit rules se.

Done when: 15-20 items bina lamba scroll ke tezi se daale ja sakte hain.

---

## STEP 11 - Quotation aur Challan

Quotation:
1. Tax Invoice jaisi compact item rows (Step 10 ka component reuse).
2. Status (Draft, Sent, Accepted, Rejected, Expired), Valid-till, "Convert to Invoice" button.
3. History list me search, status filter, duplicate, re-print.
4. Print: Step 9 ke margin rules.

Challan:
1. Item rows me RATE/UNIT jo cut ho rahe hain unko responsive banao.
2. Challan history achhe se: No., date, consignee, vehicle, e-way no., qty, value, status (Draft, Dispatched, Delivered); search, filter, reprint, duplicate, "Convert to Invoice".
3. Delivery note ka alag counter (DC-0001...).
4. E-way details (transporter, vehicle, distance) saved list se suggestions.

Done when: dono ka record list me sahi dikhta hai aur print sahi margin ke saath.

---

## STEP 12 - Credit Note aur Sales Return alag pages

Observed: ek hi page "Credit Note / Sales Return" hai.

Kaam:
1. Do alag pages/routes: `#creditnote` aur `#salesreturn`. Home More aur drawer me dono alag link.
2. **Sales Return**: original bill choose -> returned items qty -> stock wapas add, refund (cash/UPI/credit adjust), reason. Apna numbering (SR-0001).
3. **Credit Note**: original bill ya direct party, amount/items, reason (discount, rate difference, return), customer ledger me credit entry. Apna numbering (CN-0001).
4. Dono ki apni history list, search, filter, reprint, PDF.
5. Dono ka A4 template Step 9 ke margin ke saath.
6. Purane credit notes (agar hain) apne aap Credit Note list me dikhen.

Done when: dono alag pages par alag data, ledger/stock sahi update.

---

## STEP 13 - Customers aur Suppliers alag pages + ledger

Observed: dono ek "Parties" page me toggle se hain.

Kaam:
1. `#customers` sirf customers dikhaye, `#suppliers` sirf suppliers. Toggle hata do, alag header/title.
2. Har party ka detail page: naam, mobile, GSTIN, address, opening balance, current balance.
3. **Ledger**: date wise entries (bill, payment, return, credit note), running balance, filter by date, PDF/Print/Share statement.
4. Customers: "Receive payment", "Send reminder (WhatsApp/SMS link)", top debtors.
5. Suppliers: "Make payment", purchases list, top payables.
6. Search, sort (name, balance), "With balance" filter.
7. Purane parties ka data same rahe (same storage key), sirf view alag.

Done when: dono alag page par, ledger sahi dikhta hai.

---

## STEP 14 - Stock page advanced

Kaam:
1. Top summary cards: Total items, Stock value (cost), Sale value, Low stock, Out of stock.
2. Filters: category, low stock, out of stock, search, sort (name, qty, value).
3. Item add/edit form: name, category, barcode, cost, price, GST%, HSN, unit, opening stock, low stock alert, expiry (optional).
4. **QR/Barcode se stock entry**: "Scan to add stock" - scan item -> qty daalo -> stock badhe (movement history me "Scan add"). Naya barcode ho to item banane ka option.
5. Stock Take mode: scan karke counted qty daalo, system difference dikhaye, "Apply" par adjust.
6. +/- quick buttons ki movement history me spam mat ho: 2 second ke andar wale quick changes ek entry me merge karo.
7. Item detail: movement history, sales/purchase summary, barcode/QR label print shortcut (Label Studio ko bina chhede sirf link).
8. Excel/CSV import-export jaisa hai waisa rahe.

Done when: scan karke stock entry hoti hai, stock take ho jata hai.

---

## STEP 15 - Reports ko pro POS analytics banao

Kaam (plain SVG charts):
1. Period tabs same (Today/7/30/Year/All/Custom) + compare with previous period (+/- %).
2. KPI cards: Net sales, Bills, Profit, Margin %, Purchase, Avg bill value, GST collected.
3. Charts: sales trend (line/bar), sales vs purchase vs profit, payment mode split (donut), category-wise (bar).
4. Item analysis table (tap karne par detail): item, qty sold, revenue, cost, **profit**, margin %, stock left. Sort by profit/qty. Top 10 / Bottom 10, "dead stock" (bika nahi).
5. Customer analysis: top customers, pending dues.
6. Time analysis: busiest hour/day.
7. Insights card (rule-based text): "Chips ka margin sabse kam hai", "5 items 30 din se nahi bike", "Low stock: ..." .
8. Export Excel/PDF jaisa hai waisa rahe.

Done when: reports me graphs aur item-wise profit dikhta hai, 0 data par "No data" clean dikhe.

---

## STEP 16 - Home "Sales vs Purchase" graph + Cashflow merge

Observed: graph me sirf din ke naam aur ek bar hai, values/legend ka matlab clear nahi; Stock page ke Cashflow graph se duplicate.

Kaam:
1. Home graph: 7 Days / 30 Days toggle, bars ke upar value, tap par tooltip (Sales, Purchase, Profit), Y axis labels, legend clear.
2. Upar chhota summary: "Net this week: Rs X (+/- % vs last week)".
3. Stock/Parties ka duplicate Cashflow graph hata kar sirf link "View in Reports".
4. Empty state: "No sales yet - make your first bill".

Done when: graph samajh aata hai aur zero data par bhi sundar dikhta hai.

---

## STEP 17 - UPI QR: use samjhao aur WhatsApp-jaisa flow

Concept: Shop owner apni UPI ID dalta hai. Bill me amount ke saath QR banta hai. Customer kisi bhi UPI app se scan karke exact amount pay karta hai.

Kaam:
1. Settings me UPI QR section ke upar chhota explainer + "How it works" 3 steps (already hain) ko bada karo, example ke saath.
2. **Billing me UPI payment select hone par full-screen QR sheet** khule: bada QR, amount, shop naam, "Payment received" button (bill paid mark kare), "Share QR" button.
3. Printed bill (thermal + A4) par QR chhota, amount ke saath, margin ke andar.
4. Bill share: WhatsApp share link/PDF/image (Web Share API) - "Share Bill" button bills list aur print ke baad.
5. UPI ID validate (`name@bank` format), "Test QR" button.
6. Static QR upload fallback jaisa hai waisa.

Done when: UPI se bill karte waqt screen par QR aata hai aur paid mark hota hai.

---

## STEP 18 - Printers & Bill Format settings ko clear sections me todo

Observed: ek lambi settings page me sab mix hai.

Naya structure (Settings > "Printers & Bill Format"), upar segmented tabs ya cards, har section ke neeche ek line ka explanation:

1. **Connect Printer** - "Printer kaise jodna hai": RawBT / System print dialog / Mexigo Android app, Test Print, connection status.
2. **Bill Format** - "Bill kis size aur style me niklega": Paper size (58/80/A4/A5/custom), Bill template, A4 document template.
3. **Header & Footer** - "Bill ke upar/niche kya likha aaye": Bill heading, header text, footer message, logo, terms & conditions.
4. **Payment & QR** - UPI QR, bank details, payment details.
5. **Print Layout** - font size, margin, copies, thermal print style (Text/Graphic).
6. **Label Printer** (Label Studio se juda) - printer language, DPI, calibration, offsets, print queue. Sirf UI regroup, logic mat badlo.

Har section ke upar breadcrumb aur "Which setting do I need?" ek chhoti quick help card:
- "Bill ka size badalna hai -> Bill Format"
- "Bill ke upar naam/neeche message -> Header & Footer"
- "Printer jodna -> Connect Printer"
- "Label sahi jagah nahi chhap raha -> Label Printer"

Done when: kisi bhi setting tak 2 tap me pahunch sakte hain.

---

## STEP 19 - Branding: logo, splash aur default theme

Kaam:
1. Naya Mexigo logo (png ready, `~/storage/shared/Mexigov1/new mexigo logo.png`) splash screen, favicon, PWA icons, apple-touch-icon me lagao. Header aur drawer me wordmark text-only rahe (mexi + go alag rang).
2. Splash: ek hi logo (duplicate "mexigo" text na ho), chhota fade/scale animation, 1-1.5s, aur app ready hote hi hat jaye. Purana logo cache me na dikhe: sw.js cache name +1 aur precache me naye icons.
3. **Default theme**: pehli baar app khulne par (jab localStorage me theme saved na ho) ek default theme set ho (tumhare choice ka - jo `DEFAULT_THEME` constant me ek jagah likha rahe). Pehli baar ke baad user ka chuna theme yaad rahe.
4. 6 themes: Rose, Royal Blue, Ocean, Emerald, Dark (full black, mexi white, go green), Light. Indigo/Midnight pehle ke hisaab se removed rahe.
5. Android app icon/splash ke liye jo assets chahiye unki list `BRANDING_NOTES.md` me likho (native files chhedna mat).

Done when: naya logo splash me, default theme first open par, cache problem nahi.

---

## STEP ORDER (recommended)

0 -> 1 -> 9 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 -> 10 -> 11 -> 12 -> 13 -> 14 -> 15 -> 16 -> 17 -> 18 -> 19

(Margin/preview fix 9 pehle isliye ki baaki document steps usi par based hain.)

---

## STEP COMPLETION CHECKLIST (har step ke baad copy karke OpenCode ko do)

- [ ] node --check passed on every edited JS
- [ ] sw.js cache name +1
- [ ] firebase-config.js, firestore.rules, native.js, Label Studio untouched
- [ ] sirf allowed CSS variables use hue
- [ ] git commit + push
- [ ] Incognito test: Home, Bills, New Bill, Fast Calc, Stock, Parties, Reports, Challan, Quotation, Tax Invoice, Credit Note, Settings sab khulte hain

---

## STEP 13C - App-wide native controls sweep

Kaam: poore app me jahan bhi native <select>, alert(), confirm(), prompt(), native date/time picker popup dikhta hai, unhe themed component se badlo (mxMenu, themed confirm sheet, themed date picker). Naye steps me native controls use mat karo, sirf shared components. Done when: koi bhi screen par phone ka default popup/dialog nahi dikhta.
