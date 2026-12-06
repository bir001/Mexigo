# Mexigo Label Studio — Brief and Draft Plan

Version: draft 1 (6 Dec 2026). Phone-first, 360px wide, CSS px. All app text in English.
This file is the reference for every Label Studio step. OpenCode writes the detailed
`LABEL_AUDIT.md` and `LABEL_STUDIO_PLAN.md` from it in Phase 0 (docs only).

## 0. How we work
- One sub-step at a time, each small enough for one OpenCode run.
- Every step: read this brief + plan, investigate first, small edits, `node --check`,
  `sw.js` CACHE +1, `git add -A`, commit, push, then a max 5 line summary and a phone test checklist.
- Old saved labels must always open and print the same (backward compatible schema; migrate on load, never destroy).
- Do not touch: `firebase-config.js`, `firestore.rules`, `native.js`.
- Only existing CSS variables (`--bg --sf --ink --mut --ln --b --b2 --ok --bad --gold --grad --sh`).
- Never copy another software's code, assets or templates. Feature-level ideas only.
- Warn before any big download (fonts, libraries, icon packs).

## 1. What my Label Studio looks like today (from screenshots, dark theme)
- Labels home ("Pro Label Studio"): Create Blank Label, Browse Pro Templates, Auto-Generate Designs,
  My Labels, Item stock labels. Cards are oversized. The My Labels card shows a tiny preview inside a
  huge white block (about 540px tall).
- New label sheet: name, category, mm/inch, width/height, quick sizes (100x15, 100x12, 92x15, 92x12,
  90x15, 90x12, 63x11, 50x50, 50x25, 38x25), snap to grid, 203 dpi, Advanced (paper type, gap, print mode
  Auto ESC/POS | TSPL | ZPL, direction, tearing, flip black/white), More (label shape, mirror).
  Missing: label rows (multi-up), background image, tail/fold geometry editor, printer profile.
- Designer problems:
  - "LIVE PREVIEW ON" is one fixed-size white box. It is the same size for 100x15 and 50x25, so the
    aspect is wrong and there is no ruler. With objects present the preview looks zoomed or different
    from the canvas.
  - Large dead dark space above and below the canvas.
  - Context toolbar is clipped ("Single" is cut off).
  - Tools are a 5x3 grid of big tiles (about 430px tall): Text, Barcode, QR, Table, Shape, Line, Icon,
    Picture, Time, Scan Code, Border.
  - Every tool opens a full-screen form (X, Y, W, H, Rotate dropdown) instead of editing on the canvas.
  - Align sheet opens from the top and "Center H" wraps onto two lines.
  - Icon tool has only 16 glyphs. Line tool has only thickness and dashed yes/no. Table is a text area
    with `{field}` chips (`{name} {price} {code} {cat} {date} {shop} {purity} {huid} {gross} {net}
    {mrp} {ean} {order} {awb} {weight}`).
- Jewellery rat-tail (for example 100x15): fold dashed line and a hatched "Tail - Do Not Print" area on
  the canvas, but the label does not look like the real label and print-time clipping is not guaranteed.

## 2. My requirements
1. Settings are similar to 4Barcode; the real problem is the UI. Tools are in the wrong places and each
   tool has too few functions. Tools must be bigger and more powerful.
2. Include all functions of 4Barcode and also of BarTender (the number one label software).
3. Live preview always ON, drawn at exactly the selected paper aspect and size, with the full mm
   measurement scale (rulers) on it. Grid must not always be on (toggle, default OFF).
4. Jewellery label: printable area clearly marked and the label drawn like the real label. Nothing may
   ever print on the tail ("puchh") area.
5. The upper sections (labels home, New label) are fine; do not break their design unless the plan says so.
6. No bottom menu bar like 4Barcode, no login. Tutorial videos will be YouTube embeds I add later.
   No receipt printing.

## 3. 4Barcode feature reference (screen study only)
- Home: shortcuts Templates, Tutorials, History, PDF Printing, Pictures Printing; Local Templates as a
  2-column grid (thumbnail, name, size, three-dot menu).
- Templates page: search by name, size-range filter sheet, left category rail (All, Valentine's, Thanks,
  Birthday, Commerce, Food, Daily, Wedding, Festival, Congratulate, Other), cards "name (W*H)".
  Thumbnails are often blank while loading (we use skeletons instead).
