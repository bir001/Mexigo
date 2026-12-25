# Quick Labels, Form Templates, and Label Inventory — Plan

Status: planning only. This branch (`label-form-plan`) changes no app code and no Firestore rules.
Updated: offline activation and sale are supported locally as **Sync pending**; conflicts are
flagged for explicit user resolution and are never overwritten automatically.
Baseline: `main` at `cdc67abf93c26c749aa64c759264316601c47945` (the Label Studio editor work is already merged).

## 1. Goal and boundaries

Add a fast, form-led way to produce jewellery labels without drawing, and introduce a real
serialized inventory of the physical pieces those labels identify.

In scope for the build:

- A **Quick Labels** form mode with no canvas editing.
- A **form template gallery**: built-in and saved templates, form-based editing, live preview.
- **Designs** as layout choices over the same piece data, with hard readability limits and
  automatic hiding of layouts that do not fit.
- **Label Inventory** as its own lifecycle, separate from product stock and product barcodes.
- Scan-to-bill integration that can only sell and count `Active` pieces.
- Offline preparation, safe cloud sync, export, analysis, and backup.
- A later, optional **RS232 scale through a USB adapter** input for web and the Android APK.

Deliberate non-goals: no visual canvas in Quick Labels; no automatic metal-rate lookup or
making-charge billing; no automatic conflict winner. Activation, sales, and the other lifecycle
actions work offline on the device and stay marked `Sync pending` until accepted; if sync finds a
conflict (for example the same piece was sold on two devices), both versions are preserved and
the user must resolve it. Existing drawn-label editing and billing arithmetic stay intact except
for the explicit hooks below; product-stock meaning is never reused for pieces.

## 2. What the current code gives us

| Existing piece | What can be reused |
| --- | --- |
| `labeldesign.js` (`LD`) | Millimetre label geometry, rat-tail print areas (`getPrintArea` / `geomFor`), the element schema (`text`, `barcode`, `qr`, `image`, `icon`, `line`, `shape`, `border`), text/barcode/QR rendering, bitmap rasterization, print-area clipping rules, sample data, variable-source helpers, B/W picture conversion and icon import, lazy preview thumbnails. |
| `js/templates.js` | Built-in drawn layouts and the general gallery/category/search pattern. These are element arrays, not field-based schemas. |
| `PrintQueue`, `LabelPrint`, `Thermal`, `Native` | Bitmap to printer-language encoding (TSPL/ZPL/CPCL/EPL/ESC-POS), per-size calibration, queue/retry/pause/history, bandwidth-safe job metadata, printer pairing and offline printer handling, native bridge events. |
| `billing.js` | Scan Billing input loop and camera/keyboard scanners (`openScanner`, `mxScan`), product-barcode resolution (`scanFind`, `scanCode`), cart/line tax and discount arithmetic, receipt printing, returns/credit-note entry points. |
| `stock.js` | CSV/XLSX export helpers, import preview/apply pattern, search/filter/sort/history UI patterns, offline-safe movement-log style. Its **semantics are product stock and must not be reused for pieces**. |
| `cloud.js`, `Branch`, `SyncGate` | Auth, profile and branch identity, live-plan checks, offline/online events, reconnect and status UI, two-way sync patterns, Firestore access and error handling. |
| `core.js`, `backup.js`, `native.js` | `DB.d.set`, `uid`, number/money formatting, sheet/dialog helpers, local backup download/restore and cloud-backup shell, `Save.blob`, `window.BilloraNative` bridge pattern. |

## 3. What is missing today

1. **No field-based label model.** Labels are drawn element arrays. Auto-Generate only offers six
   hard-coded rat-tail layouts using text substitutions; it does not model materials, HUID, making
   charges, stone/net weights, copies per piece, or user-required fields.
2. **No fit-safe design engine.** Existing text can shrink to fit (`fit`), and there is no enforced
   readable minimum or rule that hides a design when a required field cannot fit. Nothing proves
   25+ distinct selectable designs.
3. **No piece identity or lifecycle.** `#serial` is a per-template counter that can repeat across
   templates/devices. Labels are not inventory records and have no Draft/Active/Sold/Returned/Void
   history, no reprint-by-identity, and no uniqueness guarantee.
4. **No scan-to-inventory resolution.** `scanCode` checks product barcodes and then falls through to
   creating a product. There is no shared namespace guard, no Draft activation branch, and no
   offline-aware "Active only" sale path.
5. **No safe multi-device sync.** Generic `COLS` sync and CloudPrefs are last-write-wins. They
   cannot preserve a local offline sale next to a different server state, flag conflicts, and
   demand explicit resolution. `DB.d`/localStorage is also the wrong home for growing inventory.
6. **No offline queue with conflict review.** Existing sync has no append-only event history, no
   `Sync pending` state, and no conflict UI/record for "this piece changed elsewhere".
7. **No Label Inventory UI, reports, export, or dedicated backup.** The existing backup packs the
   whole database into one document capped at about 900 KB, which does not scale with history.
8. **No serial-scale input.** Only printer USB/Bluetooth is bridged. There is no Web Serial path,
   no Android USB-host serial bridge, no weight/stability parser, and no scale flow in the form.
9. **Piece billing data is undefined.** There is no decision yet on whether a piece carries its
   own selling price/GST or links to a product for them, and making charges are not defined as a
   billed amount.

## 4. Product behaviour

### 4.1 Quick Labels form mode (no drawing)

Entry point: a **Quick Labels** tab/action on the existing Labels page, leaving the current label
editor and saved drawn labels in place. The separate **Label Inventory** page sits alongside it
(not inside Products/Stock).

One form and a batch table replace the canvas:

- **Shared/branding:** shop name (defaults from `DB.d.set.name`, editable per batch), shop logo.
  Logo import accepts an image and produces a black-and-white 1-bit mark with a preview; it is
  stored once as reusable branding (on the saved template/form, with a small size cap), not copied
  into every piece. Logo aspect ratio is preserved and it is never stretched or cropped.
- **Per batch / per row fields:** item name; material (`Gold`, `Silver`, `Diamond`, `Beads`,
  `Stone`, `Other`); purity (free text with material-aware suggestions, e.g. `22K 916`); HUID
  (optional, warning if not 6 alphanumerics); making charges; optional selling price and GST rate
  for billing; optional template/SKU reference. Required fields are chosen by the user, not
  assumed by the app.
- **Making charges:** stored as a rule and calculated from clear inputs. Money is handled in
  integer paise to avoid float drift:
  - `per_gram`: `ratePaisePerGram × netMg / 1000`, rounded to the nearest paise. It applies to
    **net weight after stone is deducted**, never gross weight.
  - `percent`: a percentage of a **user-supplied base amount** (`baseAmountPaise`), rounded to the
    nearest paise. The base is an explicit, separate input (for example metal value or taxable
    base); the app never guesses a metal rate or silently uses net weight as the base. A missing
    base is a validation error.
  - `fixed`: a fixed `amountPaise` independent of weight.
  - The label can print the rule as entered (`₹450/g`, `12%`, `₹1,200`); the calculated amount is
    available when all inputs exist. Making charges are label/billing metadata and are **not
    silently added** to a bill; the bill uses the optional selling price or a price entered at
    billing unless the shop explicitly includes it in that price.
- **Batch weights:** each row is one physical piece. Enter gross weight and stone weight; net is
  recalculated immediately as `gross - stone`, must not be negative, and is stored as integer
  milligrams (see §5.1). A row can be duplicated for similar pieces; blank optional values are
  allowed. A later scale input fills gross/stone for a row, never the inverse.
