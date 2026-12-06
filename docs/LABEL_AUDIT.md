# Mexigo Label Studio — Audit (Phase 0)

Date: 6 Dec 2026. Scope: `#labels`, the label designer overlay, label print pipeline,
templates and plan gating. This is a read-only audit: no code, route, storage key or
`sw.js` change was made.

Reference: `docs/LABEL_STUDIO_BRIEF.md`. Companion: `docs/LABEL_STUDIO_PLAN.md`.

---

## 0. Short verdict

The label engine is capable but the **editor shell and the preview/print contracts are
the problem**, not the barcode or canvas core. Today the same label can be drawn in four
different ways (canvas, live strip, print-sheet preview, raster print), and only the last
one is authoritative. The chrome also eats most of a 360 px phone, so the label looks
small and lost in dead space.

The five highest-impact defects are listed in section 3. The feature matrix in section 2
shows that most 4Barcode/BarTender items are *partial*, not absent; the missing pieces are
mostly editing depth and print-preview truth, not new engines.

---

## 1. Code map

### 1.1 Files, sizes and roles

Sizes are bytes on disk (`wc -c`). Gzip is `gzip -9`.

| File | Raw | Gzip | Lines | Role in Label Studio | Load |
|---|---:|---:|---:|---|---|
| `labeldesign.js` | 99,076 | 32,151 | 516 | Entire Studio: landing, canvas editor, presets, auto-generate, templates, print sheet, bitmap renderer | **Eager** (`index.html:45`), precached in `sw.js:2` |
| `barcode.js` | 24,848 | 9,423 | 181 | 1D/2D symbologies, QR, check digits, camera/scanner, legacy quick stock labels (`Label`) | **Eager**; also used by billing & UPI |
| `print.js` | 47,155 | 16,645 | 367 | Receipts/A4 **plus** `LabelPrint` (TSPL/ZPL/CPCL/ESC-POS, calibration) and `PrintQueue` | **Eager** |
| `pos.css` | 147,752 | 26,020 | 1,509 | All app POS CSS; label CSS at `pos.css:343–358`, `617–647`, `856–891` | Eager |
| `style.css` | 26,033 | 6,193 | 111 | Base sheet/modal system (`style.css:102`) | Eager |
| `admin-labels.js` | 5,886 | — | 22 | Admin Shared Template Store (`labelTemplates` collection) | Admin only (`admin.html:7`) |
| `settings.js` | 23,644 | — | — | Label printer profile + Label Studio card (`settings.js:43–44`, `96`, `118`) | Eager |
| `cloud.js` | 26,174 | — | — | `MexigoAccess` flags, `CloudPrefs` label sync, `labels` collection | Eager |
| `core.js` | 29,447 | 9,028 | — | `DB`, router (`#labels`), nav, shared `openSheet()` | Eager |
| `index.html` | 7,527 | — | 45 | Script order; Label Studio is **not** lazy | — |
| `sw.js` | 1,617 | — | 5 | Cache `mexigo-v86`, precaches label files | — |

App-wide eager scripts: **26 local scripts, 628,554 B raw / 199,365 B gzip**. Label Studio's
own eager share is `labeldesign.js + barcode.js` = **123,924 B raw / 41,574 B gzip**.

### 1.2 Entry routes and lifecycle

- `#labels` → `V.labels()` (`labeldesign.js:485`), registered on the existing route.
- `#labels` is reachable from the bottom nav (`core.js:230`), drawer (`core.js:26`) and
  Settings → Label Studio card.
- The designer is **not a route**: `LD.open()` injects a fixed overlay `#ld` (`pos.css:343`,
  `labeldesign.js:182–188`). Refreshing inside the editor loses editor state and returns to
  the labels home. There is no deep link to a label.
- `#printqueue` → `V.printqueue` (`settings.js:118`) consumes `PrintQueue`.
- Admin: `admin.html` → tab "lb" → `admin-labels.js`.
- Landing state is `LD.land` (`home` / `browse`) and `LD.filterCat`; both are in-memory only.
- Editor state is `LD.T` (deep copy of a saved label or `newT()`); it is not saved until
  `LD.save()`.

### 1.3 Storage keys and saved-label schema

| Key | Writer | Contents | Synced? |
|---|---|---|---|
| `mx_pos_v2` / `mx_pos_v2_<branch>` | `DB.save()` | Main DB object, including `DB.d.labels[]` | Firestore `labels` collection + `CloudPrefs` |
| `mx_studio_v1` | `labeldesign.js:20–21` **and** `docstudio.js:34–65` | Label `cats`, `counters`; **also** Tally `invoices`, `quotes`, `invSeq`, `quoteSeq` | Local only |
| `mx_studio_import_v1` | `labeldesign.js:22–23` | Imported CSV/XLSX rows (cap 5,000) | Local only, not backed up |
| `mx_studio_live` | `labeldesign.js:141` | Live preview ON/OFF (`'1'`/`'0'`) | Local only |
| `mx_ltpl` | `labeldesign.js:509–510` | Cached admin `labelTemplates` list (JSON, not thumbnails) | Local cache |
| `mx_label_cal_v1` | `print.js:261–266` | Per-size X/Y/gap calibration | `CloudPrefs` |
| `mx_print_queue_v1` / `mx_print_history_v1` / `mx_print_queue_paused_v1` | `print.js:335–360` | Base64 job bytes, last 40 queue / 30 history | Local only |
| `mx_access_v1` | `cloud.js` | Resolved plan features | Local cache |