- My templates: left rail Local / New Folder / cloud folder; template details page (preview + name,
  size, gap, direction, paper type + Delete / Edit / Print); delete confirmation.
- New Label: name, width, height, unit, quick sizes, Advanced (paper type gap / continuous / black mark,
  gap, print mode auto / TSC / ZPL, direction 0/90/180/270, tearing tear-off / stripping / cutting),
  More (shape rectangle / rounded / ellipse, background image, label rows (multi-up), mirror mode).
- Designer: size title, zoom, rotate canvas, save, settings; dashed guides; toolbar (layout, delete,
  undo, redo, copy, rotate, single/multi select, clear all, zoom in/out, lock); tools (text, barcode,
  QR, shape, line, icon, picture, time, scan code, table, border, Excel import); collapsible dock;
  Save / Print; properties as a bottom sheet with tabs.
- Properties: shape (4 types, fill/empty, width, height, thickness); line (picker with about 8 patterns:
  straight, dashed variants, dash-dot, dotted; width, thickness, angle); time (format, offset,
  fixed / real-time); text style (font, B U S I, curved text, align, size in pt, word spacing, line
  spacing); table (cell select, add/remove row/column, merge, line width, row height and column width
  sliders); layout (8 align actions + nudge arrows); scan code (read a barcode with camera or gallery);
  icon/logo library (13 categories such as Petroleum, General, Website, Packaging, Chemistry, Favorite,
  Mother and baby, e-commerce, Cosmetics, Alert Box, Qualification, Education); picture (camera or
  gallery, preview, apply).
- Files: Excel import and PDF import (manage/delete in selection mode, 10 MB limit). Pictures printing
  (paper width/height steppers, orientation 0/90/180/270, image algorithm 1.0/2.0, copies). PDF printing.
- Device connection: Bluetooth list + recent connections + refresh + "can't scan the device?" help;
  WiFi with IP address and Connect.
- Print settings: machine type, paper type, gap, tearing, print mode. History. Settings: fonts, unit
  mm/inch, clear cache, 203/300 dpi, permissions info, auto reconnect, compression.