- **Unique code per piece:** every row gets its own code when the Draft is created. Copies per
  piece (also selectable per row, default from the template) are duplicate stickers **of the same
  piece** and therefore repeat the **same code**. "Two pieces with the same design" means two rows
  and two codes.
- **Machine-readable field:** barcode or QR, chosen by the user/template (a design may offer only
  one). The payload is the piece code, nothing else. Barcode is Code 128 (set C for numeric pairs);
  QR uses ECC M. No customer data, price, or URL in the code.
- **Colours and style:** all new form designs are thermal-safe black content on the label's white
  ground (or inverted only as supported by the printer/stock). No background photos or gradients.

Flow:

1. Pick a form template or start from current shop defaults. Set size/stock from the template.
2. Mark fields used/required for this batch. Fill branding and shared defaults.
3. Add rows (gross, stone); net appears. Fill optional values. The row preview uses a chosen
   design. Only designs that fit the current size, required fields, and code type are shown.
4. Choose copies per row/piece (1–99). Review the per-code previews.
5. **Create Drafts & Print** (or **Create Drafts** without printing). Each row becomes a `Draft`
   piece; all copies of a piece share its code. Printing is a separate state from lifecycle.
6. Activate a Draft by scanning its label or confirming it from the inventory list (see §4.5).
   Activation works online or offline; offline actions are marked `Sync pending`. A failed print
   leaves a Draft; retry/reprint the same code, or Void the Draft.

### 4.2 Template gallery and form editing

- Gallery has two clearly separated groups: **Form templates** (new) and **Drawn templates**
  (existing `DB.d.labels` and built-ins from `js/templates.js`). Each shows a live preview,
  name, size, category, and source (built-in/saved/legacy).
- Built-in form templates are versioned in code. A saved form template is a small configuration,
  not a pixel layout: name, category, size/orientation and stock shape (rect/rat-tail), optional
  default design, field rules (used/required/order), default copies, shop defaults and small B/W
  logo. Saving clones a built-in. Editing built-ins is not allowed; Duplicate creates a saved copy.
- **Edit opens a form with a live preview**, not the canvas: change name/category, size, default
  design, field visibility/required flags/order, copies, branding. Preview recompiles from sample
  data on every change and states why a layout is unavailable.
- Gallery previews use sample values. On selection, the form supplies real values; size-dependent
  fit is re-evaluated using the real required values, so a layout that fit the sample may vanish.
- Old drawn templates are not converted in place and are never overwritten. They remain usable by
  the existing editor. A "Convert to form" action is additive and best-effort (see §4.3).

### 4.3 How old drawn templates map to form fields

Scan the drawn template's `els` and map known tokens/ask labels by role, not by position alone.
Unmapped or unsupported content makes the template legacy-only or prompts the user to map/omit it.

| Drawn element / token | Canonical field | Notes |
| --- | --- | --- |
| Text `{shop}`, `{{#shop}}`, shop-name literals; shop logo/image | `shopName`, `logo` | Shop literal stays constant unless mapped to `shopName`. Logo image becomes the B/W logo asset. |
| Text `{name}`, `{item}`, ask `Item` | `item` | Other ask labels such as "Product" can map here. |
| Text `{purity}`, ask `Purity` | `purity` | Free text; material suggestions are a form concern. |
| Text `{gross}` / ask `Weight`, `{net}` | `grossMg`, `netMg` | Parse numeric g; if net is absent it is computed. |
| Text `{stone}`, ask `Stone weight` | `stoneMg` | Optional. |
| Text `{huid}` / ask `HUID` | `huid` | Optional validation. |
| Text `{price}`, `{mrp}` | `price` | Optional selling price/GST data, not required to exist. |
| Text `{making}` / ask `Making` | `making` | Rule/value printable; never auto-billed. |
| Text `{material}`, ask `Material` | `material` | Warn if an old literal cannot be inferred. |
| Barcode/QR whose text is `{code}`, `{{code}}`, ask `Code`, or serial `{{#serial}}` | `code` | Old serial numbering is **not** imported as identity; each new piece gets a new unique code. |
| Text `{date}`, `{time}`, `{gstin}`, `{address}`, arbitrary fixed values | Not core fields | Keep as constant/decoration only if appropriate; otherwise unsupported/unmapped. |
| Shapes, rules, borders, icons, simple lines, alignment | Style hints | Map to the nearest form design family. Pixel fidelity is not promised. |
| Tables, data datasets, conditional rules, custom image slots, advanced variable sources | None | Legacy-only. Do not attempt lossy conversion. |

Conversion output: a new saved form template (size and print-area shape preserved where
recognised, nearest design family, mapped fields marked used, `ask` fields initially required
unless the user unchecks them). The original drawn template is untouched. The converter must show
a diff/preview and an explicit "Form conversion may change the layout" notice. A design family is
chosen only if it fits the mapped required fields; otherwise the user picks another compatible
design or leaves the template legacy.

### 4.4 Designs, required fields, and hard readability limits

A **design** is a layout variant over the same canonical data. Designs never introduce extra
fields and never require data the user did not mark as required. A user can fill only what they
need (for example, shop + item + purity + code), and only designs that can show the required
fields plus the chosen machine code are selectable.

Rules:

- **Required is explicit.** In Quick Labels the user marks each field optional or required for the
  batch/template. Code is always present as the piece identity. Missing required values block
  Draft creation. Optional fields that are blank are simply absent, not blank boxes.
- **Fit before render.** For each candidate design, size, print area, printer DPI, and actual
  required values, the engine solves the layout with minimum text/barcode/QR/logo sizes. If any
  required item does not fit, the design is **not rendered and not listed**. No clipping, no
  ellipsis on required values, and no shrink-to-fit below the floors. Wrapping is allowed only if
  the full wrapped text still passes the size checks.
- **Optional content never causes overflow.** A design may omit an optional field or fall back to
  a shorter allowed field order, but it is hidden if the required set still cannot meet minima.
- **Rat-tail geometry is mandatory.** Compute independently inside each printable flap from
  `getPrintArea`; keep the fold/tape zone and existing safe margins free. Do not let a design
  bleed outside the printable area or rely on printer clipping.
- **No false variety.** Distinct designs must differ in at least one structural decision (field
  order, hierarchy, regions/split, alignment, rules/motif presence, scan placement), not only
  colour or font swap. If two variants compile to the same element geometry for a size, count one.
- **Target: 25+ distinct designs where size allows.** The release target is at least 25 selectable
  designs for typical larger stocks (for example 50×25 mm flat and 90×15 mm rat-tail) with a
  common required-field set. Narrow tags (for example 12 mm rat-tail) may offer fewer. If 25 do
  not fit, show fewer rather than unreadable filler. A "Why only N designs?" note can list the
  dominant blocker (size, required field, code type).
- Designs are filtered by chosen symbology: barcode-only layouts disappear when QR is selected
  and vice versa. Code length and check digit are part of the fit calculation.

Minimum sizes (enforced in millimetres and printer dots, not just nominal font size):

