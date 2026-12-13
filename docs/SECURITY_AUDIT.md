# Mexigo — Read-Only Security & Launch-Readiness Audit

**Date:** 2026-12-14
**Scope:** static review of the shipped web app (no code changes made). Files read: `docs/LAUNCH_PLAN.md` (§12–13), `firebase-config.js`, `firestore.rules`, `sw.js`, `index.html`, `cloud.js`, `account.js`, `admin.js`, `people.js`, `print.js`, `settings.js`, `labeldesign.js`, `docstudio.js`, `pwa.js`, `gdrive.js`, `native.js`, `billing.js`, `stock.js`.
**Method:** read-only `grep`/`git grep`, `git log`, `git status`. No build, no emulator, no live Firebase project was touched.

**No secret value is reproduced in this document.** Where a finding refers to a credential or personal identifier, only `file:line` and the *type* of risk are given.

**Baseline:** working tree was clean at audit time (`git status --short` returned nothing). HEAD at start: `ba78d20 docs: launch plan`.

---

## 0. Quick verdict

The code is more careful than a typical PWA of this size: there is a central `esc()` helper (`core.js:3`), Firestore rules already block self-upgrades of plan/access, and branch data is scoped per-uid. The gaps are **launch-blocking in three areas**:

1. **No App Check and no CSP** → the public Firebase web config and the DOM are both open to scripted abuse.
2. **Logout and the service worker leave sensitive data on the device** (localStorage + Cache Storage survive `signOut()`).
3. **Plan/limit enforcement is client-side**, while the rules enforce only "subscription live", not plan tier or device/branch counts.

Tally: **5 High, 9 Medium, 7 Low** (21 findings).

---

## 1. Secrets, keys and placeholders

| Severity | Location | Finding |
|---|---|---|
| **Low** | `firebase-config.js:4` | `FIREBASE_CONFIG` is all empty strings; no API key, project id or app id is committed. Good. |
| **Low** | `firebase-config.js:5` | `ADMIN_WHATSAPP` is a literal placeholder (`91XXXXXXXXXX`), not a real number. `labeldesign.js:514` already guards against the `XXXX` form, but `account.js:52` does **not** — it will build a broken `wa.me` link at launch. |
| **Low** | `firebase-config.js:6` | `APK_URL` is empty. `account.js:25` injects it raw into a `location.href` onclick; empty value is harmless now but the whole "Download Android app" row is dead until set. |
| **Low** | `firebase-config.js:8` | `GOOGLE_CLIENT_ID` empty. `gdrive.js:3-6` and `admin.js:97-99` throw a clear error until it is set. No secret leak: a Google **web** client id is public by design. |
| **Low** | repo root | **There is no `.gitignore` at all.** No `.env`/key file is currently tracked, but the first developer who drops a service-account JSON or `.env` in the repo will commit it. Add a `.gitignore` before private beta. |
| **Low** | `admin.js:97-99`, `gdrive.js:3-6` | OAuth access tokens are held in a JS object (`GA.tok`, `GApi.tok`) and sent as `Authorization: Bearer` — expected for implicit/token flow, but the token is readable by any XSS on the page (see §4/§7). No refresh token is stored; acceptable. |

No hard-coded private key, bearer token, admin password or email address was found in the tracked tree. `git ls-files` shows no `.env`/`secret`/`credential` file.

---

## 2. Firebase / Firestore rules

Rules file: `firestore.rules` (only 59 lines; default deny applies to unmatched paths).

### Collection-by-collection

| Path | Read | Write | Verdict |
|---|---|---|---|
| `admins/{uid}` (`:10`) | self only | **false** (console only) | Correct. |
| `plans/{id}` (`:13`) | **public** (`if true`) | admin only | Intended (pricing page). Minor: unauthenticated scraping is possible. |
| `users/{uid}` (`:15`) | self or admin | create = trial-only, update = whitelisted fields | Good. `plan`, `status`, `accessUntil`, `trialEnds`, `planEnds` are **not** in the update whitelist (`:32-36`), so a user genuinely cannot self-upgrade. |
| `users/{uid}/br/{branch}/rec/{rec}` (`:40`) | self **and** subscription live | same | No cross-user access. **No plan-tier, branch-count or record-count limit.** |
| `users/{uid}/backups/{b}` (`:43`) | self or admin | self + live | **No size/field validation** → cost/quota abuse. |
| `labelTemplates/{id}` (`:47`) | admin, or member when `assign=='all'` or uid in `users[]` | admin only | Correct. Note: `request.auth.uid in resource.data.users` throws (→ deny) if the field is missing; fails closed, fine. |
| `requests/{id}` (`:52`) | admin, or own request | create own + `status=='pending'`, update admin only, delete false | **`planId`, `planName` and `price` are not validated** — a user can submit any price/plan text that the admin UI will display and may act on. |