Saved label object (from `newT()` at `labeldesign.js:15`, plus preset/auto builders):

```
label = {
  id, name, w, h,                       // mm internally, floats
  unit: 'mm' | 'in',
  paper: 'gap' | 'cont' | 'black',
  gap, mode: 'auto' | 'tsc' | 'zpl',
  dir: 0 | 90 | 180 | 270,
  tear: 'off' | 'strip' | 'cut',
  shape: 'rect' | 'round' | 'ellipse',
  mirror: bool, flip: bool, dpi: 203 | 300,
  snap, cat,
  els: [ element, ... ],
  rattail: null | { printW, fold, tail },
  autofill: null | object
}
element = {
  id, type, x, y, w, h, rot, locked?,
  ... type fields (text, fs, font, b, i, u, al, inv, fit,
     sym, set, show, bearer, kind, sw, fill, dash, g,
     src, rows/rowsText, header, grid, fmt, ...),
  src?: { type: 'direct'|'input'|'datetime'|'offset'|'counter'|
                 'field'|'db'|'list'|'check'|'read'|'math', ... }
}
```

There is **no `v`/`schemaVersion` on a label**. `newT()` supplies defaults only for new
labels; old saved labels are opened by deep copy as-is (`LD.open`, `labeldesign.js:182`).

### 1.4 Render pipeline (four renderers, one painter)

| Context | Function | What it applies | What it omits |
|---|---|---|---|
| Editor canvas | `draw()` → `paint(..., edit=true)` (`labeldesign.js:140`, `119`) | Grid, tail hatch, fold/tail marks, print-area clip, selection handles, ruler guides, shape clip for whole canvas | `dir`, `mirror` |
| Live preview strip | `liveDraw()` (`143`) | Whole label or **crop to selected bbox**; `paint(edit=false)` | Grid, tail hatch/marks, shape clip, `dir`, `mirror`, rulers |
| Print-sheet preview | `prev()` (`447`) | Exact label aspect, `paint(edit=false)` | Grid, tail marks, shape clip, `dir`, `mirror` |
| Thumbnails | `LD.bitmap()` via `AFTER.labels` (`450`, `501`) | White label, elements, tail clip | Shape clip, grid (correct), `dir`/`mirror` are applied **inside `bitmap`** |
| Raster print | `doPrint()` → `bitmap()` (`461`, `450`) | `mirror`, then `dir`, then tail clip from `paint` | Label `shape` clip (round/ellipse prints as rectangle) |

`paint()` itself clips elements to the rat-tail print area
(`labeldesign.js:125`: `if(rat){...c.clip()}`). The clip is applied **before** `bitmap()`
rotates/mirrors the finished canvas. The editor never applies `dir`/`mirror`, so the
editor and the physical print can disagree for those settings.

### 1.5 Print pipeline

```
LD.doPrint()
  → render each copy via LD.bitmap(T, ctx, dpi)       // canvas, dpi from profile
  → LD.bits(canvas)                                  // 1-bit rows, threshold 150
  → LD.fitCv(canvas)                                 // only ESC/POS path, scale to Paper.dots()
  → LabelPrint.bytes(T, bits, 1)                     // print.js:274
      → TSPL | ZPL | CPCL | ESC/POS raster
      → calibration offsets from mx_label_cal_v1
  → PrintQueue.enqueue({bytes, copies})              // base64 in localStorage
  → PrintQueue.process() → Thermal.send()            // thermal.js:19
System print path: LD.sysPrintList() → Print.raw(images, "Wmm Hmm", 0)
Legacy duplicate: LD.bytes() at labeldesign.js:454 is **not called anywhere**.
```

Language resolution (`print.js:269`): profile `lpLang` wins; else label `mode`
`tsc → tspl`, `zpl → zpl`, `auto → escpos`. TSPL/ZPL/CPCL/ESC-POS encoders are in
`print.js:274–306`. Receipts still use the untouched `Print` templates.

### 1.6 Jewellery geometry

One helper, `LD.geomFor(w,h)` (`labeldesign.js:44`), recognises only the seven
`JEWEL_SIZES` (`100×15, 100×12, 92×15, 92×12, 90×15, 90×12, 63×11`):

```
printW = w >= 90 ? 55 : w >= 62 ? 38 : min(w, round(w*0.6,1))
fold   = printW / 2
tail   = w - printW
```