| Item | Hard floor | Preferred / notes |
| --- | --- | --- |
| Any text (secondary) | 1.8 mm font size and ≥ 1.5 mm rendered digit/cap height | Validate actual glyph bounds after rasterizing, not only the `fs` value. |
| Any user-required field, shop name, price, HUID, weight | 2.2 mm font size and ≥ 1.8 mm rendered digit/cap height | Body 2.4 mm+, hero price/name 3 mm+. Human-readable code line ≥ 1.8 mm. |
| Code 128 barcode | X-dimension ≥ 0.25 mm and at least 2 printer dots; quiet zone ≥ 10X each side; bar height ≥ 6 mm | X ≥ 0.33 mm or 3 dots (whichever is larger) preferred; height 8–10 mm. Physical width is computed from the symbol, not stretched. At 203 dpi, 3 dots is ~0.375 mm. |
| QR code | Module ≥ 0.33 mm and at least 3 printer dots at ≤ 203 dpi; quiet zone ≥ 4 modules each side; ECC M | For a 12-digit numeric payload (QR version 1, 21 modules), required side is `(21 + 8) × module`: ~9.6 mm theoretical, ~10.9 mm at 203 dpi. Larger payloads increase the version and required side. |
| Logo | Preserve aspect ratio; no crop; minimum 4 × 4 mm when required | Must be 1-bit black/white with no upscaling beyond source quality. Optional logos may disappear in tighter layouts. |
| Safe edge | ≥ 0.8 mm from any label/print-area edge, plus required barcode/QR quiet zones | Never use the fold, gap, or cut line as printable space. |

Code 128C for a 12-digit numeric code needs 101 symbol modules + 20 quiet-zone modules = 121
modules, so it needs about 30.3 mm at the hard minimum and about 39.9 mm at the preferred
X-dimension. This is why layouts must compute real encoded width and why QR is often the better
choice on narrow tags.

The form engine compiles a solved design into the existing element schema and rasterizes through
the existing renderer, but it must **not** rely on the old shrink-to-fit behaviour. The compiler
sets explicit sizes above the floors and a final preflight verifies bounds/minima; any failure
hides the design. Previews use the same compiler and rasterizer as printing.

### 4.5 Label Inventory lifecycle (separate from product stock)

Each piece is a unique inventory item. Statuses and allowed transitions:

| Status | Counted in active label inventory? | Billable? | Allowed next states |
| --- | --- | --- | --- |
| `Draft` | No | No | `Active` (scan or confirmed from list), `Void` |
| `Active` | Yes | Yes (once) | `Sold`, `Void` |
| `Sold` | No | No | `Returned` |
| `Returned` | No | No | `Active` (restored after inspection), `Void` |
| `Void` | No | No | Terminal |

- **Printing creates Draft, never Active.** Creating drafts without printing is allowed. A failed
  or queued print stays Draft and records print status separately (`not_printed`, `failed`,
  `printed N copies`, `reprinted`). Printing or reprinting never changes lifecycle status.
- **Activation:** scanning a Draft opens an activation sheet (not billing). Confirming from the
  list asks the user to confirm the label is applied. Activation works offline: the local piece
  becomes `Active` immediately and is flagged `Sync pending`; online it can be accepted
  immediately. If sync later finds the piece changed elsewhere, it becomes a flagged conflict and
  is blocked from further billing/transitions until the user resolves it.
- **Sync pending and conflicts:** a local action that has not been accepted by the server sets
  `syncPending: true` (shown as **Sync pending**). Until the server confirms it, the local
  effective status is what the shop can operate on, with the badge visible. If sync finds any
  server state different from the base the local action was made against, the local action is
  **not** overwritten and the server is **not** overwritten. Both sides are retained, the piece is
  marked with a conflict flag, further transitions and billing of that piece are blocked, and the
  user must explicitly resolve it. Idempotent replay of the same action is not a conflict. An
  unresolved conflict is never counted as available Active inventory.
- **Reprint keeps the same code.** Reprinting never creates a new piece, never resets status, and
  logs a non-transition print event. Reprint is available for Draft/Active/Returned; for Sold it
  is only a record copy and can never reactivate the piece; for Void it is historical/audit only.
- **Void keeps history.** Void requires a reason and is terminal. Draft/Active/Returned can be
  voided. Sold cannot be voided directly: it must be returned first, then voided if scrapped.
  No piece document or event is deleted by the app.
- **Sold and Returned are not billable.** A sold piece can only move via Returned. A returned piece
  must be explicitly restored to Active after inspection (or Voided) before it can be counted or
  billed again. A return is linked to its bill/return reference. Do not silently return it to
  stock.
- **Counts and analysis** use only local effective `Active` for "available label inventory"
  quantity and weight, including `Active` pieces marked `Sync pending` (otherwise offline work
  would be invisible), but excluding any piece with an unresolved sync conflict. Other statuses are
  shown separately (Draft, including pending Draft, Sold, Returned, Void) and never inflate active
  counts. Show pending and conflict buckets explicitly: pending is actionable, conflict needs user
  resolution. Analysis: by material, purity, batch, age in each status, making-charge rule,
  sold/returned/void reasons, weight totals (gross/stone/net from integer mg), and print-failure
  backlog.
- **List UX:** tabs/status chips, code/HUID/item search, material/purity/batch/date filters,
  sorting, lazy pages, detail sheet with immutable field snapshot, template/design, print count,
  and full status/event timeline. Batch selection supports activate-confirmed, void, reprint, and
  export. No bulk delete.
- **Codes:** no duplicate codes at any time. Code is the matching key for scan and billing.
  Creating a piece transactionally claims its code and fails if it already exists. Existing product
  barcodes and piece codes share one scanning namespace: creating a piece is blocked if the same
  code is already a product barcode, and creating/editing a product is blocked if the code belongs
  to a piece (legacy collisions are shown for manual resolution). Unknown codes still use the
  normal product lookup/new-product flow, with a clear "not a label-inventory code" state for the
  reserved code shape.

### 4.6 Scan to bill, sale, and returns

The shared scan resolver runs before product lookup. For any scanned code:

1. Normalise/validate; preserve leading zeros. A 12-digit reserved-format code with a bad check
   digit is rejected as a mistyped/damaged label, not treated as a new product.
2. If it is a piece in the current shop (cache first, refreshed online): handle by status.
   - `Draft`: show activation sheet (same flow as list confirmation).
   - `Active`: may be added to the bill as a unique piece line.
   - `Sold`, `Returned`, `Void`: show status/history and allowed actions; never add to bill.
3. Otherwise fall through to product barcode lookup and the existing new-product path.
   A piece from another branch shows "belongs to branch X", not a billable line.

Billing integration:

- A piece line is one unit, quantity locked to 1, carries a `pieceCode`, and cannot merge with a
  product line or with another piece line. The same piece cannot appear twice in a cart, in
  another open Fast Billing tab, or in another local cart. Another device can act independently
  while offline; that is detected at sync as a conflict and shown for explicit resolution.
- Price/GST: use the piece's optional selling price/GST if present, otherwise prompt or use a
  linked product/reference. Never silently bill ₹0 for a priced piece. Standard bill discount,
  tax, rounding, payment, customer/due and printing logic is reused. Making charges are not added
  automatically unless included in the entered selling price.
- Tagged piece lines bypass product-stock checks and **never decrement `D.prods.stock`**. They are
  not normal stock; products are not created for them.
- **Checkout always succeeds locally for a locally valid cart.** If the cart contains piece lines
  whose effective local status is `Active` and has no unresolved conflict, the bill is saved as
  usual offline or online, and each piece becomes `Sold` with `Sync pending` if the server has not
  accepted it yet (online acceptance can clear the flag immediately). The bill remains the shop's
  real local bill and is never held back waiting for connectivity.