- Help Center: video tutorials (create/save template, print barcode, QR, pictures, series numbers,
  import tables, vertical print, print offset, Bluetooth, web PDF), user manuals per paired printer,
  FAQ (no Bluetooth devices, connect fails, self-test page, blank print, garbled print, "success but
  the printer is silent").
- Weak points we must beat: blank thumbnails, bottom panel cutting the canvas, a two-page tool palette,
  form-style panels.
- Skip: receipt printing, login, feedback, Me tab, bottom navigation.

## 4. BarTender-class targets
(From my knowledge, exact list not verified; take what is feasible on a phone.)
- Objects: text (multi-style, wrap, shrink-to-fit, fixed or auto size), barcodes (many 1D and 2D
  symbologies with options), picture (embedded and data-driven), line, rectangle / rounded / ellipse, table.
- Data: named data sources (manual, Excel/CSV, Items DB), field mapping, record navigator in the
  preview (previous / next), substrings and transforms (case, pad, replace), counters and serialization
  (numeric / alpha / hex, step, prefix / suffix), date and time formats with offsets, conditional
  visibility (hide an object when a field is empty), print-time prompts.
- Print dialog: copies, identical vs serial copies, record range, skip labels on sheets, multi-row /
  multi-up roll layout.
- Layout: rulers, draggable guides, snap to grid / objects / edges, align and distribute, group,
  z-order, lock, hide, layers panel, copy-paste style, undo/redo history.
- Printer: speed, darkness, offset X/Y, stock type (gap / black mark / continuous), printer profiles
  per roll size, pixel-accurate print preview, test print, print history with reprint.
- Library: template library with categories and versions; plan-wise permissions (admin vs operator) —
  mark for a later phase.

## 5. Target designer layout (360px phone, exact sizes)
- Top bar 48px: back 40x40; title "name - WxH mm" 14px/600 with ellipsis; zoom -, %, + (32px); Fit;
  Live (always ON, indicator only); Grid toggle (default OFF); Settings.
- Live preview strip: height auto, exact label aspect (`aspect-ratio: W/H`), max-height 96px, mm
  ruler on top and left (ticks at 1 / 5 / 10 mm, 10px labels). "1:1 actual size" toggle with a one-time
  screen calibration (credit card). Preview and canvas must use one single render function so they can
  never disagree.
- Canvas area `flex:1`: label fits to width by default (12px margin), no dead space, pinch zoom and
  two-finger pan; the selected object is always kept visible above the sheet (auto-pan).
- Bottom dock (collapsible):
  - Context row 40px: Undo, Redo, Copy, Delete, Rotate, Align, Layers, Lock, Multi-select; nothing
    clipped (scroll with a fade).
  - Tool row 56px, one horizontal strip (tile 56x52, icon 20px + 10.5px label): Text, Data field,
    Barcode, QR, Line, Shape, Icon, Picture, Date/Time, Table, Border, Scan, Import.
- Properties bottom sheet when an object is selected: drag handle 36x4; heights peek 64px (type + 3
  quick controls) / half 42vh / full 78vh; tabs 34px (Content / Style / Position / Advanced);
  controls: steppers (36px, "- value +", typing allowed), sliders, colour chips (black / white / gray /
  invert), segmented controls 32px. The Position tab has X, Y, W, H (mm), rotation, lock aspect.
- Action bar 48px: Save, Print (primary), Auto (existing), dock collapse.
- All modals and sheets (Align, Icon, Line, Table, ...) open from the bottom; chips never wrap
  (short labels + icons).
- On-canvas handles (move, resize, rotate), multi-select, smart guides.

## 6. Jewellery print-area rules
- The geometry of every rat-tail size (fold, print panels, tail) is defined in one data place. The
  editor, the preview and the print renderer all use it.
- The canvas draws the real label silhouette (rounded outline), fold line dashed with "FOLD", print area
  lightly tinted with "PRINT AREA", tail with dark hatch and "TAIL - NO PRINT"; front and back panels
  are shown separately.
- Objects cannot be dropped or dragged into the tail (snap back with a short themed message). The print
  renderer always clips the tail to white.
- Test: render at 203 dpi and check that every pixel in the tail is white.

## 7. Performance rules
- Load Label Studio code only when it is opened (lazy).
- While dragging, do not rebuild the whole canvas (requestAnimationFrame, redraw only what changed).
- Generate thumbnails once and cache them (IndexedDB); skeletons instead of blank boxes.
- Virtualize long lists; lazy SVG sprite for icons.
- Tell me the size before adding any big library or font.

## 8. Non-goals
Login, bottom navigation, receipt printing, copying another software's code, assets or templates.

## 9. Suggested sub-step order (OpenCode may reorder with a reason)
| Step | Scope |
|------|-------|
| 22A | Designer shell and layout (top bar, canvas fill, dock, no dead space, nothing clipped) |
| 22B | Live preview at exact size + rulers + real-label look; grid toggle default OFF |
| 22C | Tail no-print enforcement (editor guard + print clip + test) |
| 22D | Properties bottom sheet + on-canvas handles + multi-select + guides; align sheet from the bottom |
| 22E | Text upgrade (fonts, size, styles, spacing, wrap, shrink-to-fit, data fields, formats) |
| 22F | Barcode and QR upgrade (more symbologies, human-readable text, bar width, quiet zone, EC level) |
| 22G | Shapes, lines (pattern picker), borders |
| 22H | Icon/logo library (categories, search, lazy) + picture tool (crop, threshold/dither, invert) |
| 22I | Table upgrade (cell select, add/remove, merge, sliders, data-bound cells) |
| 22J | Data sources, record navigator, batch print, serial numbers, conditional rules |
| 22K | Templates page + My Labels (category rail, search, size filter, sort, folders, details page, compact grid) |
| 22L | New Label wizard (label rows, background image, tail/fold editor, printer profile) |
| 22M | Printing: calibration, test print, print preview, history and reprint, PDF and picture printing, device connection |
| 22N | Help Center (YouTube placeholders, manuals for paired printers, FAQ) and Settings |
| 22O | Performance pass |

## 10. Regression checklist for every step
1. Open 3 old saved labels: they look the same and print the same.
2. Billing, Stock and Reports are untouched.
3. 360px width: nothing clips; last item is not hidden behind the bottom navigation.
4. Dark and light themes both readable.