`LD.area(T)` (`45`) uses `T.rattail` **if present**, else `geomFor()`. It is the only
geometry source used by editor, preview, thumbnails and print. Presets duplicate derived
values (`F = printW/2` at `340`, `416`; admin `tPresets` re-stores `rattail` at
`admin-labels.js:15`). There is no editable fold/tail value and no real-label silhouette
clip; the tag is drawn as two border objects inside the flaps.

### 1.7 Templates: source and gating

| Source | Where | Gating |
|---|---|---|
| Built-in presets (7 jewellery + garment 50×50 + retail 50×25 + shipping 100×100/100×150) | `LD.presets()` / `jewelPreset` / `garmentPreset` / `retailPreset` / `shipPreset` (`labeldesign.js:337–395`) | `LD.pro()` (`labeldesign.js:172`) |
| Auto-generated 6 jewellery layouts | `autoDesigns()` (`416`) | Free |
| My Labels | `DB.d.labels` | Free |
| Admin shared templates | Firestore `labelTemplates` → `LT.load()` (`510`) + `mx_ltpl` cache | `isPaid` + `LD.pro()` |
| Plan flags | `MexigoAccess` (`cloud.js:26–29`) | `allowPaidLabelTemplates`, `allowVariableDataSources`, `allowExcelImport`, `allowAutoCalibration` |

`LD.pro()` order: admin → `MexigoAccess.can('allowPaidLabelTemplates')` when cloud is on →
local `DB.d.set.studioPaid` → unreachable `Sub` fallback. The `#labels` route itself is
**not** gated (`cloud.js:63` covers only fastcalc/A4/UPI).

---

## 2. Feature matrix

Legend: **Have** = implemented and reachable; **Partial** = exists but limited, unreliable
or not in the target place; **Missing** = not implemented. Locations are starting points,
not exhaustive.

### 2.1 User requirements and jewellery rules (BRIEF §2, §6)

| Feature | Status | Evidence / code location |
|---|---|---|
| Settings similar to 4Barcode, UI-first | Partial | `settings.js:43–57` exists, but label tools live in a separate overlay and every tool opens a top sheet |
| All 4Barcode + BarTender-class functions | Partial | See 2.2/2.3; engine exists, depth and layout are incomplete |
| Live preview always ON | Partial | ON by default and persisted (`labeldesign.js:141`, `mx_studio_live`), but still has an OFF toggle; brief/target says indicator only |
| Live preview exact paper aspect and size | **Missing** | `liveDraw()` forces `cw 220–440`, `ch 52–112` regardless of `T.w/T.h` (`143`); letterboxes inside the box |
| Full mm ruler on live preview | Missing | Rulers exist only around the editor canvas (`rulers()`, `151`); preview has none |
| Grid toggle, default OFF | Partial | Toggle exists (`gridT`, `193`), but `LD.grid:true` and `open()` forces `grid=true` (`17`, `182`); snaps step uses `T.snap` |
| Jewellery printable area clearly marked | Partial | Tail is hatched and says "Tail — Do Not Print" (`tailPaint`/`tailMarks`, `133–135`); no tinted "PRINT AREA", no real silhouette |
| Label drawn like the real label | Partial | Fold dashed + two flap borders in presets; no rounded tag outline/clip, no front/back panel model |
| Nothing ever prints on the tail | Partial | Elements are clipped to `A.w` in `paint()` (`125`), but the guard is implicit; see §3.5 for bypasses |
| Upper sections (labels home, New label) keep design | Partial | Both are functional; New Label has no rows/background/tail editor, and all forms share the top sheet |
| No bottom menu bar / login / receipt printing | Have | Editor covers nav (`#ld` z48); no login; receipt path separate |
| Tutorial YouTube placeholders | Missing | No Help screen or embed placeholder |

### 2.2 4Barcode reference (BRIEF §3)