### Findings

| Severity | Location | Risk | Fix |
|---|---|---|---|
| **Medium** | `firestore.rules:43` | `backups` accepts arbitrary document size/content while the subscription is live. 1 MB per doc × unlimited docs = storage and egress abuse, and a place to hide arbitrary data. | Cap with `request.resource.data.size()`, whitelist keys, and limit `backups` count per user (or move archives to Storage with quotas). |
| **Medium** | `firestore.rules:40` | Branch/device/record limits exist only in `plans[].limits` on the client (`account.js:20-22`, `cloud.js:58-73`). A user can create unlimited `br/*/rec/*` documents; a "1 branch / 1 device" plan is not enforced server-side. | Add a `branchCount`/`deviceCount` field to `users/{uid}`, maintain it server-side (Cloud Function or rules counting), and gate `br` creation. |
| **Medium** | `firestore.rules:52-54` | `requests` create validates only `uid` and `status`. `price`, `planId`, `planName` are attacker-controlled. The admin sheet (`admin.js`) renders these and the payment flow trusts them. | Validate `planId in ['starter','pro','business']` and that `price` equals the `plans/{planId}` figure via `get()`. |
| **Medium** | `firestore.rules:32-36` | The update whitelist includes `settings`, `calibration`, `labelTemplates`, `branches` with **no size or schema limit**. One doc can hold ~1 MB of attacker-chosen JSON, including HTML/SVG strings that later flow into label/print rendering. | Add field-size limits (`request.resource.data.settings.size() < 100000`) and validate `branches` as a list of maps with a max length. |
| **Low** | `firestore.rules:7` | `live(uid)` performs a `get()` on **every** `br` read/write. Firestore bills rules `get()` as document reads and adds latency; a sync burst multiplies reads. | Cache the entitlement on the record path or use custom claims / a server-maintained `live` flag, and check `request.auth.token` instead of a document read. |
| **Low** | `firestore.rules:59` | No explicit catch-all `match /{document=**} { allow read, write: if false; }`. Default deny applies today, but any future `match` typo silently changes reachability. | Add the explicit deny block at the end. |
| **Low** | `firestore.rules:13` | `plans` is world-readable. Fine for pricing, but plan feature flags are also the source of truth the client trusts for gating. | Keep public read; do not put non-public flags in `plans`. |

**Answer to "can user A read/write user B's data?"** — Not through these rules. Every business path is nested under `users/{uid}` and gated by `me(uid)`; `backups` allows admin read only. The realistic exposure is **cost/quota abuse and data-shape abuse inside one's own namespace**, not cross-tenant access.

**Answer to "plan/limit/admin checks client-side or in rules?"** — Mixed:
- *Plan upgrade* is server-enforced (rules whitelist) — good.
- *"Is the subscription live"* is server-enforced via `live()` — good.
- *Which tier / what feature / how many devices / how many branches* is **client-only** (`cloud.js:58-73`, `MexigoAccess.*`, `account.js:20`). See H4.

---

## 3. Authentication, sessions, logout

