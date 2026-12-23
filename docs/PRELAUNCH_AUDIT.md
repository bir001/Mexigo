# Pre-launch audit (Step 2, read-only)

Date: 2026-12-22
Scope: static, read-only review of app source for billing, print, offline then sync, logout safety, backup/restore, login/reset, Hindi/Hinglish text, broken links/placeholders, and new-domain path handling. No code changes were made.

Protected files `firebase-config.js`, `firestore.rules`, and `native.js` were NOT opened. Server-side rule enforcement and live placeholder values therefore remain unverified.

## MUST FIX (data loss, security, billing broken)

1. **Logout can lose local business data, leak data across accounts, and fail to clear shared-device data.**
   - `cloud.js:453-456` (`logoutWipe`) deletes `mx_docs_v1`, `mx_ledger_v1`, `mx_stock_mv_v1`, `mx_studio_v1`, `mx_studio_import_v1`, and `mx_ltpl`. These keys are not in `COLS` (`cloud.js:2`) and are not synced, so the logout message's promise that data is restored on next login is false. Local-only documents, manual ledger entries, stock movement log, studio data, and label templates are permanently lost.
   - `logoutWipe` also leaves `mx_tabs` (bill/customer drafts), `mx_calc_v1`, `mx_scan_v1`, `mx_print_queue_v1`, `mx_print_history_v1`, and `mx_print_queue_paused_v1`. The next account on a shared device can see the previous user's drafts, scans, and print history.
   - `logoutNow` skips the wipe when `Cloud.sync` is false (`cloud.js:456`), leaving all data on the device after an offline or never-synced logout.
   - `cloud.js:463`: sign-out errors are ignored before reload, so the UI may reload as if logged out while the session was not actually ended. Surface the error or verify session termination before clearing/reloading.

2. **Backup/restore is unusable on synced accounts and unsafe when it does run.**
   - `backup.js:18` blocks restore whenever `Cloud.sync` is on, claiming the data is already safe in the cloud. However, the cloud backup written at `backup.js:10-14` has no restore path in the UI/code. A synced test account (Step 5) cannot restore, and a cloud backup cannot be recovered.
   - `backup.js:18-25` overwrites the database without a confirmation step or backup validation, risking silent data loss if the wrong file is chosen.
   - `backup.js:4-5` strips product images longer than 200 characters and label image `src`, and the backup omits keys such as `srseq` and studio/calibration settings. A restore can therefore lose images and settings.

3. **Billing and print totals disagree, and returns can over-refund.**
   - `billing.js:19-22` includes item discounts in the bill total, but the thermal receipt (`print.js:166`) and HTML sheet (`print.js:222`) print gross subtotal and only bill discount, omitting item discounts.
   - The A4 invoice (`print.js:272,278,288-293`) computes rows as quantity x price and calculates `a4Tax` taxable value as subtotal minus bill discount only, so item totals and tax summary do not match the bill total.
   - Sales returns (`returns.js:22-25`, plus legacy logic at `returns.js:5-9`) ignore item discounts, so the refunded amount can exceed what the customer actually paid.

4. **Cloud sync gaps can lose data and create duplicate document numbers.**
   - `COLS` (`cloud.js:2`) omits `quotes`; documents, ledger, stock log, and studio data are local-only (see item 1). They are not backed up, transferred between devices, or recoverable after clearing/reinstalling.
   - Sequence counters `seq`, `kseq`, `rseq`, `qseq`, and `srseq` are not synced (`cloud.js:203,546-550`), so two devices or offline sessions can issue duplicate bill, quote, or return numbers.
   - `CloudPrefs.build` silently truncates/drops large settings and label templates above its size limit (`cloud.js:149-152`), including large `upiQr`/`logo` values and label templates; settings can be lost without user warning.

## LATER

- **Hindi/Hinglish text:** UI text is English only; no Hinglish/Devanagari UI copy was found (`index.html:1`, `manifest.json:6`). Thermal text mode is the default (`core.js:10`) and maps non-ASCII characters to `?` (`print.js:194`), so Hindi customer/item names print as `?` unless Graphic mode is selected. Graphic mode explicitly supports Devanagari/Kannada (`print.js:198`), but including it by default or warning users needs a product decision.
- **Broken links/placeholders:** `APK_URL` is referenced at `settings.js:93` and `account.js:26`; `ADMIN_WHATSAPP` is referenced at `account.js:61` and `labeldesign.js:514`. Their definitions are in protected `firebase-config.js` and were not opened. `account.js:61` lacks the `/X{4,}/` placeholder guard used at `labeldesign.js:514`, so a missing/placeholder admin number can render a broken WhatsApp link. The APK references render directly with no placeholder check. Verify values later with permission before launch.
- **Technical setup text in UI:** `cloud.js:244-248` shows "(publish firestore.rules...)", with similar technical wording at `gdrive.js:19`, `account.js:8`, `settings.js:98`, and `admin.js:118`. Should be reviewed for simple-English user-facing copy.
- **Login/reset/offline behavior:** password reset uses a generic response and cooldown (`cloud.js:368-396`), password change re-authenticates (`cloud.js:401-419`), and offline writes retry on the online event (`cloud.js:566-573`). The Step 1 first-sync guard is present in code (`cloud.js:204-212,503-534`), but Step 1 remains `[ ]` at USER TEST in `docs/LAUNCH_WEEK.md` and was not tested here.
- **Plan/access gating:** client-side checks read cached localStorage (`cloud.js:12-20,61-71`). Server enforcement cannot be confirmed because `firestore.rules` was not opened.
- **UPI static QR amount label:** fallback static QR paths still print a fixed amount label (`print.js:253`, `billing.js:356`); confirm the QR actually encodes the amount or adjust the wording.
- **Printer fallback/paper handling:** thermal failure falls back to the system print dialog (`print.js:241`), and paper-setting handling uses a temporary timer (`print.js:184-187`); test on real phones/printers in Step 5.
- **Local ledger/party references:** manual ledger/store entries are local-only (`ledger.js:1-5`), and deleting a party leaves bills referencing the removed `custId` (`people.js:194-196`); review display/export behavior after deletion.
- **New-domain/absolute paths:** app paths checked are relative, including `index.html:3,40,45`, `manifest.json:2,7-8,20,32,42,52`, service-worker registration (`pwa.js:18-20`), cached assets and fallback (`sw.js:2,11,25`), and A4 preview CSS URL handling using `document.baseURI` (`docstudio.js:171-174`). No hardcoded `/Mexigo/` was found in app files. External CDN/font URLs are absolute by design. Full verification at both `/` and `/Mexigo/` belongs to Step 4.

## Audit notes

- Step 2 is documentation-only; no application code was changed.
- `firebase-config.js`, `firestore.rules`, and `native.js` were not opened or modified.
- The audit is static; live printer, phone offline/reconnect, and backup/restore behavior still require the Step 5 manual test.