| Feature | Status | Evidence / code location |
|---|---|---|
| Home shortcuts: Templates, Tutorials, History, PDF Printing, Pictures Printing | Partial | Templates/My Labels/Auto/Item labels (`V.labels`, `485`); no Tutorials/PDF/Pictures shortcuts |
| Local Templates 2-column grid (thumb, name, size, three-dot menu) | Partial | 2-col above 560px, 1-col on phone (`pos.css:617–618`); thumb/name/size; inline Edit/Copy/Delete buttons, no three-dot/folders |
| Templates search by name | Missing | No search input; only category chips (`491`) |
| Size-range filter sheet | Missing | No size filter |
| Left category rail | Partial | Horizontal chips (`LAND_CATS`, `491`); not a rail |
| My templates folders / New Folder / cloud folder | Missing | Flat `DB.d.labels` list; no folder field/UI |
| Template details page (preview, size, gap, direction, paper, delete/edit/print) | Partial | Card shows size/items; print runs via `printSheet`; no details sheet |
| Delete confirmation | Have | `LD.rm` uses `Dlg.confirm` (`506`) |
| New label: name, width, height, unit, quick sizes | Have | `LD.form()` (`305`), `QSIZES` |
| Advanced: paper type gap/continuous/black mark, gap, mode, direction, tearing | Have | `form()`, `Advanced settings`, `paper/gap/mode/dir/tear` |
| More: shape, mirror | Have | `More settings` (`shape`, `mirror`) |
| More: background image | Missing | No label background field/render |
| More: label rows / multi-up | Missing | No rows/page layout; one label per job |
| More: tail/fold geometry editor | Missing | Geometry is heuristic; not editable |
| More: printer profile per label | Missing | Profile is global in Settings; label has only `mode`, `dpi` |
| Designer toolbar: size title, zoom, rotate canvas, save, settings | Partial | Title/zoom/save/settings (`185`); no canvas rotate; object rotate only (`rot`, `213`) |
| Toolbar: layout, delete, undo, redo, copy, rotate, single/multi, clear all, zoom, lock | Partial | `tb` (`184`) has Layout/Add/Layers/Undo/Redo/Copy/Rotate/Single-Multi/Align/Data/Delete; no clear-all; lock only in Layers |
| Tools: text, barcode, QR, shape, line, icon, picture, time, scan, table, border, Excel import | Partial | 11 tools (`198`); no direct Data-field/Import tiles; Excel import buried in a data source (`importData`) |
| Collapsible dock | Partial | `LD.toggle()` hides tool grid only (`190`); action bar stays |
| Save / Print | Have | `LD.save`, `printSheet` |
| Properties bottom sheet with tabs | Missing | `LD.edit()` opens the global top sheet with a flat field list (`255`) |
| Shape: 4 types, fill/empty, width/height/thickness | Partial | 3 types rect/round/ellipse + thickness/fill (`SCH.shape`, `473`) |
| Line: picker ~8 patterns, width, thickness, angle | Missing | Only `dash` Yes/No (`SCH.line`, `475`) |
| Time: format, offset, fixed/real-time | Partial | Time element format (`SCH.time`), date offset source (`srcForm`); no fixed-vs-live value |
| Text: font, B/I/U, curved text, align, size pt, word/line spacing | Partial | 3 fonts, B/I/U, align, mm size, auto-fit (`paintEl`, `99`); no curved/word/line spacing |
| Table: cell select, add/remove row/col, merge, line width, row/col sizing | Missing | Table is a textarea of tab/comma rows (`tableRows`, `100`; `SCH.table`) |
| Layout: 8 align actions + nudge | Have | `alignSheet` (`219`) 6 align + 2 distribute; nudge in selection bar |
| Scan code: camera or gallery | Partial | Camera via `BarcodeDetector`/ZXing and manual entry (`openScanner`, `barcode.js`); no gallery decode |
| Icon library: 13 categories | Missing | 16 Unicode glyphs (`GLYPHS`, `6`; `icg`) |
| Picture: camera or gallery, preview, apply | Partial | File picker upload (`pick`, `206`); no camera capture, crop or threshold |
| Files: Excel/PDF import, manage/delete, 10 MB limit | Partial | CSV/XLSX import via SheetJS, 5,000-row local cap (`importData`); no PDF, no file manager, no 10 MB guard |
| Pictures printing (paper w/h, orientation, algorithm, copies) | Missing | No picture print route |
| PDF printing | Missing | No label PDF route |
| Device connection: Bluetooth list/recent/refresh/help, WiFi IP | Missing | Only the existing global thermal/native bridge; no device UI in Studio |
| Print settings: machine type, paper, gap, tearing, mode | Partial | Label fields + global scanner profile (`print.js:247`); no machine picker |
| History | Partial | `PrintQueue` history (30 jobs, reprint, `print.js:335`); not a file/history screen like 4Barcode |
| Settings: fonts, unit, clear cache, 203/300 dpi, permissions, reconnect, compression | Partial | Unit/DPI/snap in Settings; printer profile has DPI/speed/density; no fonts/cache/permissions/reconnect/compression |
| Help Center: tutorials, manuals, FAQ | Missing | No Help route/sheet |

### 2.3 BarTender-class targets (BRIEF §4)