| Severity | Location | Finding / risk |
|---|---|---|
| **High** | `cloud.js:199` | `logoutNow()` clears only `mx_prof`, `mx_sub`, `mx_branch`, `mx_access_v1`, `mx_prefs_v1`. It **leaves** `mx_docs_v1`, `mx_ledger_v1`, `mx_stock_mv_v1`, `mx_studio_v1`, `mx_studio_import_v1`, `mx_scan_v1`, `mx_calc_v1`, `mx_ltpl`, `mx_label_cal_v1`, `mx_plans`, `mx_pending`. On a shared shop phone, the next person (or a thief) can open the app offline and read the previous shop's bills, customers, phones, GSTIN and label data. The UI even promises "You stay signed in on this device until you log out" (`account.js:28`). |
| **Medium** | `cloud.js:158` | `setPersistence(LOCAL)` keeps the Firebase session indefinitely in IndexedDB on the origin. There is no idle timeout, no "remember me" choice, and no re-auth for sensitive actions. |
| **Medium** | `cloud.js:194-197` | Password handling is delegated to Firebase: minimum 6 characters, no strength/breach check, no "current password" confirmation, and no in-app change-password screen. `err()` (`:193`) deliberately maps `user-not-found` to a message that also reveals account existence ("No account with this email") — minor account enumeration. |
| **Medium** | `admin.js:34-35` | Admin login is the same email/password form on a **publicly reachable `admin.html`**, with no MFA, no rate-limit beyond Firebase's default, and no App Check. The only gate is the `admins/{uid}` document after a successful password login. |
| **Medium** | `admin.js:30` | Admin gate is a client-side read of `admins/{uid}`; the rules correctly deny non-admins, so this is defence-in-depth only — but every admin action relies on the same Firestore rules, and there is no server-side audit log of admin changes. |
| **Low** | `cloud.js:195-196` | Signup writes name/shop/phone to `mx_pending` **before** auth, so PII sits in plaintext localStorage pre-login. It is removed after the profile is created (`:175`) but survives a failed signup. |
| **Low** | `cloud.js:171-175` | The profile document is created from the **client** (`fallback()`), with `createdAt` from auth metadata. Rules constrain plan/accessUntil, so this is acceptable, but it means a user controls `name`, `phone`, `shop` and `lead` content shown in the admin dashboard. |
| **Low** | `cloud.js:191` | Heartbeat writes `navigator.userAgent` (90 chars) and bill/item counts every 10 minutes. Minor privacy/metadata collection with no stated retention. |
| **Low** | `account.js:30` | No "delete my account / delete my data" action anywhere; only a local backup download (`:57`). GDPR/DPDP-style deletion requests must be handled manually. |

**Session/device rules:** there is no device registry and no server-side device limit. `plans[].limits.devices` is displayed (`account.js:44`) but never enforced. Two shops can share one login on ten devices and nothing stops it.

**Logout — what remains after logout:**
- Firebase Auth session: cleared (`signOut()`), but Firebase may keep a cached user record in IndexedDB.
- `localStorage`: business data + PII as listed in H1 above.
- `Cache Storage`: every cached GET response, including Firestore long-poll bodies (see H3).
- `mx_plans`: pricing, harmless.

---

## 4. XSS / HTML injection

The app has a correct escaping helper — `esc()` in `core.js:3` (and a duplicate in `admin.js:2`) escaping `& < > " '`. Most high-traffic render paths use it (`print.js:217,221,284,286`, `people.js:75,76,94-97,114`, `settings.js:15,59`, `billing.js:29`, `admin.js:68`). Remaining gaps and structural risks:

| # | Severity | Location | Risk |
|---|---|---|---|
| 1 | **High** | `sw.js:5` + all `innerHTML` sinks | No CSP anywhere (see §7). With 32 `innerHTML` uses in `labeldesign.js`, 14 in `billing.js`, 12 in `docstudio.js`, 12 in `admin.js`, 11 in `core.js`, a single missed `esc()` becomes script execution in the app origin — which can read `localStorage` (all shop data) and the OAuth bearer token. |
| 2 | **Medium** | `labeldesign.js:1109` | CSV/XLSX **column names** are joined raw: `${keys.slice(0,6).join(', ')}`. A crafted header like `<img src=x onerror=...>` in an imported CSV is rendered without escaping. |
| 3 | **Medium** | `labeldesign.js:1033-1040` | Dataset review table builds header cells from `raw[0]` (CSV header row) and dataset name from the file name. Escaping here must be verified end-to-end; the import path accepts arbitrary text up to 2 MB. |
| 4 | **Medium** | `docstudio.js:362` | `w.document.write(html)` writes a generated invoice/quote/credit-note document into a new window. That document inherits the app origin, so any un-escaped customer/item field in `dsInvHtmlFull`/`dsHtmlFor` is stored XSS with print-preview as the trigger. Row inputs are escaped (`docstudio.js:468`), but the full-document templates need the same audit. |
| 5 | **Medium** | `account.js:5` | The `arow(ic,t,sub,act,end)` helper interpolates `t` and `sub` **without** escaping; safety depends on every caller remembering `esc()`. `:21` does, `:5`/`:8` are literals, but this is a one-line-away XSS for future code. |
| 6 | **Low** | `billing.js:29` | `data-id="${p.id}"` and `onclick="addItem('${p.id}')"` place an id inside an attribute and a JS string literal. Ids are generated today, but a CSV/import that ever sets `id` would break out of the attribute. |
| 7 | **Low** | `people.js:75` | `onclick="partyOpen('${kind}','${p.id}')"` — same attribute-injection pattern; `p.name` is escaped, ids are not. |
| 8 | **Low** | `admin.js:71` | `upd('${id}', …)` and `upd('${id}',{status:'${s==='suspended'?'active':'suspended'}'}…)` build JS from Firestore document ids. Ids come from Auth uids (safe charset), but the pattern is fragile. |
| 9 | **Low** | `core.js:30` | `openSheet(h)` injects a raw HTML string by contract; safe only if every caller escapes. Same for `admin.js:5`. |
| 10 | **Low** | `print.js:323-324` | Quotation rows pass `q.cust` raw into `row()`, which *does* call `esc(sub)` — currently safe, but the safety is non-obvious and easy to lose in a refactor. |