- **Online sync of a sale** is one atomic group for the bill: re-read every piece, require the
  expected base version/status and `Active`, set all to `Sold` with the same bill ID/number, append
  events, and clear pending. If any piece no longer matches, the whole group is rejected and the
  piece/bill group is flagged as a conflict; nothing is partially overwritten. A bill with many
  pieces is committed in line with Firestore's atomic write limit (for example ≤100 tagged pieces
  per commit; larger bills must be structured accordingly).
- **Offline sale and duplicate sale:** an offline sale is saved locally immediately: bill stored,
  piece `Sold` + `Sync pending`, outbox entry queued. If two devices independently sell the same
  piece offline, both local bills are preserved. On sync, the first matching transition may be
  accepted; the second finds the server already `Sold` to a different bill. It must keep both
  records, flag the piece and local bill as a sync conflict, block automatic retry, and present it
  to the user for resolution. Never overwrite the server's sale, never silently drop or rewrite
  the local bill, and never auto-pick a winner.
- **Crash safety:** the local bill, piece change, event and outbox entry are written together as a
  local pending transaction before/with checkout. On reconnect or launch, replay uses the same
  request ID and bill ID; if the server already accepted that same sale, clear pending. Any other
  server state is a conflict, not a duplicate sale.
- Fast Billing: an initial guard routes a scanned piece code to Scan Billing (or shows clear
  guidance) rather than letting it fall through to add-item/new-product logic. Piece lines are
  enabled in Scan Billing first; unifying parallel carts can be a later step if needed.
- Returns: when an existing bill line has `pieceCode`, a return moves `Sold → Returned` and links
  the return/bill reference. It may be done offline and is then `Sync pending`; online the sync
  transaction uses the same base/version check, and any mismatch is a conflict for user review.
  It must not increment product stock. Restoring `Returned → Active` is a separate explicit action
  in Label Inventory, with the same pending/conflict rules. Bill deletion/cancellation, if
  supported, must follow the same return/correction path; it must never orphan a Sold piece or
  erase conflicting history.
- Bill/report consumers must treat `pieceCode` lines as valid sales without expecting a matching
  product ID. Existing stock reports must exclude them; Label Inventory reports include them.

### 4.7 Offline use, sync, cloud backup, export

- Local storage for inventory moves to **IndexedDB**, not the monolithic `mx_pos_v2` localStorage
  entry. It holds the current branch's cached pieces, events/outbox, form templates and draft
  batch rows. This avoids the ~5 MB localStorage ceiling and keeps large history out of the
  existing backup blob. Existing preferences/settings stay where they are.
- **Offline allowed:** all normal shop work, including create/print/reprint Drafts, activation,
  sale, return, restore, void, search/filter/analyse cached inventory, form editing and export.
  Offline lifecycle actions apply to the local effective state immediately and are marked
  **Sync pending**; pending Active pieces are usable/billable and counted (with the badge), unless
  an unresolved conflict is flagged. Editing/previewing forms and batch drafts stays local. The
  local bill is saved at offline checkout just like a normal bill.
- **Resolving conflicts:** conflicts are stored on the device and shown on the piece, the local
  bill, and in a dedicated review list; automatic retries are paused for them. The user resolves
  explicitly (for example, keep the server result and correct/cancel the duplicate local bill, or
  apply a deliberate corrective transition after the server state is reconciled). The chosen
  resolution is recorded as an event. No sync path may silently overwrite local work or the server
  state to make a conflict disappear.
- A code not present in the cache while offline cannot be verified (it may be unknown, from
  another device, or a product). Show "cannot verify label offline"; do not guess or create an
  Active piece. Unknown/invalid scan results are not negative evidence online either.
- Dedicated piece sync, not generic last-write-wins `COLS`: pull the branch's pieces incrementally
  (updated timestamp/version), push a durable outbox, accept actions only when the expected base
  version/status matches, and flag mismatches instead of merging or overwriting them. Reuse Cloud
  auth/branch/online gates/status UI, not LWW record sync. Do not add pieces to `COLS` or `DB.d`.
  A remote update arriving while a local action is pending also becomes a conflict, not a silent
  replacement of the local pending piece.
- Photos/logos/templates stay small; templates live in their own saved collection/cache. Large
  inventory history is not stuffed into CloudPrefs or the single 900 KB cloud-backup snapshot.
- **Cloud backup:** served by per-piece sync to Firestore plus a separate inventory export/
  snapshot path. Existing `Backup` remains for normal shop data. Restoring an old backup must
  never overwrite or delete newer label pieces/events; union by code/event ID and report conflicts.
  A manual full download (CSV/XLSX + JSON) remains available for accounting and disaster recovery.
- **Export:** filtered inventory to CSV and XLSX using the existing `Save.blob`/`csvSafe`/XLSX
  loader pattern. Include code, status, material, purity, HUID, weights (g), making rule, price/
  GST if present, batch, template/design, copies, created/activated/sold/returned/voided dates,
  bill/return references, and reasons. Excel formula-injection neutralisation and UTF-8 BOM stay.
  A separate event/history export is optional but recommended for audit.

### 4.8 Later RS232 scale input (USB adapter)

Plan it now at the data boundary so it does not leak into label/billing logic later.

- Scale input is only a **weight source**. It fills gross or stone for a form row, then the form
  recalculates net from integer mg. Never auto-finalise a sale or activation. Always keep manual
  entry as a fallback and show live vs stable reading plus timestamp/unit.
- Offer a capture mode for batch rows: stable reading + explicit confirm/Enter advances to the next
  row; ignore noise/unstable values; optional tare/zero command only if the scale profile supports
  it. Parse grams/kg/carats to mg with decimal-string rounding, never binary float accumulation.
- **Web:** use Web Serial API only where available (desktop Chromium/Edge over HTTPS/local user
  gesture). It is not a reliable path in Android Chrome or WebView. Feature-detect, show why it
  is unavailable, and keep manual entry. Read a serial stream, parse lines by configurable
  profile (baud/parity/stop bits, unit, stability, regex/preset), close port on disconnect.
- **Android APK:** the WebView cannot use Web Serial. Add a native USB-host serial bridge in the
  companion Android app (source is not in this repository), following the existing
  `window.BilloraNative` + `window.onNative` event pattern in `native.js`. The bridge enumerates
  USB devices, asks for user permission, claims the interface/endpoints, configures the adapter
  (USB-serial chip/CDC), streams lines/chunks, and reports open/closed/error/detach events. JS
  handles profile parsing and UI. Plan for chip/baud variety, USB permission UX, hot-unplug/
  reconnect, and OTG power limits (some adapters need a powered hub).
- Start with a small profile-driven parser and a generic continuous-output scale; do not claim
  universal compatibility without testing actual scales. Candidate future presets: common
  jewellery/retail scales (CAS, Mettler Toledo, A&D, generic 9600 8N1). Configuration stays
  device-local (per station), not synced as piece data.

## 5. Architecture and data model

### 5.1 Key decisions

- **Weights:** store integer milligrams (`grossMg`, `stoneMg`, `netMg`); display grams rounded to
  3 decimals. Net is always derived/validated, never accepted as an independent source of truth.
- **Identity:** every piece has a permanent 12-digit numeric `code` with a Luhn check digit. The
  code is generated offline with `crypto.getRandomValues` (11 digits + check; leading zeros kept
  as text), is stored as a string, and is also the Firestore piece document ID. This gives compact
  Code 128C/QR payloads, cheap uniqueness claims, and direct scan lookup. Collision probability is
  negligible; an actual collision is rejected by create and resolved while still a printed Draft
  (regenerate/reprint that Draft only). Codes never change after activation. Max 99 copies share
  one code.