| Feature | Status | Evidence / code location |
|---|---|---|
| Text: multi-style, wrap, shrink-to-fit, fixed/auto size | Partial | Wrap + shrink loop + B/I/U (`paintEl`, `99`); one style per object, no rich spans/fixed-vs-auto distinction |
| Barcodes: many 1D/2D with options | Partial | 11 symbologies (`SYMS`, `barcode.js:15`); some options (set, bearer, human text); missing UPC-A/E, Code93, MSI, Aztec, ratio/quiet-zone controls |
| Picture: embedded and data-driven | Partial/Missing | Embedded upload (`pick`); no data-bound image |
| Line, rectangle, rounded, ellipse, table | Partial | All exist; line patterns limited; table is text rows |
| Data: named sources (manual, Excel/CSV, Items DB) | Partial | Products/customers/suppliers/import (`dataRows`, `78`); no named source registry |
| Field mapping | Partial | `field` source joins fields (`fieldVal`, `57`); no mapping table/expression builder |
| Record navigator in preview (prev/next) | Missing | Print dialog selects one item or "all rows"; no record stepper/preview |
| Substrings and transforms (case, pad, replace) | Missing | Only trim modes (`trimVal`, `58`); no case/pad/replace |
| Counters/serialization numeric/alpha/hex, step, prefix/suffix | Partial | Numeric counter with step/length/fill/direction/min/max (`counterNext`, `72`); no alpha/hex/prefix/suffix |
| Date/time formats with offsets | Have | `fmtDate`, `DTFMT`, offset source |
| Conditional visibility (hide when field empty) | Missing | No `visibleIf`/rule model |
| Print-time prompts | Have | `input` source with min/max; print Sheet asks (`printSheet`, `433`) |
| Print dialog: copies, identical vs serial, record range, skip labels, multi-up | Partial | Copies + batch-all rows (`doPrint`, `461`); no serial copies/range/skip/multi-up |
| Layout: rulers, draggable guides, snap grid/objects/edges, align/distribute, group, z-order, lock, hide, layers, copy style, undo/redo | Partial | Rulers, grid snap, align/distribute, z, lock, layers, undo/redo; no draggable guides/object-edge snap/group/hide/copy-style |
| Printer: speed, darkness, X/Y offset, stock, per-roll profiles, pixel-accurate preview, test, history/reprint | Partial | Global speed/density/offset/sensor + per-size calibration + test print + queue history; no per-roll profiles or pixel-accurate preview |
| Library: categories, versions, plan permissions (admin/operator) | Partial | Categories, admin template store, paid gating; no versions/operator roles |

### 2.4 Target designer layout, print and performance (BRIEF §5–§7)

| Feature | Status | Evidence / code location |
|---|---|---|
| Top bar 48px: back 40, title, zoom −/%/+, Fit, Live, Grid, Settings | Partial | `ldt` (`185`) has back/title/−/%/+/Live/Grid/Snap/Settings; no Fit; height ≥44 + padding, not 48 |
| Live strip exact `aspect-ratio: W/H`, max-height 96, top/left rulers | Missing | Fixed 52–112px box (`143`), no aspect/rulers |
| "1:1 actual size" toggle + credit-card calibration | Missing | No screen-DPI calibration |
| Canvas fits width (12px margin), no dead space | Partial | `fit()` subtracts 64px and enforces `min 1.2×` (`160`); tall/large labels overflow, small ones float |
| Pinch zoom / two-finger pan | Have | `down/move` `pinch` (`232–249`) |
| Selected object auto-panned above the sheet | Missing | No auto-pan |
| Bottom context row 40, scroll with fade, nothing clipped | Partial | `ldtb` 11×68px scroll, no fade/arrow (`pos.css:346`); "Single" is visibly clipped at 360 |
| Tool row 56, tile 56×52, horizontal strip, 13 tools | Missing | 5/6-column grid, 3 rows, 11 tools (`pos.css:347`, `874`); ~200px tall |
| Properties sheet peek 64 / half 42vh / full 78vh, tabs 34 | Missing | Global top sheet, flat form, no heights/tabs |
| Action bar 48: Save, Print, Auto, dock collapse | Have | `ldb` (`187`), ~70px with safe area |
| All modals/sheets from bottom, chips never wrap | Missing | Global `#sheet` is top-anchored full-height (`pos.css:96`); `.ldchips` wraps (`350`) |
| On-canvas move/resize/rotate handles, multi-select, smart guides | Partial | 8 resize handles + multi-select (`handles`, `down/move`); no rotate handle; ruler guide lines, no draggable smart guides |
| Real label silhouette, PRINT AREA tint, fold, hatch, front/back panels | Partial | Tail hatch + dashed fold + two preset borders; no silhouette/print tint/"PRINT AREA"/panel model |
| Objects cannot enter tail; snap back + message | Missing | No clamp in `addEl`/`move`/`apply` (`208`, `246`, `267`) |
| Print renderer always clips tail to white | Partial | `paint()` clip only (`125`); transform-after-clip and legacy paths are holes (§3.5) |
| 203 dpi tail-white pixel test | Missing | No test/assert |
| Lazy-load Studio code | Missing | Eager `index.html:45` |
| Drag without full rebuild (rAF, redraw changed only) | Missing | `move()` calls `draw()` on every pointermove; `draw()` resets canvas + paints all + rulers + live preview |
| Thumbnails generated once + IndexedDB + skeletons | Missing | `AFTER.labels` regenerates every bitmap on every render (`501`); no IndexedDB; empty `<img>` |
| Virtualize long lists; lazy SVG sprite | Missing | `DB.d.labels.map` / presets map all; icons are a JS object, not a sprite (`icons.js`) |
| Warn before adding a big library/font | Have | Libraries load on demand with a toast (`loadLib`, `barcode.js:5`); no new library is needed for the current scope |