**No `eval`, `new Function` in shipped code.** `new Function` exists only in `scripts/qa-22k5.js:12` (dev tooling, not loaded by `index.html`). `document.write` is limited to `docstudio.js:358,362` (print window).

**Why this matters more than usual:** the same origin holds unencrypted customer PII in localStorage and an OAuth token in memory. There is no CSP to blunt a one-character escaping mistake.

---

## 5. Local storage and the `app.mexigoindia.com` move

### What is stored, and how sensitive

`localStorage` (no IndexedDB use found for app data; Firebase Auth uses IndexedDB internally):

| Key | Content | Sensitivity |
|---|---|---|
| `mx_docs_v1` | Full business DB: items, customers, bills, purchases, returns, settings, UPI id, bank name/account, GSTIN | **High** (PII + financial) |
| `mx_ledger_v1` | Ledger / credit entries | High |
| `mx_stock_mv_v1` | Stock movement log | Medium |
| `mx_studio_v1`, `mx_studio_import_v1` | Label designs + imported CSV datasets (can contain customer data) | Medium |
| `mx_ltpl`, `mx_label_cal_v1`, `mx_studio_screen_v1`, `mx_studio_preview` | Templates, calibration | Low |
| `mx_prof` | name, email, phone, shop, plan, branches, stats | **Medium (PII)** |
| `mx_pending` | name, shop, phone pre-auth | Medium (PII) |
| `mx_sub`, `mx_access_v1`, `mx_plans`, `mx_branch` | Entitlement cache, branch id | Medium (tamperable) |
| `mx_scan_v1`, `mx_calc_v1`, `mx_tabs`, `mx_open`, `mx_theme`, `mx_pv`, `mx_lastbk` | UI state | Low |

Everything is plaintext, readable by any script on the origin and by anyone with the unlocked device.

### Subdomain move (`mexigoindia.com` → `app.mexigoindia.com`)

Storage and sessions are **per origin**, so the move is a forced migration, not a redirect:

1. **localStorage is lost** at the new origin. Every existing user opens an empty app unless they import a backup.
2. **Firebase Auth persistence (IndexedDB) is lost** → every user must log in again. Warn them in the move banner (LAUNCH_PLAN §8).
3. **Service worker + Cache Storage are per origin** → the new origin installs a fresh SW; old cache is abandoned (and cannot be reclaimed from the old origin once the user leaves it).
4. **Google OAuth authorized origins** must add the new subdomain, or Drive/Sheets export breaks.
5. **`manifest.json` `start_url`/`scope`** must match the new path, otherwise an installed PWA opens the old origin.
6. **Firebase Auth authorized domains** must include the new host.
7. **Existing WhatsApp/QR links and printed material** point at the old host.

**Migration plan (minimum):**
- Add an "Export backup" CTA on the old origin (already exists via `backup()`); prompt on first load.
- On the new origin, detect empty local DB + existing Firebase profile and offer "Import backup" (`backup.js`).
- Keep the old origin serving a migration page for ≥ 60 days; do not delete its SW abruptly (let it keep serving so users can still export).
- Re-login is unavoidable — make it explicit in the banner.

---

## 6. Service worker

`sw.js` is 5 lines; scope is the origin root.