- **Template vs design:** a saved form template is configuration/defaults; a design is a concrete
  fit-checked layout over canonical data. Built-in designs are code-rendered deterministically;
  no user-drawn pixel template is needed for the form engine.
- **Rendering:** compile a solved design to the existing label element array and rasterize with
  the existing `LD`/`LabelPrint` pipeline. Do not fork the print encoder. Enforce floors in the
  compiler/preflight; ignore the legacy shrink-to-fit path for form designs.
- **Inventory storage:** dedicated IndexedDB cache + dedicated Firestore collections and
  transactions. Do not put pieces in `DB.d`, `COLS`, or the CloudPrefs `labelTemplates` array.
- **Inventory state and authority:** local devices keep an optimistic, offline-usable piece state
  with a `syncPending` flag. The Firestore piece document is the accepted (server-confirmed)
  state; the append-only event log is the audit trail. A pending local action is applied to the
  effective local status and saved with its base server version. On sync, a matching base is
  accepted transactionally; any mismatch is a flagged conflict requiring user resolution, never a
  silent merge. A bill is saved locally when the shop completes it, online or offline; sync later
  accepts or flags its piece transitions.
- **Money and weights:** integer milligrams for weights; integer paise for making-charge money
  calculations. Percent making charges require an explicit user-supplied base amount in paise;
  per-gram uses net weight only. No metal rate is inferred.

### 5.2 Core records

**Form template** (`users/{uid}/labelForms/{id}`; built-ins ship in code, saved copies stored):

```
LabelFormTemplate {
  id, name, builtIn:false, category, version:1, updatedAt,
  size: { wMm, hMm, shape:'rect'|'rattail', printAreas? },
  defaultDesignId, designFamily?,
  fields: { item:{used,required,order}, material:{...}, purity:{...}, huid:{...},
            gross:{...}, stone:{...}, net:{...}, making:{...}, price:{...}, gst:{...} },
  defaults: { copies, shopNameSource:'settings'|'fixed', fixedShopName? },
  logo?: { dataUrl or 1-bit bitmap, w, h, hash },  // small, capped; reused, not per-piece
  createdAt
}
```

Built-ins are immutable/versioned with the app. A saved template is cloned before editing; a form
edit saves a new template version if its configuration affects printing. Legacy
`DB.d.labels`/`js/templates.js` entries are not converted automatically.

**Piece** (`users/{uid}/labelPieces/{code}`):

```
LabelPiece {
  code: "001234567897",        // also doc id; string, 12 digits, valid Luhn check
  branchId, batchId,           // batchId groups one Quick Labels save; optional batch object
  status: 'Draft'|'Active'|'Sold'|'Returned'|'Void', // local effective status
  version: 1,                  // accepted server revision (base for pending actions)
  syncPending: false,          // true while a local action awaits sync acceptance
  conflict?: { ... },          // local flag: server snapshot + pending action + reason; user must resolve
  fields: {                    // immutable snapshot after Draft creation
    item, material, purity, huid?,
    grossMg, stoneMg, netMg,
    making:
      | { mode:'per_gram', ratePaisePerGram, note? }
      | { mode:'percent', percent, baseAmountPaise, note? } // base is an explicit input
      | { mode:'fixed', amountPaise, note? },
    pricePaise?, gst?, skuRef?,
    shopName, logoHash?
  },
  template: { id, version, designId, wMm, hMm, printAreaVersion?, codeKind:'barcode'|'qr' },
  copies,
  print: { status:'not_printed'|'printed'|'failed', lastAt?, count? }, // informational, not lifecycle
  createdAt, createdBy, updatedAt,
  activatedAt, activatedBy, activationMethod,   // 'scan'|'list'
  sold?: { billId, billNo, at, by },
  returned?: { returnId?, billId, at, by, reason? },
  voided?: { at, by, reason }
}
```

- The server-accepted piece record holds the last accepted status/version. While an action is
  pending, the local IndexedDB copy overlays the optimistic `status` (the local effective status)
  and `syncPending: true`, plus `pending: { requestId, op, baseVersion, baseStatus, billId/ref }`.
  The synced document itself should not persist unresolved pending/conflict state as if it were
  server truth. The conflict snapshot is shown from the local record and appears in the review
  list; resolving it produces a deliberate server transition/event or local bill correction.
- `fields` are immutable once a Draft exists. A mistake is corrected by voiding the Draft and
  creating a new piece (or, after activation, using the allowed status path), preserving history.
- Piece documents are never deleted. Seed/default values live in the form, not duplicated in
  analysis.
- Logo content is referenced by hash from the template/branding store; pieces do not embed it.
- `syncPending` is not a lifecycle status; the five statuses and transitions are unchanged. A
  pending Active piece may be billed and counted under §4.5 until a conflict is known. A piece
  with an unresolved conflict is frozen (no billing/transition/counting as active) until resolved.

**Event** (`users/{uid}/labelPieces/{code}/events/{seq}`; append-only, `seq` = new version or
idempotent request key):

```
LabelEvent {
  code, branchId, seq, type:
    'created'|'printed'|'reprinted'|'print_failed'|'activated'|'sold'|
    'returned'|'restored'|'voided'|'conflict_flagged'|'conflict_resolved',
  from?, to?, at, by, deviceId, requestId,
  syncPending: false,         // local pending events stay in IndexedDB until synced
  ref?: { billId?, billNo?, returnId? }, reason?, resolution?, meta?
}
```

Accepted `created` and status changes are written atomically with the server piece update. Local
offline actions append a local pending event immediately (so the user sees history and the local
bill is complete) and keep `syncPending: true`; after acceptance the server event is stored with
the same request ID and the local copy is marked synced. Print events can be recorded separately
after the print queue reports; they never change status. Conflict events and the explicit
resolution are retained; history UI reads events; current-state queries read pieces overlaid with
local pending/conflict state.

**Draft-only metadata** such as batch rows, compiled previews, label-print job IDs, pending local
bills, sync-pending overlays and conflict snapshots live in IndexedDB. A lightweight batch header
may be derived from `batchId` and creation time rather than introducing another synced collection.

### 5.3 Local storage (IndexedDB) and outbox

Database name `mexigo_labels_v1`, keyed by owner+shop and branch. Object stores:

- `pieces`: current branch cache, including local optimistic status overlay and `syncPending`
  flag; index by status, material, updatedAt, batchId, code, sync/conflict state.
- `events`: cached accepted events plus pending local events (`syncPending`), indexed by code/time.
- `outbox`: pending request groups with unique `requestId`, operation (`create_piece`, `activate`,
  `void`, `restore`, `sale`, `return`, local print events), payload with base version/status and
  bill/return IDs, attempt count, last error, and state (`pending`, `conflict`). A group keeps all
  piece-sale transitions for one bill together so sync cannot partially apply a bill. Each
  operation is idempotent; replays re-check server state.
- `conflicts`: flagged mismatch records containing the preserved local action/bill snapshot, the
  fetched server snapshot, piece code/bill ID, timestamps and resolution status. Records stay until
  the user explicitly resolves them; they are never auto-deleted by retry or refresh.
- `templates`: cached saved form templates + built-in version marker.
- `meta`: sync cursor, branch id, device id, schema version.
- `pendingBills`: local bill snapshots keyed by bill ID; offline bills become real local bills at
  checkout and stay linked to their piece-sync group until accepted or resolved.

`DB.d.set`/settings remain the source for shop name/logo. Inventory is not serialized into the
single `mx_pos_v2` localStorage key. Clearing site data/signing out must warn that unsynced
inventory outbox entries exist; an unsynced outbox is not silently discarded.