---

## 3. Root causes (why it looks and behaves wrong)

### 3.1 Live preview is a fixed white box, not the label

`liveDraw()` (`labeldesign.js:143`) sets:

```
cw = clamp(220, 440, box.clientWidth - 24)
ch = clamp(52, 112, round(cw * 0.3))
canvas element = cw × ch
scale = min(cw / cropW, ch / cropH)
```

The strip's height is unrelated to `T.w/T.h`. At 360 px, `cw≈312`, `ch≈94` for every size:

- 100×15 → scale `min(3.12, 6.27) = 3.12` → label 312×47 in a 312×94 box: **47 px of white
  letterbox above and below**.
- 50×25 → scale `min(6.24, 3.76) = 3.76` → label 188×94 in the box: **124 px of white
  letterbox left and right**.

So the preview looks like "one fixed-size white box" and never shows the paper aspect.
There is no mm ruler in the strip. When an object is selected, `liveDraw()` additionally
crops to its bbox (`gb`) instead of showing the whole label, so the strip appears zoomed and
disagrees with the canvas. The canvas uses `fit()` (`160`) with a different scale and a
`min 1.2×` rule, so the two never share a fit contract.

### 3.2 Dead space: the chrome wins, the canvas loses

`#ld` is a fixed flex column (`pos.css:343`). At 360×640 the fixed blocks are roughly:

| Block | Approx height |
|---|---:|
| Top bar `.ldt` | 60 |
| Live strip `.ldlive` (header + canvas + padding) | 120–150 |
| Context strip `.ldtb` | ~60 |
| Info line `.ldinfo` | 31 |
| Tool grid `.ldtools` (5/6 columns → 3 rows) | 190–220 |
| Action bar `.ldb` | ~70 |
| **Total before canvas** | **~530–590** |

The remaining `.ldc` is 50–110 px, and `fit()` subtracts another 64 px
(`aw=a.clientWidth-64`, `ah=a.clientHeight-64`) and forces `k0≥1.2`. A 100×15 label is
therefore drawn ~120×18 px inside a large dark area. That is the "large dead space above and
below the canvas" in the brief. `k0` is computed once at open/resize, not on orientation or
keyboard change.

The context strip is 11 buttons × 68 px = 748 px in a 360 px viewport
(`pos.css:346`); it scrolls but has no fade, arrow or scroll hint, so "Single" is cut off.
The tool grid was changed in v11 from a capped grid to `max-height:none; overflow:visible`
(`pos.css:874`), so it can never scroll and always consumes its full 3-row height. The
target is a 56 px horizontal strip (`BRIEF §5`).

### 3.3 Every tool form is a full-screen top sheet

`openSheet()` is shared (`core.js:30`). Base CSS is a bottom sheet
(`style.css:102`), but `pos.css:96` overrides it app-wide:

```
#sheet{ top:0; bottom:auto; border-radius:0 0 28px 28px;
        padding-top: calc(16px + safe-area);
        max-height: calc(100dvh - 6px); transform: translateY(-112%); }
```

Every label form (`newSheet`, `setSheet`, `edit`, `srcSheet`, `layers`, `alignSheet`,
`printSheet`, `autoSheet`, `upgradeSheet`, calibration wizard) therefore opens from the top
at almost full screen. There are 13 `openSheet(` calls in `labeldesign.js`. There is no
peek/half/full state, no tabs, and the close button sits at the top right
(`pos.css:98`). That is the "every tool opens a full-screen form" complaint. This is a
**global** sheet, so a Label Studio fix must be scoped (e.g. a `.ldsheet` modifier) and must
not change other screens' sheets.

### 3.4 Tail can still print — the clip is implicit, not enforced

The only tail clip is in `paint()` (`labeldesign.js:125`). It is correct for the normal
editor/preview/bitmap path, but it is not a model invariant:

1. **No editor clamp.** `addEl`, `move`, `resize` and `apply` allow `x` / `x+w` beyond
   `A.w`. The object is silently hidden by the clip. If the label is later resized to a
   non-jewellery size, `read()` sets `T.rattail = geomFor(...) = null` (`318`), the clip
   disappears, and the hidden object prints.
2. **Stale geometry wins.** `area()` prefers `T.rattail` over `geomFor()` (`45`). A saved
   admin/cloud template with old or wrong `printW/fold/tail` keeps that geometry even if the
   size no longer matches.
3. **Transform after clip.** `bitmap()` mirrors (`translate/scale`) and rotates the finished
   canvas (`450–452`). For `mirror:true` or `dir:180/270`, content clipped to the left
   print area is mapped to the right side of the physical tag — i.e. onto the tail. The
   editor never shows `mirror`/`dir`, so this is invisible until print.
4. **Geometry only for 7 sizes.** A custom 100×15 created through the legacy quick-label
   path (`Label` in `barcode.js`) or a label with `rattail:null` has no tail concept and
   prints the full width.