| Severity | Location | Finding |
|---|---|---|
| **High** | `sw.js:5` | The fetch handler caches **every** successful GET — including `firestore.googleapis.com` long-polling responses, Google API responses and OAuth-related GETs. Firestore bodies contain customer/bill data. Cache Storage is **not cleared on logout**, so a second user on the same device can potentially read cached responses (and DevTools/any XSS can enumerate them). |
| **Medium** | `sw.js:3-4` | `skipWaiting()` on install + immediate `caches.delete()` of every non-current cache on activate. This means: (a) the page can run **old JS with a new SW/cache**; (b) there is **no rollback** — the previous good cache is gone the moment the new one activates; (c) a bad deploy cannot be reverted by bumping back, because the "old" files are no longer cached. |
| **Medium** | `sw.js:2` | Cache name is hand-bumped (`mexigo-v156`). Forgetting to bump ships a stale app shell forever (network-first, but offline users stay stale). There is no `version.json` check. |
| **Medium** | `pwa.js:13` | `navigator.serviceWorker.register('sw.js')` with no `updatefound`/`waiting` handling and **no update toast**, no "Refresh to update" prompt, no `controllerchange` reload guard. Users have no idea a new version exists. |
| **Low** | `sw.js:1` | 7 third-party libraries are downloaded at install and cached without SRI. If jsDelivr/gstatic is compromised or a tag is mutated, the cached copy is trusted forever. Versions are pinned in the URL (good) but not integrity-checked. |
| **Low** | `sw.js:5` | The cache is unbounded — every navigated/CDN URL is stored with no eviction or quota handling. Over months a busy shop can accumulate a large cache. |
| **Low** | `sw.js:3` | `c.addAll(F)` fails the whole install if **any** listed file 404s (e.g. a renamed asset), leaving the app with no offline shell at all. |

**What is cached:** app shell (`index.html`, all JS, CSS, icons, logos, manifest) plus the 7 CDN libs. Not cached explicitly: any JSON/data (but see the catch-all in H3).

**What a rollback needs and does not have:**
1. Keep the previous cache under a `prev-*` key for one release.
2. A `version.json` with a build id checked on load.
3. An update toast with "Reload" (`waiting.postMessage('SKIP_WAITING')` + `controllerchange` reload).
4. A kill-switch path (e.g. `sw.js` serving `self.registration.unregister()` + cache clear) that can be deployed from the CDN/host without touching the app.
5. Versioned asset URLs (or a hash in the cache name) so HTML and JS cannot mismatch.

---

## 7. Third-party code, CSP, App Check

| Severity | Location | Finding |
|---|---|---|
| **High** | `index.html` (whole head) + all inline `onclick` | **No Content-Security-Policy** — no `<meta http-equiv>` and no host header config in the repo. Combined with inline scripts (`index.html:4-15,41`), inline `onclick` throughout, and `innerHTML` rendering, there is no browser-level containment for an XSS. |
| **High** | `cloud.js:157`, repo-wide | **No Firebase App Check** (`grep` for `appCheck`/`recaptcha` → zero hits). The web API key is public by design, so any script can call Firestore/Auth directly against the project. Rules limit *what* can be done, not *how often* or *by whom at the transport level*. |
| **Medium** | `sw.js:1`, `index.html:38-39` | Five external origins are trusted at runtime: `cdn.jsdelivr.net` (5 libs), `www.gstatic.com` (Firebase), `fonts.googleapis.com`/`fonts.gstatic.com`, `accounts.google.com`, `www.googleapis.com`. None uses SRI; the SW persists them. |
| **Medium** | `index.html:38-39` | Google Fonts loads on every cold start; a third party sees user IPs/timing, and the CSS can change without a version bump. | 
| **Low** | `native.js`, `gdrive.js`, `admin.js` | Dynamic `loadLib()` injects `<script src=...>` for QR/Drive at runtime. Injected scripts run with full page privileges. |
| **Low** | `admin.js:97`, `admin.html` | Admin page loads the same CDN/Firebase stack with no separate hardening (no CSP, no framing protection). |

**CSP that is realistically achievable:** because of the inline handler architecture, a strict `script-src 'self'` will break the app today. A staged plan:
1. Add `Content-Security-Policy` in report-only mode with `default-src 'self'`, `script-src 'self' 'unsafe-inline' https://www.gstatic.com https://cdn.jsdelivr.net`, `connect-src 'self' https://*.googleapis.com https://*.firebaseio.com`, `img-src 'self' data: blob:`, `frame-ancestors 'none'`, `base-uri 'none'`, `object-src 'none'`.
2. Then remove inline `onclick` (the biggest refactor) and drop `'unsafe-inline'`.
3. Add SRI to the 7 CDN libs, or self-host them (they are already cached by the SW, so self-hosting is small).