### 5.4 Sync and transaction protocol

- On branch open/login, load cached branch pieces immediately, then pull changed piece docs
  incrementally (server `updatedAt`/cursor, paginated); keep the current branch plus scan-needed
  cache. Use Firestore listeners only for the active branch if affordable, or refresh on focus/
  online and after writes. Never pull the whole account history to every device.
- **Create Draft:** write to local IDB first, render/print from the local record, and add a
  `create_piece` outbox entry marked `Sync pending`. When online, create the Firestore piece +
  `created` event transactionally; if the code already exists, flag a create conflict (the Draft
  is not active; reissue/reprint before activation). Offline Drafts and later offline actions on
  them stay as pending groups until the create is accepted or a conflict is flagged.
- **Local action (apply first, sync later):** every status change is written atomically to local
  IDB as an optimistic effective status + `syncPending: true` + pending event + outbox entry
  carrying `{requestId, op, baseVersion, baseStatus, billId/ref}`. The UI shows **Sync pending**
  immediately. The base is the last accepted server version/status; multiple local actions on one
  piece are either grouped/coalesced with their ordered base or kept as a chain whose base is the
  preceding local result, so sync can still detect an intervening remote change.
- **Server acceptance:** a Firestore transaction re-reads the piece (and any group members for a
  sale/return), requires the stored status/version to equal the base, validates the allowed
  transition, increments version, writes timestamps/ref and event. If the same request ID or
  same sale bill ID was already accepted, treat as idempotent success and clear pending. Otherwise
  if base/status/ref differs, the transaction does not write: preserve local work and server
  snapshot, mark the piece/group `conflict`, leave `syncPending` set, pause automatic retries, and
  flag it in the review list for explicit user resolution.
- **Sale group:** all tagged piece transitions for one bill are one outbox group and one
  server-side atomic transaction when possible (same `billId/billNo`, all expected Active bases).
  If any piece conflicts, none of that group's server pieces change; the local bill and every
  affected piece remain intact and the bill is flagged as conflicted. Firestore's atomic write
  limit is respected (for example ≤100 pieces per commit); larger carts must be split/limited
  before checkout so one bill does not become a partial group.
- **Pull while local work exists:** if a remote piece update arrives and the local copy has no
  pending action, update the cache. If a pending action exists and remote state still equals its
  base, leave the pending overlay alone. If remote differs from the base, do not replace the local
  action: create/refresh the conflict flag with the remote snapshot and queue for user review.
- **Conflict review and resolution:** the piece, its local bill (if any), and a dedicated
  conflicts list show local vs server state, bill numbers, and timestamps. Only an explicit user
  resolution may discard/retarget the local pending operation (recording a resolution event and
  repairing/cancelling the local bill as appropriate) or apply a deliberate corrective transition
  after the server state is reconciled. Sync never auto-resolves by overwriting either side and
  never clears the conflict badge just by refreshing or retrying. Resolved conflicts remain in
  history.
- Offline state therefore affects what the shop can do before sync: pending Active is locally
  billable/countable with a badge, whereas conflicted state is frozen until resolved. Online
  acceptance clears `syncPending`; conflict is the only case where local and server states are both
  stored side by side.
- Generic `Cloud.touch`/sync must ignore label pieces; a dedicated label sync worker is triggered
  on login, branch change, online reconnect, and after local operations. Reuse `SyncGate`-style
  busy/error banners, but not LWW conflict semantics. A separate sync cursor prevents pieces from
  blocking normal product/bill sync, and vice versa.
- Composite indexes are required for efficient branch pulls; likely:
  `labelPieces(branchId ASC, updatedAt DESC)`,
  `labelPieces(branchId ASC, status ASC, updatedAt DESC)`,
  and (if batches are queried server-side) `labelPieces(branchId ASC, batchId ASC, updatedAt DESC)`.
  Code scan uses direct document lookup, no query index.

### 5.5 Device/branch rules

- Piece codes are unique across the owner account, while each piece belongs to one branch.
  Scanning in another branch shows the owning branch and cannot bill/transition it there; moving a
  piece between branches is out of scope for the first build (future explicit transfer action).
- Device id is local-only for diagnostics/idempotency; actor identity is the authenticated user.
- No new backend is introduced. The limits of client-driven enforcement are noted in §7.

## 6. Firestore rules and indexes needed (not edited here)

These are additive changes to `firestore.rules`; do not deploy them as part of this planning
branch. Implement/test them with emulators before enabling the feature in production.

1. **`users/{uid}/labelPieces/{code}`**
   - Read: owner (`me(uid)`) and admin/support only if support access is desired; reads stay
     available after plan expiry so export still works, matching business-data policy.
   - Create: owner, `notFrozen(uid)`, `live(uid)`, valid branch in the owner's `branches`
     (`branchIdOk` + `ownsBranch`), doc id matches `^[0-9]{12}$` and `request.resource.data.code ==
     code`, initial status `Draft`, `version == 1`, allowed keys/types only, string/number caps.
   - Update: owner, `notFrozen`, `live`, `ownsBranch`; immutable `code`, `branchId`, `batchId`,
     `createdAt`, `createdBy`, `fields`, `template`, `copies`; `version` must equal old + 1;
     status must follow exactly the transition table in §4.5 and required destination fields must
     be present/typed (`activatedAt/Method` for Active from Draft; `sold.billId`/`billNo` for Sold;
     `returned` for Returned; `voided.reason` for Void; etc.). Reject all other status changes.
   - Delete: false (history retained; Void is a status, not deletion).
   - Because rules cannot prove a bill exists or stop arbitrary other fields, also constrain
     `diff().affectedKeys()` per transition and keep the transaction logic in the client. If a
     server-enforced invariant is later required, add a callable Cloud Function (not present now)
     that owns transitions and bill linkage.
2. **`users/{uid}/labelPieces/{code}/events/{seq}`**
   - Read: anyone who can read the parent piece (owner/admin).
   - Create: owner, notFrozen, live, valid branch, event `code`/`seq` match path, allowed type and
     fields, sequence equals the parent's new version (or a valid print-event id); no update/delete.
     Events are written in the same client transaction as the status change; rules can validate
     shape but not atomicity, so client code/tests must enforce that.
3. **`users/{uid}/labelForms/{id}`**
   - Read: owner/admin. Create/update/delete: owner, notFrozen, live, allowed keys/size caps
     (including small logo bytes cap and allowed MIME/1-bit marker). Forms are shared across
     branches, so no branch ownership check; use the account-level owner doc and live/notFrozen
     checks, analogous to preferences.
4. **Existing rules unchanged:** do not widen `/br/{branch}/rec/{rec}` or `/backups/{b}` for
   pieces; do not relax `notFrozen`/`live`/branch checks. If `labelForms` is instead stored in a
   generic collection, the generic rule shape check is insufficient for logo/form validation;
   prefer the dedicated path above.
5. **Composite indexes** listed in §5.4; plus any query added for events by branch/time if a
   global event feed is introduced. Deploy rules first (additive; old app unaffected), then indexes,
   then the feature-flagged client.
6. **Test cases for rules/transactions:** duplicate code create; Draft→Sold rejected;
   Active→Sold without bill ref rejected; Sold→Active rejected; Void/delete attempts rejected;
   cross-branch create/sale rejected; frozen/expired-plan writes rejected; a stale-version update
   is rejected; concurrent activation/sale from two devices leaves one accepted server transition
   and the other client must keep a flagged conflict (never overwrite); offline replay with the
   same request/bill ID is idempotent; server-accepted docs never contain unresolved local
   pending/conflict overlays as server truth.