5. **No pixel test.** Nothing asserts that `x ≥ printW` is white at 203 dpi. `shape` is also
   editor-only: a rounded/ellipse label prints as a rectangle because `bitmap()` does not
   apply the shape clip.

Therefore the brief's "print-time clipping is not guaranteed" is accurate: it works in the
common path, but it is one transform or one size change away from leaking.

### 3.5 Preview and print are different renderers

- Editor: grid + tail marks + shape clip, no `dir`/`mirror`.
- Live preview: no grid/marks/shape, no `dir`/`mirror`, optionally cropped to selection.
- Print-sheet preview: no shape, no `dir`/`mirror`.
- Raster print: `mirror`, then `dir`, no shape clip.

So a user can see one thing in the editor and another on paper, especially after changing
direction, mirror or shape. This is the deeper cause behind "with objects present the preview
looks zoomed or different from the canvas" and "jewellery label does not look like the real
label".

### 3.6 Performance is structural, not a micro-optimisation

- Studio JS is eager (see §1.1).
- `draw()` is called on every pointer move (`move`, `labeldesign.js:246`) with no
  `requestAnimationFrame`; it resets both canvas dimensions, repaints every element, then
  repaints both rulers and the live preview.
- Thumbnails are regenerated on every labels render, sequentially, with no cache/skeleton
  (`AFTER.labels`, `501`).
- My Labels/admin lists are fully rendered; no virtualisation.
- Print jobs are base64 in localStorage; see §4.4.

---

## 4. Performance numbers

### 4.1 Bundle and parse

| Metric | Value |
|---|---:|
| Eager local scripts | 26 files, 628,554 B raw / 199,365 B gzip |
| Label Studio eager share | 123,924 B raw / 41,574 B gzip |
| `labeldesign.js` parse (Node on this device) | 8.58 ms |
| `barcode.js` parse | 2.81 ms |
| `print.js` parse (whole file, shared) | 4.16 ms |

Parse is indicative only; no phone runtime profile was taken in this docs-only phase. The
real open cost is DOM construction plus sequential thumbnail rendering (§4.2).

### 4.2 Thumbnails

- Built-in presets: 11 (7 jewellery + garment + retail + 2 shipping).
- `AFTER.labels` loops all presets and all saved labels, calls `LD.bitmap(...,100 dpi)`,
  then `toDataURL('image/png')`, sequentially (`labeldesign.js:501–503`).
- At 100 dpi the 11 preset thumbnails alone are **574,529 canvas pixels**:
  - 100×150 = 232,854 px
  - 100×100 = 155,236 px
  - 50×50 = 38,809 px
  - the seven jewellery sizes ≈ 127,000 px total
- One 100×150 saved-label thumbnail is 232,854 px; every render regenerates it.
- There is **no IndexedDB, no image cache, no skeleton**. `mx_ltpl` caches only the remote
  template JSON (`labeldesign.js:509`), not thumbnails.
- Auto-generate renders 6 more canvases at 140 dpi (`autoThumbs`, `414`).

### 4.3 Drag / long lists

- One pointermove = `draw()`: canvas reallocation + full element paint + two ruler canvases
  + full live-preview paint. No rAF, no dirty rectangles.
- My Labels and admin lists are not virtualised; a 100-label library renders 100 cards and
  100 bitmaps on every visit.

### 4.4 Print and queue storage

At 203 dpi, bit-packed sizes (before base64):

| Label | Canvas | 1-bit job | Base64 (approx) |
|---|---:|---:|---:|
| 100×15 | 799×120 | 12,000 B | 16,000 B |
| 50×25 | 400×200 | 10,000 B | 13,333 B |
| 100×100 | 799×799 | 79,900 B | 106,533 B |
| 100×150 | 799×1199 | 119,900 B | 159,866 B |

At 300 dpi, 100×150 is ~262,256 B bit-packed / ~349,674 B base64. `PrintQueue` keeps up to
40 jobs and 30 history entries, each storing the full base64 bytes
(`print.js:335–360`). A few large 300 dpi jobs can exceed a typical 5 MB localStorage quota;
`writeArr` silently halves the retained list (`print.js:339`), and the history is not
trimmed by byte size. This is also why printing a batch can feel slow: every copy is
rendered, thresholded and base64-encoded on the UI thread.

### 4.5 Import / template caches

- `mx_studio_import_v1` is capped at 5,000 rows (`labeldesign.js:23`); a full import is a
  large synchronous JSON stringify/parse on the main thread.
- `CloudPrefs` caps the label template sync at 700 KB (`cloud.js:83`); when exceeded it
  drops settings first, then halves `labelTemplates` (`cloud.js:102–104`). Image elements
  stored as data URLs can trigger this silently.

---

## 5. Data compatibility risks

**Rule:** keep `w`, `h`, `els`, `dir`, `mode`, `cat`, `rattail` names; add fields only;
normalise on load; never rewrite a saved label destructively.