**App Check readiness:** nothing is implemented. Minimum for beta: enable App Check in **monitor mode** with reCAPTCHA v3/Enterprise on the web app, register the debug token for local dev, then switch to enforce for Firestore + Auth before public launch. This is also the only realistic brake on the `requests`/`backups` abuse in §2.

---

## 8. Additional launch-readiness notes

| Severity | Location | Finding |
|---|---|---|
| **Medium** | `gdrive.js:21` | CSV export wraps fields in quotes but does **not** neutralise leading `=`, `+`, `-`, `@`. A customer/item name beginning with `=` becomes a formula when the shop opens the export in Excel/Sheets (formula injection, data exfiltration via `WEBSERVICE`/`HYPERLINK`). Prefix such cells with `'` or a tab. |
| **Medium** | `cloud.js:58-73` | Feature gating (`MexigoAccess.can`) reads a localStorage-cached entitlement/`plans` snapshot. A user can edit `mx_access_v1`/`mx_sub`/`mx_plans` in DevTools to unlock the paid label designer, POP and Excel import **offline**. Server rules still protect synced data, but the paid feature is free. |
| **Low** | `billing.js:343`, `settings.js:74` | UPI QR SVG is injected via `innerHTML`; it comes from the local `Barcode` library and user-entered UPI id. Low risk, but the id is not escaped in the SVG text path — verify before beta. |
| **Low** | `print.js:491`, `settings.js:120` | Print queue HTML is built from in-memory job objects; names are escaped at print time, but queue rendering should be re-checked when multi-user print is added. |
| **Low** | `index.html:7-15` | The global error banner prints raw error messages into `textContent` (safe) and splices `String(s).split('/').pop()` — file names only, safe. Good pattern. |
| **Low** | `firebase-config.js:1-3` | Comments still say "BILLORA CLOUD CONFIG" / "Billora in local-only mode" — brand inconsistency visible to anyone reading source; fix before public repo. |
| **Low** | repo root | No `SECURITY.md`, no vulnerability contact, no `robots.txt`/`security.txt`. Low effort, expected for beta. |

---

## 9. Top 5 fixes before private beta

1. **Clear device data on logout and stop caching Firestore in the SW** — `cloud.js:199` must also remove the business/PII keys (or move them behind the auth-gated DB), and `sw.js:5` must skip `firestore.googleapis.com`/`googleapis.com` and exempt API responses from the runtime cache (`request.destination`/URL allow-list). This is the highest-impact data-leak pair.
2. **Enable App Check (monitor → enforce) and add a report-only CSP** — closes scripted Firestore abuse and gives the browser a containment layer for the XSS surface. Add SRI or self-host the 5 jsDelivr libs and drop Google Fonts.
3. **Harden the Firestore rules for cost and truth** — size/key caps on `backups` and `settings`, server-side branch/device counts, and validate `planId`/`price` in `requests` against `plans/{id}`.
4. **Ship a real update/rollback path for the SW** — keep the previous cache, add `version.json`, an update toast with `controllerchange` reload, and a kill-switch `sw.js`.
5. **Fix the escaping gaps and CSV injection** — escape CSV-derived header text (`labeldesign.js:1109`, `:1033`), escape `arow()`'s parameters (`account.js:5`), audit `docstudio.js:362`'s `document.write` templates, and prefix formula-leading characters in `gdrive.js:21`.

---

## 10. Scope limits of this audit

- Static only: no Firestore emulator run, no live Auth/Firestore project, no device testing, no dynamic XSS payloads executed.
- `labeldesign.js` (398 KB), `pos.css` (196 KB) and `docstudio.js` (113 KB) were sampled by pattern, not read line-by-line; the XSS table lists what was verified plus two items explicitly marked "verify".
- `.git` history was not scanned for past secret commits beyond `git log`/`git ls-files`; run `git log -p -- '*.env' '*.json'` and a secret scanner (gitleaks) before making any repo public.
- No app code, CSS, `sw.js`, `firebase-config.js`, `firestore.rules` or `native.js` was modified by this audit.