## 7. Risks and decisions to confirm

| Risk / decision | Impact | Mitigation / recommendation |
| --- | --- | --- |
| Physical readability differs from mm estimates | A layout passes math but scans poorly | Validate with real 203/300 dpi printers and media. Use final raster/glyph bounds, optical margins, quiet zones, calibration and sample scans; prefer 3-dot barcode modules and QR where width is tight. |
| Label stock and printer drift | Content cross fold/gap or prints offset | Use existing `getPrintArea`, stock/gap/calibration profiles and `LabelPrint` calibration per size/printer. Fit against the actual printable areas and print at actual DPI. |
| 25+ designs become padded variants | Users get choices that are not meaningfully different or do not fit | Structural distinctness rule + dedupe compiled geometry; measure minimum selectable count on agreed stock sizes. Report fewer where unreadable. |
| Required fields make all layouts disappear | Dead end in the form | Immediately show the blocker and suggestions (unmark optional, shorten value, larger label, other symbology); never auto-shrink/clip or silently drop required data. |
| Multi-device double activation/sale | Duplicate business state, double selling, or a lost local bill | Local action is preserved; sync transaction checks base version/status; accepted server transition wins only if base matches. Any mismatch flags a conflict and blocks further billing until the user explicitly resolves it. Never auto-overwrite either side. |
| Firestore rules are not a full business-invariant engine | A tampered/buggy client could write inconsistent data | Rules restrict shape, immutability, base version and allowed edges; transactions own multi-step operations. For stronger server guarantees, future callable Cloud Functions should own transitions and bill linkage (new backend work; not assumed here). |
| Offline billing of tagged pieces and duplicate local bills | Two devices can both print a bill/sell the same piece while offline; conflict is only known at sync | Explicitly allowed and saved as `Sync pending`; local bill is real and is preserved. Sync flags the duplicate conflict on the piece, bill and review list for user resolution; no silent correction. Warn in UI that offline sales are provisional until synced. |
| Conflict UX leads to accidental resolution | User picks wrong side and loses local bill/history | Resolution dialog shows local vs server piece status, bill numbers and timestamps; requires explicit choice, records a resolution event, and preserves both snapshots. No auto-resolve on refresh/retry. |
| Existing product/stock/bill coupling | Piece lines could decrement product stock, revive stock on return, or be mistaken for unknown products | Explicit `pieceCode` flag and branches in `scanCode`, add/checkout, stock decrement, return, Fast Billing guard, reports and printing. Regression tests for normal products. |
| Code namespace collision with product barcodes | Ambiguous scans | Shared namespace check at piece/product creation; reserved-format validation; conflict UI for legacy collisions; never auto-create a product from a Luhn-valid unknown piece-shaped code without confirmation. |
| localStorage quota / large history | App fails to save, backup too big | IndexedDB for pieces/events/outbox; pagination and cache pruning for terminal records; dedicated export/sync; do not use `DB.d`, `COLS`, CloudPrefs or the single cloud backup for inventory. |
| Backup/restore overwrites newer inventory | Data loss | Keep label inventory out of the legacy full-replace restore; union by code/event and report conflicts; warn before clearing site data with pending outbox. |
| Print queue failure/crash between print and status | Label printed but Draft, or labels lost from UI | Drafts persist before queueing; print state is separate; failed jobs retry/reprint with same code; user activates explicitly. |
| RS232/scale diversity and Android availability | Feature appears broken on unsupported hardware | Feature-detect Web Serial; manual entry always; profile-driven parser; native bridge only in APK; test with real adapters/scales; document OTG power and unsupported adapters. |
| Android wrapper source is outside this repo | Bridge cannot be implemented here alone | Define JS bridge contract, implement host changes in the companion Android project, integrate/test together. |
| Firestore cost/latency for large inventory | Slow lists, high read counts | Incremental pulls, direct doc scans, local IDB filtering/analysis, pagination, cache pruning; monitor read/write volume in pilot. |
| Pricing/GST and making charges undefined | Wrong bill totals | Confirm whether pieces carry price/GST or link to a product, and whether making charges are only printed rules or a bill component. Recommended first build: print/store making rule; bill uses optional selling price / explicit billing entry, never auto-adds making. |
| User edits a template after pieces exist | Reprint looks different or broken | Pieces snapshot fields and template/design version; templates/logos are versioned, missing logo prompts. Reprint never changes code/status. |
| Service-worker cache/version rollout | Old JS mixed with new schema | During implementation bump `sw.js` cache version and precache new JS files; feature-flag rollout after rules/indexes. Not changed in this plan branch. |

Open product decisions before build step 5/9:

- Should a Quick Labels row capture selling price/GST, or link to a product/SKU? The plan allows
  optional fields and prompts at billing; decide the default UX.
- How many copies default, and are per-row overrides needed in the first release? Plan assumes
  default + per-row override, both capped at 99.
- Exact sizes/shops to target for the "25+ designs" acceptance threshold (suggest 50×25 mm flat
  and 90×15 mm rat-tail first; confirm real stock).
- Whether any label feature is plan-gated. All Firestore writes follow the existing live-plan rule;
  Label Inventory has no separate paid flag in this plan.
- Scale models/formats to certify first, and whether the first scale release is desktop web only
  followed by APK, or APK first.

## 8. Build steps in order (small and testable)

Each step should be independently releasable behind a local flag until the end-to-end flow is
safe. Steps 1–4 need no Firestore writes; steps 8–9 are the safety-critical integration.

1. **Domain module + tests (no UI).** Add canonical piece field definitions, material/purity
   suggestions, integer-mg weight arithmetic (gross/stone/net validation), making-charge rules
   (per gram on net weight, percent on an explicit base amount, fixed; integer paise),
   12-digit code generator + Luhn check, and the pure lifecycle transition table with the
   `syncPending` flag. Test: decimal parsing edge cases, negative net rejection, leading-zero code
   preservation, valid/invalid checksums, percent-without-base rejection, every
   allowed/forbidden transition, and pending-flag behaviour. Done when tests run with plain Node,
   no downloads.

2. **Fit engine + compiler for one design family.** Define design templates with slots and hard
   floors from §4.4; compile a solved design into existing label `els`; measure actual text and
   encoded barcode/QR widths at 203/300 dpi; use existing print-area geometry; add strict
   preflight rejecting overflow/minima instead of shrinking. Test: fixtures for tight/loose text,
   barcode/QR/logo, rat-tail flaps; assert no element escapes bounds and no required element is
   below floor; preview output matches print bitmap. Done when a single 50×25 design renders and
   a deliberately oversized field hides it.

3. **25+ design catalogue.** Add parametric layout families and structural style variants;
   build the fit/preview gallery list and dedupe identical compiled geometry. Test matrix across
   chosen sizes, both symbologies and several required-field sets: count selectable designs,
   verify hidden layouts return a reason internally, verify required-field marking changes
   eligibility, verify no clipping/shrink. Done when target sizes reach the agreed count (or the
   agreed exception is documented) and real printer/scan checks pass for representative labels.

4. **Form templates, gallery, live form edit, legacy mapping.** Add built-in form template
   definitions and saved `labelForms` (local IDB/local cache for now), gallery sections for Form
   vs Drawn, clone/edit form with live preview, and the drawn-template reader/mapper from §4.3.
   Test: built-ins immutable, save/edit/reload preview, template deletion does not break existing
   pieces, legacy drawn templates still open in the old editor and conversion only creates a new
   template with mapped fields, `#serial` warning shown. Done when both galleries work side by
   side without touching `labeldesign.js` drawing behaviour.

