# Mexigo Label Studio — Upgrade Plan (Phase 0)

Date: 6 Dec 2026. Status: **plan only**. No app code, route, storage key or `sw.js`
change is part of Phase 0. Companion to `docs/LABEL_AUDIT.md`; source requirements are in
`docs/LABEL_STUDIO_BRIEF.md`.

## 0. How to run this plan

Give OpenCode exactly one step at a time:

```
Read docs/LABEL_STUDIO_BRIEF.md, docs/LABEL_AUDIT.md and docs/LABEL_STUDIO_PLAN.md.
Do ONLY 22A. Investigate first, make small edits, then run the step's phone test list.
Do not start 22B.
```

Rules for the person running it:

- 22A → 22O are **15 separate OpenCode runs**, in this order. Do not batch two steps.
- If a step cannot fit one run, split it as `22J.1`, `22J.2` (same rules). The parent step
  is not done until every part passes. Never merge two parent steps into one run.
- Every run ends with the common definition of done (§2.4), a 5-line summary, and the
  phone checklist. A failed regression gate stops the programme until it is fixed.
- Keep the previous step's commit. One feature = one commit = one easy rollback.

---

## 1. Principles

These are not optional. They apply to every step.

1. **Preserve the working machine.** Keep `LD.T`, `DB.d.labels`, `mx_pos_v2`,
   `mx_studio_v1`, `mx_label_cal_v1`, `mx_print_queue_v1`, route `#labels`, and the
   `LabelPrint` / `PrintQueue` / `Thermal` public names. Add fields; never rename or
   delete the old ones.
2. **Additive schema, normalise on load.** Every label and template passes through one
   idempotent `LD.normLabel()` before editing, previewing, printing or saving. Old labels
   keep their exact geometry and values. A migration may add defaults; it may never
   rewrite or destroy a saved design.
3. **One render contract.** Editor, live preview, print preview and raster print must use
   the same painter (`paint`), the same fit calculation and the same final transform.
   No fifth renderer and no copy-pasted fit maths.
4. **Tail is a model invariant, not a paint trick.** Geometry comes from one table. Objects
   are clamped at edit time. The final raster is masked after rotate/mirror. A pixel test
   proves the tail is white at 203 dpi.
5. **Shell before features; preview truth before object power.** Free the canvas first
   (22A), then make the preview tell the truth (22B), then enforce the tail (22C), then give
   properties a proper home (22D). Object upgrades (22E–22J) follow because they need that
   home.
6. **Keep shared code stable.** `barcode.js` is used by billing and UPI; `print.js` also
   prints receipts; `core.js` owns every sheet. Any change there is additive and gets the
   shared-code regression test in §2.5.
7. **360 px phone first, CSS pixels.** English UI. Only existing variables:
   `--bg --sf --ink --mut --ln --b --b2 --ok --bad --gold --grad --sh`. Dark and light
   themes both checked. Nothing important may sit under the bottom navigation.
8. **Small, reversible edits.** Do not rewrite whole files. Do not delete dead CSS
   (including the unused `LD.bytes()`) unless a step explicitly says so. Prefer wrappers
   around existing engines to replacements.
9. **No surprise downloads.** No new font, icon pack, PDF library or barcode library
   without a measured size, gzip estimate and owner approval. Prefer system fonts, plain
   SVG and the already-cached `bwip-js`.
10. **Original work only.** Do not copy any software's code, assets, templates, icons or
    screenshots. Feature-level ideas from the brief are allowed; implementation is ours.
11. **Print parity is the safety net.** For the three regression labels, the 203 dpi (or
    saved-dpi) raster must stay pixel-identical step by step. An intentional change is
    allowed only for the feature that step adds, never for the regression labels.
12. **Do not touch, ever:** `firebase-config.js`, `firestore.rules`, `native.js`.
    Do not change Firebase rules, transport, or receipt templates as part of Label Studio.

---

## 2. Shared contract for every step

### 2.1 Files and ownership

| Area | Owner file | Allowed to change in |
|---|---|---|
| Designer shell, render, tail, data, templates | `labeldesign.js` | 22A–22L, 22O |
| Label CSS and `.ldsheet` modifier | `pos.css` | 22A, 22B, 22D, 22K, 22L, 22O |
| Shared sheet optional modifier class | `core.js` | 22D only (additive, optional argument) |
| Symbologies and scanner | `barcode.js` | 22F only (additive; billing/UPI regression) |
| Print encoders, queue, calibration | `print.js` | 22M only (receipt regression) |
| Script loading / cache | `index.html`, `sw.js` | 22O (lazy load) and cache bump every step |
| Admin template store | `admin-labels.js` | 22K only if a template field must be preserved |
| Cloud gating/sync | `cloud.js` | **not before 22O**; then only additive coordinate work |
| Backup | `backup.js` | 22H/22L only if image handling is documented |

New helper code belongs in `labeldesign.js` unless a step says otherwise. No new global
file unless it removes a measured problem; a new file must be added to `sw.js`.

### 2.2 The one render model (target)

The audit found four renderers and four fit paths. The target is four **contexts** over one
model:

```
LD.geo(T)        -> { W, H, printW, fold, tail, shape, panels }   // one geometry table
LD.normLabel(T)  -> T with defaults, old fields untouched          // one load gate
LD.view(T, box)  -> { scale, ox, oy, w, h }                        // one fit contract
LD.paint(T, ctx, opts)                                             // existing painter
LD.finalize(T, canvas) -> canvas                                   // shape + dir + mirror + tail mask
```

- Editor: logical orientation, grid/rulers/selection chrome.
- Live preview: whole label, exact aspect, same `LD.view`, `LD.finalize` so it matches print.
- Print-sheet preview and raster print: same `paint` + `LD.finalize`.
- `dir` and `mirror` are printer settings: they are shown in preview with a small
  "90° / mirrored" badge and are applied once in `finalize`. The editor stays in logical
  orientation so handles remain usable.
- `LD.geo` is the only source for `area()` and `geomFor()`; those names remain as wrappers
  so existing callers keep working.
- `LD.finalize` masks the tail in **device space after** rotate/mirror, then applies the
  label shape clip. This closes the audit's transform-after-clip hole.

### 2.3 Regression fixtures and the R3 gate

Before 22A, in a clean second browser profile with an imported backup (so counters and
production data are never consumed by tests), pick three real saved labels:

- **L1 — jewellery:** 100×15 mm, gap, TSPL/auto, stored `rattail`, text + Code 128 + price.
- **L2 — retail:** 50×25 mm, continuous, ESC/POS, QR + two text objects.
- **L3 — shipping/legacy:** 100×150 mm, 300 dpi, ZPL, text + Code 128 + border; ideally a
  label saved before this programme so it lacks newer defaults. If no such label exists,
  use the oldest 100×150 label and record which fields are absent.

Record, outside the repository (owner's device; no customer data in git):

1. A JSON backup and a hash of each label object.
2. Screenshots of the labels card, the editor at Fit, and the print-sheet preview.
3. A 203 dpi (or the label's saved dpi) `LD.bitmap` PNG and its SHA-256.
4. The print-queue byte length and decoded dimensions.
5. The counter values before the test.

**R3 gate for every step:**

- Open L1, L2, L3 from My Labels. All elements, positions, values and geometry are
  unchanged; the saved JSON hash is unchanged (opening must not autosave).
- The card thumbnail and editor show the same objects. Only the step's declared overlay
  (for example fold tint in 22B) may differ.
- The raster at the saved dpi is pixel-identical to the baseline (allow the step's declared
  delta only for a feature that L1–L3 do not use). Print-queue dimensions are unchanged.
- No new console error, no lost field, no changed counter in normal (non-print) use.

If R3 fails: stop, fix, re-run R3, and do not start the next step.

### 2.4 Definition of done (every step)

1. `node --check` on every changed `.js` file.
2. `sw.js` cache name +1; changed files remain precached (offline still works).
3. `git add -A`, commit `Label Studio 22X: <step name>`, push.
4. Max 5-line summary, exact phone checklist, screenshots before/after.
5. R3 passed; shared-code checks (§2.5) passed when that file changed.
6. 360 px and 412 px, dark and light, no clipped last control, no console errors.
7. Report raw and gzip size delta for changed shipped JS/CSS.
8. Export/import still works after the change.

### 2.5 Shared-code regression (when touched)

- `barcode.js`: scan a billing item, render the UPI QR, print one stock label, and confirm
  `Barcode.bars/qr/svg` signatures and output for the old symbologies are unchanged.
- `print.js`: print one receipt, one A4 invoice, one label; `#printqueue` still lists and
  reprints; calibration values still load.
- `core.js`: open every existing sheet (Settings, backup, profile, layers, print, new label,
  advanced, more, source, align, auto, upgrade, calibration) and two non-label screens.
- `cloud.js` (22O only): plan flags and label sync still resolve; no rules/config change.

### 2.6 Performance budgets

| Metric | Budget |
|---|---|
| Initial boot | Label Studio code no longer parsed eagerly by 22O |
| Drag | No long task over 50 ms; at most one rAF paint per frame; no thumbnail work |
| Labels route | Interactive under 300 ms with warm cache on a mid-range phone |
| Long list | At most ~30 card DOM nodes for 100 labels (virtualised) |
| Preview | Aspect error ≤ 1 px; no letterbox beyond the 12 px fit margin |
| Canvas | Fits width with ≤ 24 px unused vertical space when the label fits |
| Print queue | Total stored bytes capped; large jobs in IndexedDB, not base64-only |
| Bundle | Every step reports delta; no library over ~30 KB gzip without approval |

---

## 3. Why this order

The brief's 22A–22O order is kept. Reasoning:

- **22A first** because the canvas cannot be judged while the chrome consumes ~530–590 px
  of a 640 px phone. Freeing space is a prerequisite for every later visual decision.
- **22B before tail/object work** because users must see the truth before we change what
  they are judging. Fixing preview after ten new features would hide regressions.
- **22C before properties** because the tail invariant changes geometry and clamping; the
  property sheet must be built against the final model, not rebuilt afterwards.
- **22D before object upgrades** because 22E–22J add many controls that currently have no
  home beyond a flat top sheet.
- **22E–22J before templates/print** because the library and print preview should showcase
  the finished objects, not be rebuilt twice.
- **22K/22L before 22M** because folders, details, rows and tail editor define what print
  history and preview must show.
- **22O last** because performance work on a moving layout is wasted, and because lazy
  loading changes how every earlier step is tested.

If a step must move, the owner approves the move and the reason is appended here.

---

## 4. Steps

Each heading is **one OpenCode run**. "R3" always means the full gate in §2.3.

---

### 22A — Designer shell and layout

**Goal.** Give the canvas the phone. Top bar 48 px, canvas `flex:1`, one-row context and
tool strips, 48 px action bar, no clipped controls and no dead dark space.

**Scope (do).**

1. `#ld` becomes: top bar → live slot (height reserved, contents unchanged until 22B) →
   canvas `flex:1` → context row 40 px → tool row 56 px → action bar 48 px.
2. Top bar: back 40×40; title `name — WxH mm` 14 px/600 with ellipsis; zoom − / % / + (32 px
   targets); Fit; the existing Live control; Grid toggle; Settings. The target from the brief
   is 48 px; keep safe-area inset. 22B turns Live into an indicator.
3. Context row: one horizontal strip of 40 px controls (Undo, Redo, Copy, Delete, Rotate,
   Align, Layers, Lock, Multi) with scroll-snap, edge fade and a visible scroll hint. No
   label may be clipped at rest; `Single` must be fully readable at 360 px.
4. Tool row: one horizontal strip; tile 56×52, icon 20 px, label 10.5 px. Show the existing
   tools only (11); leave room for Data field / Import added in 22E/22J. No dead button.
5. Action bar: Save, Print (primary), Auto, dock collapse, 48 px plus safe area. Collapse
   hides the tool row only; the action bar stays.
6. Canvas fit: remove the hard `-64 px` inset and the `k0 ≥ 1.2×` floor. Fit the label to
   the available box minus 12 px on each side, width-first; if the label is very tall, fit
   the limiting dimension. Compute on open, resize, orientation change,
   `visualViewport` resize and after a sheet closes. Preserve an explicit user zoom.
7. Make the dark canvas background intentional: the unused area is a work surface, not a
   giant empty card. No white card behind the label larger than the label.

**Do not.** Change `paint`, `liveDraw`, tail geometry, storage, print, or the sheet system.
Do not add the properties sheet or new object features here.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** Medium. A layout rewrite can clip controls or break pinch/drag coordinate mapping.
Mitigation: keep all element ids and `LD.T`; move DOM in place; verify pointer-to-mm mapping
after fit changes; test one drag, one resize, one pinch.

**Phone test (360×640, then 412).**

- Canvas gets at least ~45–50% of the editor height in 22A (≥55% after 22B); no >24 px
  dead band.
- Context row reaches its last control with the fade; "Single" is not cut.
- Tool row is exactly one line; no 3-row grid; every tile taps the same tool as before.
- Top bar title ellipsizes; zoom/Fit/Live/Grid/Settings all reachable; no overlap.
- Rotate the phone: fit recalculates; nothing clipped; keyboard open/close is safe.
- **R3:** L1, L2, L3 open, look and print the same; saved JSON unchanged.

**Done when.** Measurements recorded (canvas height, tool-row height, context overflow) and
all six checklist groups pass.

---

### 22B — Live preview truth, rulers, real-label look, grid OFF

**Goal.** The preview is the label, not a fixed white box. It uses the exact paper aspect,
the full label, mm rulers, and the same fit/painter as the canvas. Grid is OFF by default.

**Scope (do).**

1. Add the shared view contract (`LD.view`) used by both canvas fit and preview fit. The
   preview sets its box from `T.w/T.h` via `aspect-ratio`; max-height 96 px; whole label
   always visible. No `cw 220–440 / ch 52–112` fixed box.
2. Remove crop-to-selection from the preview. Selection is a translucent outline/handles
   overlay on the whole label, never a crop.
3. Add mm rulers on the preview: top and left, 1/5/10 mm ticks, 10 px labels; hide labels
   when the scale is too small. Ruler origin matches the label edge, not the box edge.
4. Live is always ON: remove the OFF control. Read `mx_studio_live` harmlessly (no crash on
   `'0'`), but do not offer OFF.
5. Grid OFF by default in `newT()` and on open. Keep snap as a label field (existing
   `snap`); default 1 mm. Grid is view state, not saved into the label.
6. Real-label look in the editor/print-sheet overlay: rounded silhouette, dashed fold with
   "FOLD", lightly tinted "PRINT AREA", dark hatch with "TAIL - NO PRINT", front/back panel
   marks. These are overlays; they must not appear in the raster print.
7. Add the orientation/mirror badge in the preview and apply `finalize` there, so a user
   sees what will print for `dir` and `mirror`. The editor stays logical for editing.
8. Keep one scale for ruler and content; do not rescale content separately from the ruler.

**Do not.** Change tail geometry values or edit-time clamping (22C). Do not alter barcode
or text rendering. Do not add screen 1:1 calibration yet (22M).

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** High. This is the step most likely to create a preview/print mismatch. Mitigation:
build `LD.finalize` as a pure function tested against the current L1–L3 raster before
wiring the preview; keep the old `liveDraw` path behind a temporary internal switch until
pixel parity is shown; remove the switch in the same commit.

**Phone test.**

- 100×15, 50×25 and 100×150 previews have visibly different aspects; no fixed-height
  letterbox; the whole label is visible.
- Rulers show 0/5/10 mm at a readable size; rotate the label and the ruler follows.
- Select an element: the preview stays whole; the selection is an overlay.
- Grid is OFF on first open; toggle ON/OFF works; snap still moves by `T.snap`.
- Set `dir=90`, then `mirror=true`: preview shows the badge and the rotated/mirrored result.
- Real-label overlay shows fold, print area and tail hatch; print preview does not include
  the overlay.
- **R3:** L1, L2, L3 unchanged; saved-dpi raster identical (L1–L3 use `dir=0`,
  `mirror=false`); no counter change on preview.

**Done when.** Three aspect screenshots and a preview-vs-raster visual match are recorded.

---

### 22C — Tail no-print enforcement

**Goal.** Make "nothing prints on the tail" true by construction: one geometry source,
edit-time clamp, post-transform white mask, and a 203 dpi pixel test.

**Scope (do).**

1. One geometry table in `labeldesign.js` for the seven jewellery sizes, using the values
   already shipped in `geomFor()`. `LD.geo(T)` returns the canonical record; `geomFor` and
   `area` become wrappers. Keep the stored `rattail` readable.
2. `LD.clampEl(T, el)` clamps `x`, `x+w`, `y`, `y+h` (respecting `rot`) into the printable
   rectangle. Call it from add, paste, duplicate, move, resize, apply, align, distribute,
   auto-layout, template load and property-sheet input.
3. On a clamp, show a short themed message ("Tail area is not printable") and snap the
   object to the nearest valid edge. No silent jump.
4. On an explicit size change only, recompute geometry from the table and ask before
   resetting a custom `rattail`. On open, never recompute or rewrite a saved label.
5. `LD.finalize`: paint logical label → resolve device tail rectangle through the same
   rotate/mirror transform → fill pure white over the tail plus a 1 px safety overlap →
   apply the shape clip. This must run for preview, print-sheet preview and raster print.
6. Apply the label shape clip in `bitmap()` too; a round/ellipse label must not print as a
   rectangle.
7. Legacy/custom labels with no tail: show a one-line notice "No tail geometry: prints full
   width" and do not guess. Do not silently add a tail.
8. Add a read-only debug function `LD.assertTailWhite(T, dpi)` that renders offscreen at
   203 dpi, samples the tail rectangle, and returns the non-white pixel count. It is not
   shown in normal UI. The phone checklist calls it from the console.

**Do not.** Rename `rattail` or `area`; change `TSPL/ZPL/CPCL/ESC-POS` encoders; alter
receipt printing.

**Files.** `labeldesign.js`, `sw.js`.

**Risk.** High. A wrong device-space mask can whiten valid content. Mitigation: mask only
the mapped tail rect; keep 1 px overlap; assert with L1 and a mirrored/rotated copy; compare
L1–L3 raster to baseline before accepting.

**Phone test.**

- Drag a text object into the tail: it snaps back with the message; property X cannot exceed
  the print width.
- Duplicate/paste/align/auto-layout never place content in the tail.
- `mirror=true` and `dir=180/270`: the printed raster's tail is white; the preview matches.
- `LD.assertTailWhite(L1, 203)` returns 0 (allow only the 1 px edge tolerance).
- Round/ellipse label clips correctly in print, not only in the editor.
- Legacy 100×15 with `rattail:null` shows the notice and still prints full width.
- **R3:** L1 (which has a tail) raster identical; L2/L3 identical; JSON unchanged.

**Done when.** Tail pixel test is 0 on L1 and on the mirrored/rotated copy, and R3 passes.

---

### 22D — Properties bottom sheet, handles, guides, Align from bottom

**Goal.** Replace the full-screen top form with a real bottom property sheet, and make
on-canvas editing complete (rotate handle, auto-pan, smart guides, bottom Align).

**Scope (do).**

1. Add an **optional** class argument to `openSheet()` in `core.js` (default unchanged) or a
   scoped `LD.sheet()` wrapper that sets `#sheet.ldsheet` and clears it on close. Do not
   change the global sheet geometry for other screens.
2. `.ldsheet` states: peek 64 px (type + 3 quick controls), half 42 vh, full 78 vh; drag
   handle 36×4; tabs 34 px (Content / Style / Position / Advanced); sticky action row.
3. Move the existing `SCH.*` fields into the tabs. Keep every current capability; this is a
   re-home, not a feature cut. Position tab: X, Y, W, H in mm, rotation, lock aspect.
4. Controls follow the brief: 36 px steppers with typing, sliders, four colour chips
   (black / white / gray / invert), 32 px segmented controls. Chips never wrap.
5. On-canvas rotate handle (44 px hit area) with 15° snapping; keep the 8 resize handles.
6. Smart guides: label edges/centre and other object edges/centre; snap line and 1 mm
   tolerance. Multi-select movement uses the group bbox.
7. Auto-pan: when the selected object would sit under the sheet, pan the canvas so it stays
   visible above the sheet; restore the previous view when the sheet closes or selection
   changes.
8. Align sheet and every Studio form open from the bottom with the new modifier; "Center H"
   is one line at 360 px.
9. Layout completeness: Group/Ungroup selected objects with an additive `group` id,
   Hide/Show, Clear all (with confirm), and Copy style. These close the audit's missing
   layout items without adding a new object type.
10. Guide lines can be dragged from the rulers and removed by dragging back; keep them in
    view state, not in the saved label.

**Do not.** Change the global `#sheet` top/bottom geometry for non-label screens; do not
break `Dlg.confirm/prompt`; do not add new content types or new content options here.

**Files.** `labeldesign.js`, `pos.css`, `core.js` (one optional argument only), `sw.js`.

**Risk.** Medium-high because the sheet is shared. Mitigation: default argument preserves
current behaviour; run the full sheet list in §2.5; check iOS/Android keyboard.

**Phone test.**

- Select an object: peek shows type + 3 controls; drag to half/full; tabs switch; no clipping.
- Position fields accept typing and steppers; values in mm; rotation works; lock aspect works.
- Rotate handle is reachable and precise; multi-select moves as one group.
- Smart guides appear near edges/centre and snap at 1 mm.
- Selecting an object near the bottom auto-pans it above the sheet; close restores the view.
- Align sheet opens from the bottom; "Center H" is one line.
- Group moves/resizes as one; Hide removes it from canvas and print; Clear all asks first;
  Copy style applies only style fields; ruler guides drag out and delete.
- Every existing Studio sheet and two non-label app sheets still open/close correctly.
- **R3:** L1, L2, L3 values unchanged; raster identical; no save on open.

**Done when.** All existing sheets pass and R3 passes.

---

### 22E — Text upgrade

**Goal.** Make text a first-class label object: real typography, spacing, wrap/shrink,
fixed vs auto size, and per-object formats.

**Scope (do).**

1. Font stacks: System Sans, System Serif, System Mono, plus the existing three mappings;
   no downloaded font. A later font pack needs approval and a size warning.
2. Size: pt and mm, with one canonical internal value; old labels keep their current size.
3. Styles: bold, italic, underline, inverse, align; add line spacing and word spacing.
4. Wrap modes: none / word / character; shrink-to-fit with a bounded loop; fixed vs auto
   height. Keep the current auto-fit behaviour as the default for old objects.
5. Curved/arc text with a radius control, rendered in the painter; off by default.
6. Per-object format for date/number fields (pattern, prefix/suffix, case) using the
   existing `src` data, without adding new data sources (22J).
7. Time object: fixed timestamp vs live-at-print, with the existing format and offset.
8. Text remains one style per object. Rich spans are explicitly out of scope for 22E;
   document that in Help.

**Do not.** Change barcode human-readable text (22F); add record navigation or transforms
(22J); change text defaults for old labels.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** Medium. Font metrics can shift old labels. Mitigation: map old font keys to the
same metrics, keep defaults, and use the R3 raster hash to catch shifts. If a shift is
unavoidable, stop and ask.

**Phone test.**

- Long text in 100×15 wraps and shrinks without overflowing; character wrap works.
- 6/8/10/12 pt readable at 203 dpi; line/word spacing visibly changes.
- Curved text renders and prints; radius control is usable.
- Date/number format applies at print time; fixed time stays fixed, live time updates.
- Old text labels look identical.
- Fonts work offline; no network request; text in all six themes is readable.
- **R3:** L1/L2/L3 text raster identical (defaults unchanged).

**Done when.** Old-default text is pixel-identical and new options print cleanly.

---

### 22F — Barcode and QR upgrade

**Goal.** Add the most useful missing symbologies and options without destabilising the
shared barcode engine.

**Scope (do).**

1. Verify which of UPC-A/E, Code 93, MSI, Aztec are supported by the already-cached
   `bwip-js` build or by the printer's native command set. Add only those that need no new
   library; if one needs a download, list the size and wait for approval.
2. Add options: human-readable text position (none/above/below), bearer bars, bar width,
   wide/narrow ratio, quiet zone, QR EC level, and check-digit display. Keep defaults equal
   to today's output.
3. Keep `Barcode.bars`, `qr`, `svg`, `openScanner` signatures and behaviour. Extend with
   new keys; never change an existing key's output for an old label.
4. Scanner: keep camera + manual; add gallery decode only if `BarcodeDetector` is available,
   with a graceful "not supported" message otherwise.
5. Validation messages for invalid values (length, characters, quiet zone too large).

**Do not.** Rewrite the encoder; change UPI QR or billing scan paths; add a library without
approval.

**Files.** `barcode.js` (additive), `labeldesign.js` (property fields), `pos.css`, `sw.js`.

**Risk.** High because billing and UPI share this file. Mitigation: §2.5 checks before
commit; old symbology output hash comparison; test one billing scan and the UPI QR.

**Phone test.**

- Every old symbology renders the same bars/modules as baseline; scanner still fills billing.
- New symbologies render, print at 203 dpi, and scan with the in-app scanner.
- Human-readable text, quiet zone and bar width change visibly; invalid input is blocked.
- QR EC level changes do not break an old QR label.
- **R3:** L1/L2/L3 barcode raster identical; no shared regression.

**Done when.** Billing scan, UPI QR, old barcode parity, and R3 all pass.

---

### 22G — Shapes, lines and borders

**Goal.** Move shape/line/border from placeholders to real design tools.

**Scope (do).**

1. Shape types: rectangle, rounded rectangle, ellipse, and line-as-shape (the documented
   four). Fill/empty, width, height, thickness, corner radius in mm.
2. Line: pattern picker with about eight patterns (solid, dash, dot, dash-dot, long dash,
   double dot, etc.), thickness, angle, cap/join. Patterns render at print resolution, not
   as CSS.
3. Border tool: a frame object with inset, thickness, pattern, radius; usable as a label
   frame.
4. All shapes/patterns clip to the printable area and the label silhouette; nothing enters
   the tail.
5. Keep old `shape` and `dash` values mapping to the exact current rendering.

**Do not.** Change table rendering (22I); change text boxes; add image fills.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** Low-medium. Rendering only; main risk is old dash/shape defaults. Mitigation:
map legacy values explicitly and compare R3.

**Phone test.**

- Each shape type draws and prints; fill/empty and thickness work; radius is smooth at 203 dpi.
- All eight line patterns are distinguishable at 203 dpi; angle and thickness work.
- Border frames a 100×15 label without touching the tail.
- Old shapes/lines are unchanged.
- **R3:** L1/L2/L3 raster identical.

**Done when.** Pattern test print is clean and R3 passes.

---

### 22H — Icon library and picture tool

**Goal.** A searchable, original icon library and a phone-friendly picture workflow, without
bloating the label JSON or the cloud sync.

**Scope (do).**

1. Icon library: 12 categories from the brief, 80–120 original simple SVG icons drawn for
   this project. Inline SVG sprite, lazy-loaded on first open, searchable, recents. No copied
   brand logos or third-party pack. Show the size before shipping.
2. Icon object stores a sprite id, colour, size and rotation; old labels unaffected.
3. Picture: gallery and camera (`<input capture>`), preview, crop with pan/zoom, threshold
   and Floyd–Steinberg dither, invert, brightness/contrast. No new imaging library.
4. Store new images in IndexedDB (`mx_label_img_v1`) with an id token in the label; keep
   old `data:` URLs readable. Load images asynchronously before paint with a cache and a
   placeholder; never block the UI thread.
5. Export/backup: document that `backup.js` strips image `src`; add an image-preserving
   export only if the step can do it without changing the backup format. Otherwise warn in
   Help and keep the limitation explicit.
6. Cloud: new images stay out of the 700 KB label JSON, so `CloudPrefs` does not halve
   templates because of a picture.

**Do not.** Bundle a third-party icon pack; store large images as base64 in the label; break
old data-URL labels.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`; `backup.js` only if documented and additive.

**Risk.** High. Async images can print blank, and IndexedDB can fail/quota. Mitigation:
render waits for image decode; missing image prints a labelled placeholder; test offline,
reload, quota, and backup/restore.

**Phone test.**

- Icons open in categories, search works, sprite loads lazily; no network.
- Insert/scale/colour an icon; it prints at 203 dpi and does not enter the tail.
- Camera and gallery pictures crop, threshold/dither and invert; preview matches print.
- Kill and reopen the app offline: the image still renders from IndexedDB.
- Old image labels with data URLs still render and print.
- Add 10 pictures: label JSON stays small; cloud sync does not drop templates.
- **R3:** L1/L2/L3 unchanged; no new image data in their JSON.

**Done when.** Offline reload, missing-image, and old-image tests pass.

---

### 22I — Table upgrade

**Goal.** Replace the textarea-of-rows with a real table object while keeping old tables
readable.

**Scope (do).**

1. Additive model: `cells` (2D strings), `colW`, `rowH`, `merges`, `lineW`, `padding`.
   On load, if `cells` is absent, derive it from the existing `rows`/`rowsText`; do not
   rewrite until the user edits.
2. Cell selection (tap), edit, add/remove row/column, merge/unmerge, row/column size sliders,
   line width, padding.
3. Data-bound cells: `{field}` and `src` binding per cell, using the existing field resolver.
4. Render the grid in `paint` with object clipping; print at device resolution; no CSS table.
5. Keep the old row text as a fallback for print if `cells` is missing.

**Do not.** Break tables on old labels; add data sources (22J); change the label width.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** Medium. Model change on a saved object. Mitigation: normalise on open, keep old
fields, R3, and a table-specific old/new comparison.

**Phone test.**

- An old table opens with the same rows and prints identically.
- Add/remove/merge cells; sliders resize; line width and padding work.
- A 6×4 table fits 100×50 and clips inside the object and printable area.
- A data-bound cell changes with the selected record.
- **R3:** L1/L2/L3 unchanged.

**Done when.** Old-table raster parity and new-table print quality pass.

---

### 22J — Data sources, records, batch and serials

**Goal.** Make variable data practical: named sources, record stepping, transforms,
serialization and conditional visibility.

**Scope (do).**

1. Named sources per label (additive `sources`): manual rows, imported CSV/XLSX (existing
   pipeline), and Items DB (products/customers/suppliers). Keep existing source types and
   `dataRows`.
2. Record navigator in the preview: previous/next, "record 3 of 120", jump; the preview
   shows the current record at the exact label aspect.
3. Transforms: uppercase/lowercase/title, pad, replace, substring (start/length), trim. Apply
   after field resolution and before print.
4. Counters: alpha (A–Z), hex, prefix, suffix, step, reset policy; keep numeric counter state
   and keys for old labels. Document that copy/duplicate restarts a counter (existing
   behaviour).
5. Conditional visibility: `visibleIf` (field, operator, value) per element; hidden objects
   do not print and do not leave a tail artifact.
6. Print dialog: copies, identical vs serial copies, record range, skip labels, and a
   per-record preview. Multi-up rows are 22L, not this step.
7. Batch feedback: progress and cancel; no partial silent failure.
8. Import file manager: list, rename, delete, row count, 10 MB guard and a clear error for
   unsupported files. Keep the 5,000-row cap.

**Do not.** Change old counter values or source names; add multi-up here; parse a new file
format without a size guard.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`.

**Risk.** High. Data-driven print is where wrong labels cost money. Mitigation: preview
before print, explicit record count, a dry-run mode, R3, and a 3-record batch test on the
second profile.

**Phone test.**

- Old field/date/counter labels print the same values.
- Named source, record prev/next, and "3 of 120" work; the preview matches the print.
- Transforms apply in the right order and preview updates.
- Serial copies increment correctly; identical copies do not; alpha/hex/prefix/suffix work.
- `visibleIf` hides an empty field and prints without a gap artifact.
- Batch 3 records: progress, cancel, and no partial queue corruption.
- Import file manager lists/deletes; a 10 MB file is rejected with a clear message.
- **R3:** L1/L2/L3 unchanged; counters restored in the test profile.

**Done when.** Dry-run and 3-record batch pass, and R3 passes on a restored backup.

---

### 22K — Templates page and My Labels

**Goal.** Make the library usable at 100 labels: compact cards, search, filter, categories,
folders, details, and cached thumbnails.

**Scope (do).**

1. Home shortcuts: Templates, My Labels, Auto, Item labels, plus Tutorials/History/PDF/
   Pictures entries only when the target screen exists (22M/22N); no dead tiles. Compact
   the landing cards so My Labels is not a ~540 px white block; keep the existing design.
2. Search by name (debounced), sort (recent/name/size), and a bottom size-range filter sheet.
3. Category rail: horizontal chip rail at 360 px, vertical rail only when width allows; keep
   `LAND_CATS` and add All.
4. Compact 2-column grid at 360 px (card min ~150 px), thumbnail area 64–96 px with the
   label aspect, name + size + item count, three-dot menu (Edit, Copy, Delete, Print,
   Details). Delete uses `Dlg.confirm`.
5. Folders: additive `folder` field, "New Folder", move, filter; no data loss for old labels.
6. Details sheet from the bottom: preview, name, size, gap, direction, paper, items, and
   Edit/Copy/Delete/Print.
7. Thumbnails: generate once, cache in IndexedDB keyed by label hash + dpi; show skeletons;
   concurrency 2, idle scheduling. Do not regenerate all thumbnails on every visit.
8. Virtualise lists over ~24 cards; keep the last scroll position.

**Do not.** Change built-in preset data; change admin template gating; add cloud folders
before the 22O coordinate step. Template versions and operator roles stay out of 22A–22O
(they need the Phase 6 permission model and are not required by the brief's first pass).

**Files.** `labeldesign.js`, `pos.css`, `admin-labels.js` only if preserving a template field,
`sw.js`.

**Risk.** Medium. Thumbnail caching can show stale images; folders add schema. Mitigation:
hash includes style-affecting fields, invalidate on save, and normalise `folder` on load.

**Phone test.**

- 2-column grid at 360 px; thumbnail aspect matches; no 540 px white block.
- Search, sort, category and size filter return correct results; empty state is clear.
- Create/move/delete a folder; old labels appear in All; nothing lost.
- Details sheet shows the right data; Edit/Copy/Delete/Print work.
- 100 labels: skeletons first, then cached thumbnails; scrolling stays smooth; revisit is
  instant.
- **R3:** L1/L2/L3 cards and thumbnails match baseline; open/print unchanged.

**Done when.** 100-label test and R3 pass.

---

### 22L — New Label wizard, rows, background, tail editor, profile

**Goal.** Finish the label definition: multi-up rows, background image, editable tail/fold
geometry, and a per-label printer profile.

**Scope (do).**

1. New Label / Advanced: keep name, category, unit, width, height, quick sizes, snap, dpi
   and the existing paper/mode/dir/tear/flip fields. Keep the upper home design.
2. Label rows: additive `rows` 1–6 (vertical repeat on one job) with gap; preview shows the
   full multi-up sheet; print repeats identical or serial records per 22J. This is not a
   full imposition editor.
3. Background image: additive `bg` using the 22H image store; cover/contain; print in the
   printable area only.
4. Tail/fold editor: show canonical `printW/fold/tail` and allow explicit measured values;
   write only `tailGeom`/`rattail` for that label. Do not rewrite other labels. Until the
   owner supplies measurements (Q1), the seven shipped values stay read-only defaults.
5. Printer profile per label: additive `profileId`; fall back to the global Settings profile
   when absent/invalid. Do not duplicate the profile store.
6. `LD.normLabel` covers all new fields; undo snapshot/restore is extended in the same
   commit and tested.
7. Explicit size change recomputes geometry from the canonical table with a confirmation;
   custom tail values are preserved unless the user resets them.

**Do not.** Rewrite old labels; change global settings storage; change print encoders (22M
uses them); make rows a separate route.

**Files.** `labeldesign.js`, `pos.css`, `sw.js`; `admin-labels.js` only to preserve new
fields in templates.

**Risk.** High. Schema and geometry are the highest data-loss risk. Mitigation: additive
fields, normalise on load, backup before test, R3, and a targeted old-label round trip.

**Phone test.**

- Create a custom 100×15 with a tail; object clamping and print mask work.
- Rows 1/3: preview shows the sheet; print repeats correctly with gap.
- Background image cover/contain, prints only in the printable area.
- Tail editor values match the real label; cancel changes nothing.
- Per-label profile overrides global; missing profile falls back safely.
- Undo restores rows/background/tail/profile changes.
- **R3:** L1/L2/L3 JSON, look and raster unchanged.

**Done when.** Old-label round trip, undo test, multi-up print and R3 pass.

---

### 22M — Printing, calibration, preview, history, PDF/picture, devices

**Goal.** Make printing trustworthy and inspectable without touching receipts.

**Scope (do).**

1. Pixel-accurate print preview from the same `LD.bitmap` / `LD.finalize` path, at the saved
   dpi, with record navigation and copy count.
2. Calibration: per-size X/Y/gap wizard with a test pattern; keep `mx_label_cal_v1` and
   `CloudPrefs`; add a one-time screen 1:1 calibration (credit card) only if not delivered
   in 22B.
3. Test print from the preview; show language (TSPL/ZPL/CPCL/ESC-POS), dpi, copies and
   profile before sending.
4. History/reprint: metadata (label, record, copies, time, status), reprint without
   re-rendering when bytes are still valid; keep the 30-entry cap.
5. PDF printing: use the system print path / print sheet (no new PDF library). "Save as
   PDF" on the phone must produce the exact label sheet. Do not add `pdf-lib` without
   approval.
6. Picture printing: paper width/height, orientation 0/90/180/270, algorithm 1.0/2.0
   (threshold/dither), copies; preview before print.
7. Device connection: Bluetooth list, recent, refresh, help; WiFi IP/Connect only if the
   existing bridge supports it. Do not touch `native.js`; show an honest unsupported
   message if not.
8. Queue: store metadata and bytes; enforce and display a total byte cap; never let a write
   silently halve the list. The IndexedDB move for large jobs is 22O (item 5); 22M only
   adds the cap and the warning.

**Do not.** Change receipt/A4 templates; change `Thermal.send`; change `LabelPrint` encoder
output for existing languages; touch Firebase config/rules.

**Files.** `labeldesign.js`, `print.js`, `pos.css`, `settings.js` (help/links only), `sw.js`.

**Risk.** High because `print.js` is shared. Mitigation: §2.5 receipt/A4/queue tests,
byte-level comparison for one old label before/after, and a test print on real hardware if
available.

**Phone test.**

- Preview at saved dpi matches the printed label; dir/mirror/shape/tail all correct.
- Calibration changes X/Y/gap for one size only; test pattern prints; old values load.
- Test print, copies and language are shown before send.
- History reprints and does not corrupt the queue; 40-job cap behaves.
- System "Save as PDF" produces the exact label sheet; picture print orientation works.
- Receipt and A4 invoice still print unchanged; `#printqueue` still works.
- **R3:** L1/L2/L3 print the same (saved dpi), queue dimensions unchanged.

**Done when.** Receipt/A4 regression, real test print (or raster proof), and R3 pass.

---

### 22N — Help Center and Settings

**Goal.** Explain the finished tool inside the app, with no dead links and no network
requirement.

**Scope (do).**

1. Help inside `#labels` (mode/sheet, no new route): tutorial cards with YouTube
   placeholders the owner can fill later; no iframe until a URL exists; a clear "video not
   added yet" state.
2. Manuals per paired printer (local content for the supported languages), FAQ with the
   brief's 10 items (no devices, connect fails, self-test, blank print, garbled print,
   silent printer, tail, calibration, images, backup).
3. Settings: fonts list, unit, clear label caches only, 203/300 dpi, permissions info,
   reconnect, compression note, and the "warn before big download" rule.
4. Entry points from the labels home and the existing Settings Label Studio card; keep
   section ids and help jump links.
5. All text English; no login, no receipts, no bottom navigation.

**Do not.** Load YouTube or any remote asset on open; clear unrelated app caches; change
printer behaviour.

**Files.** `labeldesign.js`, `pos.css`, `settings.js` (links/help only), `sw.js`.

**Risk.** Low. Main risk is accidental network load or clearing too much cache.

**Phone test.**

- Help opens from the labels home and Settings; tutorial placeholders do not load a video.
- FAQ and manuals scroll at 360 px; back returns to the same place.
- Clear label caches removes thumbnails/imports only; labels and settings survive.
- No network request on Help open; print/scan still work.
- **R3:** L1/L2/L3 unchanged.

**Done when.** Help opens offline and cache clear is scoped.

---

### 22O — Performance pass

**Goal.** Remove the structural cost found in the audit without changing any feature.

**Scope (do).**

1. Lazy-load `labeldesign.js` only when `#labels` (or the Settings Studio card) is opened.
   `barcode.js` stays eager because billing/UPI use it. Keep files in the `sw.js` precache so
   the route works offline; show a skeleton while loading. Handle direct `#labels`,
   back/forward, refresh, and load failure with a retry.
2. Drag: requestAnimationFrame-coalesced paint; cache the static background (grid, tail,
   shape, rulers) in an offscreen canvas; redraw only the element layer while moving; never
   regenerate thumbnails or live preview chrome during a drag.
3. Thumbnails: IndexedDB cache with hash + dpi, skeleton, concurrency 2, idle scheduling;
   invalidate on save/delete. Keep 22K's behaviour but tune it.
4. Virtualise long lists (>~24 cards); keep scroll position; lazy SVG icon sprite.
5. Print queue: cap total stored bytes; store large jobs in IndexedDB; never silently drop
   history without a message.
6. Import: show progress, chunk the parse where possible, and keep the 5,000-row cap.
7. Measure before/after: boot parse, labels route interactive, drag long task, 100-label
   scroll, thumbnail first paint, queue bytes. Record numbers in the commit.
8. No new dependency. If a worker or library is proposed, give size and a fallback first.

**Do not.** Change rendering output, print bytes, storage keys, route hashes or feature
behaviour. Performance work must be invisible to R3.

**Files.** `index.html`, `labeldesign.js`, `pos.css`, `print.js` (queue cap only), `sw.js`.

**Risk.** Medium. Lazy loading can break offline/back navigation; rAF can drop the final
frame. Mitigation: preload on tap with a visible skeleton, flush on pointerup, and test
offline/cold start repeatedly.

**Phone test.**

- Cold start Home: Label Studio code is not parsed; first open shows a skeleton then the
  library, offline.
- Direct `#labels`, back/forward and refresh all work; no blank screen.
- Drag 100 elements: no long task over 50 ms measured, no jumping, final position saved.
- 100 labels: ≤~30 card nodes, smooth scroll, cached thumbnails on revisit.
- Queue a large 300 dpi job: cap/IndexedDB works and the app warns instead of losing history.
- Billing boot and scan are no slower than baseline.
- **R3:** L1/L2/L3 raster identical; data unchanged.

**Done when.** The before/after table meets §2.6 and R3 passes.

---

## 5. Cross-step compatibility rules

### 5.1 Schema

- Add `v` to new/edited labels (additive; old labels without `v` are treated as v1).
- Never remove `w`, `h`, `els`, `dir`, `mode`, `cat`, `rattail`, `gap`, `paper`, `tear`,
  `shape`, `mirror`, `flip`, `dpi`, `snap`, `unit`, `autofill`.
- `snapshot()`/`restore()` must be extended in the same commit as any new label-level field
  (background, rows, folder, profile, sources, visibleIf, tailGeom). A new field that undo
  cannot restore is a bug.
- `LD.save()` merges defaults into the existing object; it does not replace unknown fields
  from imported/admin templates.
- Admin/cloud templates pass through `LD.normLabel` before `LD.T`; never assume a field.
- Counter state keys stay `labelId:elementId`; copy/duplicate restarts, as today.

### 5.2 Storage

- Keep `mx_studio_v1` and all current keys. New label data goes in an additive namespace
  with a legacy read fallback; coordinate with `docstudio.js` in 22L/22O (Q8).
- New image blobs go to IndexedDB, not label JSON.
- `mx_studio_import_v1` keeps its 5,000-row cap; no backup change without documenting it.
- Print queue: cap by bytes; do not change key names.

### 5.3 Print and shared code

- `LabelPrint` language resolution and encoders keep their signatures and output for
  existing labels.
- Receipts/A4 use the untouched `Print` path.
- `Barcode.bars/qr/svg` keep signatures; new options are additive.
- `openSheet` keeps its default behaviour; `.ldsheet` is opt-in.
- `cloud.js` gating flags keep their names; no rules/config edits.

### 5.4 Visual

- Only `--bg --sf --ink --mut --ln --b --b2 --ok --bad --gold --grad --sh`.
- All six themes, including Light, checked for every new control.
- Chips never wrap; last control never clipped; 44 px tap target (36 px visual allowed only
  for dense steppers with a 44 px hit area).
- Text English; 11 px minimum for secondary labels; 10.5 px only for tool-tile captions.

---

## 6. Phase exit criteria

Phase 0 (this document) is done when the audit and plan are committed, pushed, and the open
questions below have defaults. The upgrade programme is done when:

1. 22A–22O each have a pushed commit with R3 evidence.
2. L1–L3 open, look and print pixel-identically to the pre-22A baseline.
3. Tail pixel test is 0 on every jewellery fixture at 203 dpi, including mirror/dir variants.
4. 360 px: no clipped controls, no full-screen top forms, no dead canvas band.
5. Preview and raster print agree for size, direction, mirror, shape and tail.
6. Billing, UPI, receipts, A4 and stock labels pass their shared-code checks.
7. Offline cold open of Label Studio works with lazy loading.
8. Backup export/import still restores labels; image limitations are stated in Help.
9. No banned file changed; no Firebase rule/config change.
10. Bundle and performance numbers are recorded against §2.6.

---

## 7. Open questions (max 8)

Each has a recommended default so a step can proceed without blocking.

1. **Rat-tail measurements per size.** Do you have the real fold/print/tail mm for the seven
   jewellery sizes, or should the current `geomFor()` values stand?
   *Default:* keep the shipped seven values as the canonical table; show them read-only in
   22L until you supply measured values; never recompute a saved label on open.
2. **Preview when an object is selected.** Whole label or zoom to selection?
   *Default:* always the whole label at exact aspect; selection is an outline overlay, never
   a crop.
3. **Grid/snap persistence.** Should grid state persist between opens, and what snap step?
   *Default:* grid OFF on every open (session only); snap ON at 1 mm and saved per label.
4. **1:1 screen calibration timing.** Build the toggle early or with printing?
   *Default:* toggle and credit-card calibration in 22M, after the preview contract is
   stable; store it in a new additive key.
5. **Icon library approach.** Third-party pack, or original icons?
   *Default:* 80–120 original inline SVGs in the brief's 12 categories, lazy-loaded; no pack
   download; add more later only with approval.
6. **Barcode additions.** Which missing symbologies matter first?
   *Default:* UPC-A/E, Code 93, MSI and Aztec only where the cached `bwip-js` or printer
   native set already supports them; no new barcode library without a size check.
7. **Multi-up rendering.** True imposition or repeated rows?
   *Default:* 1–6 vertical repeats per job in 22L, with gap and identical/serial copies;
   no full sheet imposition editor.
8. **Shared `mx_studio_v1`.** Split the key or namespace it?
   *Default:* keep the key; add an additive label namespace with legacy read fallback and
   coordinate the DocStudio cache in 22L/22O; no rename, no data loss.

### DECISIONS (6 Dec 2026)

These decisions are final for the programme and override the matching open-question
defaults above.

1. **Rat-tail geometry.** The seven shipped `geomFor()` values are canonical. Show them
   read-only until measured values are supplied. Never recompute a saved label on open.
2. **Preview selection.** The preview always shows the whole label at the exact aspect.
   Selection is an outline overlay only, never a crop.
3. **Grid and snap.** Grid is OFF on every open (session only). Snap is ON at 1 mm and is
   saved per label.
4. **1:1 calibration.** Screen calibration is **not** in 22M. It becomes a new **22B2** step
   immediately after 22B, using the credit-card calibration. 1:1 mode appears only when the
   label fits the screen.
5. **Icon library.** Use 80–120 original inline SVG icons, lazy-loaded. No icon pack.
6. **Barcode library.** No new barcode library without a size check.
7. **Multi-up.** In 22L, multi-up means side-by-side labels across the roll width (1–4)
   plus gap, like the 4Barcode "Label Rows" model. It is not vertical repeats.
8. **Studio storage.** Keep the `mx_studio_v1` key. Add an additive namespace for new label
   data; never rename the key.

### DECISIONS (6 Dec, evening)

These refine the 22B look after the first phone test.

1. **Preview toggle.** The live preview has a clear Hide/Show control; it is not always ON.
   The preference is remembered, default ON.
2. **Preview meaning.** The preview is a simulation of what will print, not an editing view.
   It shows no guides, no grid and no handles; selection is a dashed outline only.
3. **Canvas.** The label is centred horizontally and vertically with a comfortable zoom pill
   over the canvas (zoom, Fit, Rotate view). Rotate view never changes label data.
4. **Rulers.** Rulers touch the label edges, show the total dimension, and highlight the full
   X..X+W and Y..Y+H span of the selection, not a single point.
5. **Jewellery look.** No hatch and no canvas captions. The real-label silhouette, fold line
   and grey tail with a no-print icon are enough; the legend moves into an “i” sheet.
6. **Adjustable print area.** Fold, panels, tail start and margins are editable per label.
   The shipped `geomFor()` values are the default and are never overwritten.
7. **Mirror copy.** A new per-label flag `mirrorCopy` (label: “Mirror copy (fold)”) draws a
   reflected copy of the front panel on the back panel. It is separate from the existing
   `mirror` print-flip setting.
8. **22C clip.** Tail clipping in 22C must use the same adjustable `getPrintArea()` geometry,
   not the old fixed `geomFor()` rectangle.

---

## 8. First run (22A) start checklist

1. Export a backup (`Settings > Backup > Export JSON`) and copy it off-device.
2. In a clean second profile, import the backup and capture the R3 baseline (§2.3).
3. Confirm the working tree is clean and the previous phase is pushed.
4. Run only the 22A prompt. Do not open 22B in the same session.
5. After 22A, record the canvas/tool/context measurements and the R3 result in the commit
   message or step summary.