| Risk | Detail | Mitigation for later steps |
|---|---|---|
| No schema version | `newT()` has no `v`; `LD.open()` deep-copies whatever is in `DB.d.labels` (`182`). Old labels can lack `unit`, `snap`, `rattail`, `cat`, or `els`. | Add an idempotent `LD.normLabel(T)` with defaults; never rename/delete existing fields. |
| Undo/redo whitelist | `snapshot()` (`163`) stores only a fixed subset of label fields. Any new label-level field (background, rows, folders, profile, visibility) will not be restored by undo. | Extend `snapshot()`/`restore()` together, with a test that undo restores the new field. |
| Stored geometry override | `area()` trusts `T.rattail` even when `w/h` changed (`45`). | Keep legacy values if present, but mark them and recompute only on explicit size change with owner-approved values. |
| Whole-object save | `LD.save()` replaces the array element (`323`); no merge/defaults. | Normalise before save; do not drop unknown fields from imported/admin templates. |
| Cloud last-write-wins | `CloudPrefs.applyRemote` replaces `DB.d.labels` wholesale (`cloud.js:119`). Older remote data can overwrite newer local edits. | Version/merge later, or at least compare timestamps; do not change sync in 22A–22N. |
| 700 KB sync cap | `CloudPrefs` halves templates when over budget (`cloud.js:102–104`). Data-URL images are the usual cause. | Move label images to IndexedDB with a text token in the label; keep old data-URL labels readable. |
| Backup strips images | `backup.js:4` maps image `src` to `''` in the backup. Restored image labels lose their pictures. | Document; later store images separately or keep a compact thumbnail. |
| Shared `mx_studio_v1` | Both `labeldesign.js` (`20–21`) and `docstudio.js` (`34–65`) read/write the same key. DocStudio caches `_s`, so a label counter write after DocStudio loaded can be overwritten on the next invoice save. | Keep the key; namespace new label data (e.g. additive `label` sub-object) with a legacy read fallback; coordinate with DocStudio in a later step. |
| Counter identity | Counter state key is `labelId:elementId` (`69`). Copy/duplicate gives new IDs, so counters restart; state is local-only. | Keep behaviour for compatibility; document; optional later "continue counter" field. |
| Imports not backed up | `mx_studio_import_v1` is not in `backup.js`. | Keep; warn in Help; consider IndexedDB later. |
| Admin template schema | `labelTemplates` docs may be older than the local build; `LT.print` puts them straight into `LD.T` (`515`). | Normalise every template on load (`LT.load`); never assume fields. |

---

## 6. Shared code (billing and other modules)

| Shared code | Used by Label Studio | Used elsewhere | Constraint for later steps |
|---|---|---|---|
| `barcode.js` `Barcode`, `openScanner`, `Label` | Symbologies, QR, scan tool, item labels | Billing scan, UPI QR (`print.js`), stock labels, catalog | Any change must be regression-tested in billing and UPI; keep `Barcode.bars`, `qr`, `svg` signatures |
| `print.js` `LabelPrint`, `PrintQueue` | Label print, calibration, history | `Print` receipts/A4, Settings, `#printqueue` | Do not touch receipt templates; label changes additive |
| `thermal.js` `Thermal.send` | All label jobs | Receipts, queue | Do not change transport |
| `core.js` `DB`, `openSheet`, router, nav | `DB.d.labels`, sheets, `#labels` | Whole app | Sheet fix must be scoped; no route/key rename |
| `settings.js` printer profile + Studio card | Profile, calibration, paid flag | Settings | Keep section ids/help jump links |
| `cloud.js` `MexigoAccess`, `CloudPrefs`, `COLS` | Plan gating, label sync | All cloud data | Do not touch Firebase rules/config |
| `pos.css` label selectors + `#sheet` | Editor, cards, sheets | All screens | Only existing CSS variables; no global sheet regression |
| `icons.js` | Tool icons | Whole app | Add original icons only; no copied assets |

**Do not touch in this programme:** `firebase-config.js`, `firestore.rules`, `native.js`.

---

## 7. What is already good (preserve)

- mm-based canvas with devicePixelRatio-correct drawing, 8 resize handles, pinch zoom,
  layers, z-order, lock, undo/redo, align/distribute inside the printable area.
- 11 variable-data source types, print-time input form, counters, date offsets, field links,
  math, check digits, read-and-print.
- 11 symbologies with offline fallbacks; QR/DataMatrix/PDF417 via cached `bwip-js`.
- TSPL/ZPL/CPCL/ESC-POS encoders, per-size calibration, print queue/history, system print.
- Rat-tail hatch/fold drawing and printable-area clipping in the common path.
- Admin shared template store with Free/Paid and assignment.
- Backward-compatible storage names and additive sync.

The upgrade should keep these engines and replace the **shell, preview contract, sheet UX,
tail invariant and performance plumbing** around them.