5. **Quick Labels batch UI + local Drafts.** Build form with required toggles, rows, gross/stone/
   net, batch duplicate, copies, per-row design selection filtered by fit, code assignment,
   shared branding/logo import, and local IndexedDB `pieces`/`events` creation. No print or cloud
   yet. Test: two rows/copies 2 produce two Drafts and two codes; net math; optional blanks;
   required-empty blocks; changing design does not mutate data; only fit designs listed; Draft
   count is zero in active counts. Done when a full batch can be saved and reopened offline.

6. **Print/reprint linkage.** Compile selected Drafts to existing `PrintQueue`/`LabelPrint`; store
   piece code/batch metadata; handle copies, failures, pause/retry, reprint of an existing Draft
   using the same code, and print status display. Test: copies print same code, two rows differ,
   failed print leaves Draft, reprint creates no new piece and changes no lifecycle status, print
   queue history can identify pieces. Done when no path marks a piece Active from printing.

7. **Label Inventory UI + local lifecycle.** Add the separate Label Inventory page: status
   tabs/filters/search/detail timeline, list confirmation, activation, void-with-reason, batch
   actions, active-only counts and analysis skeleton, local optimistic status and `Sync pending`
   badge, conflict review-list shell. Test: Draft→Active, Draft/Active→Void, Sold/Returned display
   without billing, history retained, no delete, counts include Active (pending Active included,
   conflict Active excluded), UI blocks invalid/frozen actions. Done when lifecycle is usable on
   local data offline.

8. **Cloud storage, rules, indexes, outbox and conflict review.** Implement dedicated
   piece/event/form syncing and IndexedDB outbox with optimistic local actions; add Firestore
   rules changes and composite indexes from §6; transactional create/activate/void/restore/return;
   incremental branch pull, idempotent replay, conflict detection/preservation and explicit
   resolution flow. Test with emulator/real project and two signed-in devices: duplicate code
   create fails; offline activation/sale is usable locally and marked `Sync pending`; reconnect
   accepts a matching base; concurrent activation or two offline sales leave both local records
   and flag a conflict with server snapshot, no silent overwrite; conflict blocks further
   action/counting until resolved; resolution records an event; branch/frozen/expired-plan writes
   fail; reads/export still work after expiry; events ordered/immutable. Done when two-device
   state matches server for non-conflicts and conflicts are non-destructive and user-resolvable.

9. **Billing, sales transaction, returns.** Add scan resolver/UI for Draft activation, Active
   add, invalid statuses; shared code-namespace checks in piece and product create/edit paths;
   piece-locked lines in Scan Billing; price/GST prompt;
   local bill + piece-sale + outbox group saved atomically at checkout; online sync transaction
   and offline `Sync pending` path; crash recovery; bypass product-stock decrement; Fast Billing
   route guard; returns Sold→Returned and restore-returned flow. Test: scan Draft opens activation
   not bill; only Active adds; duplicate scan/cart blocked; offline tagged checkout saves the bill
   and marks pieces `Sync pending`; concurrent sale from two devices preserves both bills and flags
   a conflict for explicit resolution, never auto-overwrites; normal product bills and stock are
   unchanged; bill crash/retry is idempotent; return does not restock product; Sold cannot be
   voided directly. Done when scan-to-bill, offline sale and all lifecycle paths pass side by side
   with ordinary billing.

10. **Reporting, export, backup, quotas.** Add status/material/purity/weight/making/age/sold/
    returned/void summaries; CSV/XLSX export with formula safety; remove stale cache pages while
    retaining outbox and pending bills; dedicated inventory sync/snapshot and conflict-safe
    restore behaviour; clear-site-data warning. Test: counts match a known fixture; exports open
    correctly and neutralise formula cells; terminal cache pruning keeps scan/history rules and
    pending data; legacy cloud backup/restore cannot delete newer pieces; large-cache performance.

11. **Scale abstraction + web input.** Add a `ScaleInput` adapter interface (connect, status,
    readings, stable flag, unit, disconnect, error), mock-output test page, weight-capture UI in
    Quick Labels, and batch stable-confirm flow. Then implement desktop Web Serial behind feature
    detection and configurable line parser/profile; fall back cleanly to manual entry. Test: mock
    streams with noise/unstable/unit changes, correct mg conversion/net, stable-only capture,
    disconnect/reconnect; real Chrome + adapter + scale smoke test. Done when web scale is optional
    and cannot affect activation/printing/billing automatically.

12. **Android APK USB-serial bridge.** Define and document `ScaleBridge` methods/events alongside
    `BilloraNative`; implement USB-host/permission/interface/endpoint handling in the companion
    Android project; reuse the JS adapter/parser and UI from step 11; handle unplug and app
    resume. Test on actual OTG Android device(s), adapters and scales: permission denial/grant,
    detach/reconnect, baud/profile change, long batch stability, manual fallback. Done when the
    web/APK feature detection picks the right path and the APK can capture weights without cloud.

13. **Release hardening and pilot.** Bump the service-worker cache/precache for new JS, decide
    feature flag/rollout order (rules + indexes first, then client), migration/collision scan for
    existing 12-digit product barcodes, multi-device and offline QA, printer/stock/scale sample
    tests, backup/restore rehearsal, performance/quota check, and a short user guide (Draft is not
    stock; scan Draft to activate; scan Active to bill; reprint same code; Void keeps history).
    Done when the acceptance scenarios below pass and a rollback simply disables the feature
    without hiding existing drawn labels or changing normal billing/stock.

### Acceptance scenarios (definition of done)

- Batch of 2 pieces × 2 copies prints 4 stickers: exactly 2 Draft pieces, 2 unique valid codes; no
  active count change.
- Printing failing, then reprinting, keeps the same code and still leaves Draft; activation only
  via scan or explicit list confirmation.
- Scan Draft activates (never bills); scan Active adds a locked qty-1 line; Sold/Returned/Void
  cannot be added.
- Same piece added from two devices: each device may save its own local bill; at sync only a
  transition matching the expected base is accepted, the other is preserved alongside the server
  snapshot and flagged as a conflict for explicit user resolution (never silently overwritten).
  A conflicted piece is blocked from billing/transitions and excluded from Active counts.
- A piece can be reprinted without duplicating inventory; Void keeps full history; Sold cannot be
  voided; returned pieces count/bill only after explicit restore to Active.
- Only Active pieces are counted, including Active pieces marked `Sync pending` (with the badge)
  but excluding any piece with an unresolved conflict; early Draft or sales do not touch product
  stock; ordinary product billing/returns work unchanged.
- No design renders below text/barcode/QR/logo minima, clips, or uses a fold/quiet zone; required
  fields that do not fit hide the design; 25+ distinct layouts are available where the agreed size
  allows.
- Legacy drawn templates still open/edit as before; conversion never mutates them and maps known
  fields as documented.
- Offline mode can prepare/print/view inventory, activate Drafts and save tagged sales locally
  marked `Sync pending`; it never guesses unknown codes as Active, double-counts, or overwrites
  state. Conflicts found at sync preserve both local and server snapshots, block billing and
  transitions, and wait for explicit user resolution with a recorded event.
- Exports, analysis, and backup/restore preserve history and never let legacy restore overwrite
  newer label inventory.
- Scale input (web where supported, APK via native bridge) fills gross/stone only after stable
  readings, calculates net in mg, and manual entry still works when unavailable.



