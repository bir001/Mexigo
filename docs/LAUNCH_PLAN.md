# MEXIGO - LAUNCH PLAN

Date: 12 Dec 2026
Repo docs path (suggested): `docs/LAUNCH_PLAN.md`

> Ye analysis chat aur notes par based hai. Maine live code, `firestore.rules` aur Firebase console khud nahi dekhe. Isliye Section 12 ka pehla step (read-only audit) zaroor chalao, wahi asli sach batayega. Jahan "verify" likha hai wahan numbers/rules badal sakte hain, official page par check karo.

---

## 0. Isko kaise use karna hai

1. Ye file repo me `docs/LAUNCH_PLAN.md` naam se daalo (OpenCode ise padh sake).
2. Har OpenCode prompt me bas likho: "Read docs/LAUNCH_PLAN.md section X, do only that." Lamba brief repeat mat karo.
3. Rule wahi: ek prompt = ek area, STOP RULE (25 tool calls), node --check, sw.js CACHE +1, commit, push, phone test.
4. Kuch bhi plan ya price badalna ho to pehle is file ka Section 13 (decisions) update karo.

---

## 1. Abhi kahan hain (rough status, mera andaza)

| Area | Status | Baaki kya |
|---|---|---|
| Billing/POS UI (steps 0-19, Fast Calc, scan billing, A4 docs, ledger, stock, reports, UPI QR, printer settings, logo/splash, themes) | ~95% | Chhote fixes, real shops ka feedback |
| Label Studio (22A-22T: designer, tail/print area, icons, picture, table, data, serial, range, print log, templates, multi-up, printer, speed) | ~85-90% | 22T-1, 22K-5, 22L-3 (prompts diye, confirm karo), 22N help+settings, 22O performance, PDF (lazy-load), glass UI (optional) |
| Firebase project (mexigo, Mumbai, Email/Password on, Firestore production mode) | ~10% | Config, rules, login hardening, App Check, backups |
| Login (email/mobile, show/hide password, device limit) | ~10% | Design ready (Section 5), code baaki |
| Paid plans, entitlements, payment | ~5% | Section 6 |
| Admin dashboard | ~5% | Section 7 (purane Maxigo v0.6.0 ka admin dashboard ek idea hai, Mexigo v2 me hai ya nahi audit se pata chalega) |
| Business-type profiles + module flags (Foundation) | 0% | Section 9.1 (baaki modules isi par tikte hain) |
| Variations (STEP 20) | 0% (spec bhi nahi) | Section 9.2 |
| KOT (STEP 21) | 0% (spec-only prompt diya tha, run nahi hua) | Section 9.3 |
| Jewellery girvi (pledge) | 0% | Section 9.4 |
| Custom domain + PWA move (mexigoIndia.com) | 0% | Section 8 |
| Desktop repo (POS layout + sync) | 0% | Section 10 |
| Legal pages (privacy, terms, refund), support | 0% | Section 5.6 |

---

## 2. Live karne me kitna time lagega (seedha jawab)

Anumaan: roz 3-4 ghante, tumhari Label Studio wali speed (22A se 22T lagbhag ek hafte me). Security, payment aur sync me code kam par **testing aur external setup zyada** hota hai, isliye wahan speed kam lagegi. Galti ka margin +-40%.

| Phase | Kya | Din |
|---|---|---|
| 0 | Safety net: git tag, backup, staging, release process (Section 4) | 2-3 |
| 1 | Audit (read-only) + Foundation: business profile, module flags, data layer, schema version | 4-6 |
| 2 | Auth + Firestore rules + App Check + device policy + backups | 6-8 |
| 3 | Plans + entitlements + admin dashboard + manual UPI payment | 8-10 |
| 4 | Domain move + legal pages + onboarding + PWA polish | 3-4 |
| 5 | Private beta: 10-20 asli dukaan, bugs fix | 10-14 (calendar) |

- **Private beta (free, limited users): lagbhag 3-4 hafte.**
- **Public paid launch: lagbhag 6-8 hafte.**
- Launch ke baad (ek ke baad ek, live users ko disturb kiye bina):
  - Variations: 4-6 din
  - Jewellery girvi: 8-12 din
  - KOT: 8-10 din
  - Label Studio ka baaki (22N, 22O, PDF, glass): 4-6 din
  - Desktop: 4-6 hafte
  - Membership/subscriptions, aggregators, custom website: baad me, har ek 2-4+ hafte
- Poori roadmap (aggregators aur websites ko chhodkar): lagbhag 4-5 mahine.

Sabse bade unknowns: Firebase/payment ka external setup, asli printers par testing, beta ke bugs.

---

## 3. Critical path (is order me, beech me mat kudna)

1. **Safety net** (Section 4)
2. **Audit** (Section 12, read-only) -> `docs/SECURITY_AUDIT.md`
3. **Foundation**: business profile + module/feature flags + data layer + schema version (Section 9.1). Plans aur modules isi par gate hote hain, isliye plans se pehle.
4. **Auth + rules + App Check** (Section 5)
5. **Plans + entitlements + admin dashboard + manual payment** (Section 6, 7)
6. **Domain move + legal** (Section 8) - **beta users aane se PEHLE**, kyunki origin badalne par local data alag ho jata hai (Section 8.3).
7. **Private beta -> public launch**
8. Modules (variations, girvi, KOT) aur desktop, flags ke peeche, live users ko disturb kiye bina.

Module order ki meri salaah: tumhara target jewellers aur garment sellers hain, isliye **Variations -> Girvi -> KOT**. Tumne pehle KOT chuna tha; agar pehle paying customers restaurants se aa rahe hain to KOT pehle. Faisla tumhara (Section 13).

---

## 4. Safe updates: live user ko kabhi asar nahi

Goal: active user bill bana raha ho, tumne push kar diya, to uska kaam na ruke, na data jaye.

### 4.1 Environments
- **prod**: live site + prod Firebase project (`mexigo`).
- **staging**: alag URL (Firebase Hosting preview channel ya alag repo ka Pages) + **alag Firebase project** (`mexigo-staging`) taaki test data prod me na jaye.
- Pehle staging par push, phone par test, phir prod. Naya Firebase project free hai.

### 4.2 Release rules
- `main` = prod. Har release par git tag (`v2026.12.1`). Rollback = `git revert` + sw.js CACHE +1.
- **Daily** = sirf chhote hotfix (checklist pass). **Weekly** = naye features, flag ke peeche. **Monthly** = bade badlav / migrations.
- Bade release subah jaldi ya raat ko, dukaan ke busy time (subah 10 se raat 9) me nahi.

### 4.3 Service worker update (sabse zaroori)
- Naya version download ho par **turant reload nahi**. Toast: "Update ready. It will apply next time you open the app." (Settings me "Update now" button).
- Agar bill/print/scan open hai (busy flag) to update kabhi apply nahi.
- `skipWaiting` + auto `location.reload()` mat lagao.
- Version file `version.json` (no-cache) se app check kare, aur "minimum supported version" ho: bahut purana client ko sirf nazuk update message, data loss nahi.

### 4.4 Data safety
- Naye fields **additive/optional** (jo rule abhi chal raha hai wahi). Purane keys/route hashes kabhi nahi badalna.
- `schemaVersion` har business doc me. Migration: idempotent, chhote batches, chalne se pehle local snapshot (export JSON) banaye, fail par rollback.
- Soft delete (`deleted: true`), hard delete kabhi nahi (sync aur undo ke liye).
- Logout ya update **kabhi** local ya cloud data delete nahi karta (tumhara purana rule).

### 4.5 Feature flags aur staged rollout
- Firestore `config/flags` (cache offline): `{ featureX: { on: true, percent: 10, plans: [...] } }`.
- Rollout: sirf tum -> 5% -> 25% -> 100%. Bucket = hash(uid) % 100.
- **Kill switch**: har naye module ke liye ek flag jo bina deploy ke band kar de.

### 4.6 Monitoring
- `window.onerror` + unhandled rejection ko rate-limited (5/min) `errors/{id}` me likho (version, screen, message, no personal data) ya free Sentry tier. Admin dashboard me "Errors" tab.
- Har release ke baad 24 ghante errors dekho.

### 4.7 Backups
- Firestore scheduled export (Blaze chahiye) ya Spark par: user ke liye **"Backup now" JSON export** + admin ka monthly manual export. Beta se pehle ek restore test zaroor karo.

---

## 5. Firebase, login, security

Ye section un 5 documents ke dhaancha par hai jo tumne reel me dikhaya (Security rules, Login rules, Data rules, Threat map, Launch checklist). Reel poori nahi dekhi, sirf headings ka use kiya hai.

### 5.0 Sachchai pehle
- Browser me JS hamesha dikhta hai. Code chhupane se security nahi aati. **Asli suraksha server-side rules aur Auth se aati hai.**
- `firebase-config.js` ki web config public hoti hai (design se). Use secret mat samjho. Par **secret keys** (Razorpay secret, admin keys) kabhi repo ya client me nahi.
- Repo public hai to Pages se source dikhta rahega. Chaho to hosting **Firebase Hosting ya Cloudflare Pages** par le jao aur repo **private** karo (hosting free hai). Ye code chhupata nahi, par repo history aur docs ko private rakhta hai.
- Tumhara pehle ka faisla: **paid Firebase plan nahi (Spark)**. Spark par:
  - **Cloud Functions deploy nahi** (Blaze chahiye) -> payment webhook, custom claims, server-side plan check nahi.
  - Firestore free quota (verify): ~50K reads/day, ~20K writes/day, 1 GiB. 50-100 active shops par ye cap chhoo sakta hai.
  - Cloud Storage naye project par Spark me shayad na mile (verify) -> payment screenshot upload nahi, sirf UTR text.
  - Isliye design **Spark-compatible** hai (neeche), aur **Blaze upgrade ka rasta khula** rakha hai. Blaze me free quota wahi rehta hai, bas card jodna padta hai; **budget alert zaroor lagao** (Rs 500 par alert).

### 5.1 Security rules (Firestore)
- Default **deny all**. Har collection ke liye alag allow.
- Tenant model: `businesses/{bid}` + `members/{uid}` (role: owner / manager / cashier). Koi bhi read/write tabhi jab user us business ka member ho.
- Plan, role, modules, admin fields **client se kabhi nahi likhe ja sakte** (sirf admin).
- Field validation rules me: type, length, max doc size, `updatedAt` server time.
- Admin = `admins/{uid}` doc jo sirf Firebase console se banta hai (rules: read own, write false).
- Rules ko emulator se test karo (positive + negative tests) aur `docs/RULES_TESTS.md` me likho.

### 5.2 Login rules
- Login: **email ya mobile number + password**. Mobile ke liye SMS OTP ki jagah mobile ko synthetic email (jaise `9XXXXXXXXX@users.mexigoindia.com`) me map karo (SMS cost aur Blaze ki zaroorat nahi). OTP baad ka option.
- Password min 8, show/hide, "remember me" (persistence local), forgot password email se.
- Staff: owner se joda hua, alag login ya **quick PIN** (4-6 digit, owner ke paas reset). Roles ke hisaab se screens (cashier ko reports/settings nahi).
- Device policy: tumne pehle "1 device per login" rakha tha, par ab **mobile + desktop dono sync** chahiye. **Faisla chahiye** (Section 13). Meri salaah: Free = 1 device, paid = 2 (mobile + desktop), top plan = 4. `sessions/{uid}/{deviceId}` doc, naya login purane ko "kick" kare sirf limit par.
- Sab login errors saaf English me. Brute force: Firebase Auth khud rate-limit karta hai; app me 5 galat ke baad 30 sec ka wait.
- Admin dashboard par **2FA** (Google Authenticator) ya kam se kam alag strong password + sirf tumhara email.
- Inactivity auto-logout **nahi** (tumhara rule: kabhi auto-logout nahi). Iske badle sensitive screens (settings, plan, girvi release) par optional PIN.

### 5.3 Data rules
- Kaunsa data kahan: local-first (IndexedDB/localStorage), cloud me sync. Customer phone/address = personal data, minimum rakho.
- **Sync design (Spark friendly)**: delta sync (`updatedAt > lastSync`), batch writes (500 tak), realtime listeners sirf chhote docs (flags, plan) par, bade collections par nahi. Roz ka summary doc rakho taaki reports ke liye bade reads na ho.
- Conflict: `updatedAt` + `deviceId`; last-write-wins field-level, stock jaise cheezon par **delta/movement entries** (add/subtract) taaki do device me stock na bigde.
- Export: user apna data JSON/CSV me nikal sake. Delete my account: data hata do (privacy law ke hisaab se).
- **CSV formula injection**: Print log aur har CSV export me jis cell ki value `= + - @` se shuru ho use `'` lagakar likho (Excel/Sheets me code na chale). Ye ek chhota prompt hai (Section 12, item 6).
- Imports (CSV, SVG, images) pehle se sanitize hote hain (SVG sanitizer ban chuka hai); baaki imports par bhi limits (size, rows) rakho.

### 5.4 Threat map (kahan se hamla ho sakta hai)

| Raasta | Risk | Bachav |
|---|---|---|
| Firestore direct API (public key se) | Doosre ka data padh/likh lena | Strict rules + App Check |
| Plan bypass (localStorage badalna) | Paid feature free me | Cloud features rules se; local features ka risk maan lo, offline grace 7 din, expiry check |
| Admin dashboard takeover | Sab users ka data | Alag domain, `admins` doc, 2FA, audit log |
| XSS (label text, imported CSV/SVG, template data) | Account chori | Sab text escape, SVG sanitize (done), CSP header (Firebase Hosting me) |
| Service worker poisoning | Purana/malicious code | HTTPS, versioned SW, kabhi third-party script nahi (jo allowed hain pinned version) |
| Secrets repo me | Account compromise | Kabhi commit nahi; `.gitignore`; Section 12 audit me secret scan |
| Payment fraud (galat UTR) | Free plan | Manual verify + amount + UTR duplicate check; baad me Razorpay webhook |
| Staff misuse | Data delete/leak | Roles + audit log + soft delete |
| Spam signups | Quota khatam | App Check, email verify, per-IP limits (Firebase Auth), signup rate flag |

### 5.5 App Check
- reCAPTCHA v3 (web) se App Check on karo, **pehle "monitor" mode**, phir "enforce". Bina iske koi bhi script tumhare Firestore ko hit kar sakti hai. (Enforce se pehle sab clients update ho gaye ho.)

### 5.6 Legal aur support (launch se pehle)
- Privacy Policy, Terms of Use, Refund/Cancellation policy, Contact page (mexigoIndia.com par). Razorpay jaise gateways ye maangte hain.
- India ke data protection law (DPDP Act 2023) aur subscription par GST ke liye **CA/lawyer se ek baar baat karo**. Main legal salaah nahi de sakta.
- In-app: Settings me Privacy, Terms, Support (WhatsApp), Delete account.

---

## 6. Plans, pricing aur "kaun sa tool kise milega"

### 6.1 Tumhare pehle ke faisle
- 1 free + 3 paid. Rs 49, 99, 199 per month (naam open: Starter, Basic, Plus, Pro). Branches: Basic 1, Plus 2, Pro 3.
- Payment pehle **UPI QR + manual verification**.

### 6.2 Meri salaah (faisla tumhara)
- Rs 49-199/month bahut kam hai: gateway fee, support time aur Firebase cost nikalne ke baad margin patla. Ye points **asli dukaandaron se pooch kar** tay karo (10 logon se: "kitna doge?"). Competitor ke abhi ke rate khud check karo (main verify nahi kar paya).
- **Annual plan** do (2 mahine free jaisa): paise ek saath aate hain aur manual verification ka kaam kam hota hai.
- **Module add-ons**: Jewellery (girvi), Restaurant (KOT), Variations, Desktop sync alag add-on ya top plan me. Tumhare Pro templates "kharidne layak" hone chahiye, isliye template packs ek-baar ke ya plan ka hissa.
- Free plan useful ho par limited: billing + basic labels, kam templates, 1 device, kam print log.

### 6.3 Draft feature matrix (tum finalize karo)

| Feature | Free | Starter | Plus | Pro |
|---|---|---|---|---|
| Billing/POS basic | Haan | Haan | Haan | Haan |
| Bills per month | limit | zyada | unlimited | unlimited |
| Devices | 1 | 1 | 2 | 4 |
| Branches | 1 | 1 | 2 | 3 |
| Cloud sync/backup | nahi | haan | haan | haan |
| Label Studio basic tools | haan | haan | haan | haan |
| Free templates | kuch | sab | sab | sab |
| Pro templates | nahi | nahi | haan | haan |
| Data/serial/range/batch print | chhota | haan | haan | haan |
| Print log + CSV export | 50 entries | haan | haan | haan |
| Variations module | nahi | add-on | haan | haan |
| KOT module | nahi | add-on | add-on | haan |
| Girvi module | nahi | add-on | add-on | haan |
| Desktop app | nahi | nahi | haan | haan |
| Priority support | nahi | nahi | nahi | haan |

### 6.4 Entitlement kaise kaam kare (Spark-compatible)
- `plans/{uid}` doc (sirf admin likh sakta hai): `{ plan, expiresAt, modules: {kot, girvi, variations, desktop}, limits: {devices, branches, billsPerMonth, ...}, status }`.
- App login par doc padhe, **cache kare**, expiry ke baad **7 din ka grace** (offline dukaan ke liye), phir sirf paid features lock; **data kabhi lock/delete nahi** (read/export hamesha).
- Rules me cloud writes plan ke `status` aur `expiresAt` par depend karein (grace ke saath).
- Feature flags aur plan check ek hi function me: `mxCan('kot')`, `mxLimit('devices')`.
- Upgrade/downgrade par kuch delete nahi hota; jo limit ke upar hai wo read-only.

### 6.5 Payment flow (v1 manual, v2 automatic)
- **v1 (Spark)**: User "Renew/Upgrade" -> plan chuna -> full-screen UPI QR (jo app me hai) -> payment ke baad **UTR text** daale -> `paymentRequests/{id}` (status pending). Admin dashboard me tum verify karte ho -> `plans/{uid}` update + receipt.
- Duplicate UTR check, amount match, request ki expiry.
- **v2 (Blaze)**: Razorpay (ya jo bhi gateway) + webhook Cloud Function (signature verify) -> plan auto. **Secret keys sirf Functions secrets me, kabhi chat/repo/client me nahi.** Subscription/AutoPay baad me.

---

## 7. Admin dashboard

Alag site/repo (jaise `admin.mexigoindia.com`), sirf tumhare liye. Login + `admins/{uid}` + 2FA.

**Tabs:**
1. **Users**: search (email/mobile/shop), plan, expiry, devices, last active, notes.
2. **Plans & payments**: pending payment requests (verify/reject), manual plan assign/extend/revoke, trial, coupons, invoices list.
3. **Modules & flags**: har user/business ke liye module on/off (KOT, girvi...), feature flags, rollout percent, kill switch.
4. **Templates**: Pro templates ka CRUD + version + publish (bina app update ke naye template). Templates backward compatible rahein.
5. **Announcements**: in-app banner/maintenance message (target by plan ya all).
6. **Usage**: active users, bills, labels printed, plan-wise counts, Firestore usage warning (quota ke paas).
7. **Errors**: client error log (Section 4.6), version-wise.
8. **Support**: user ka data **sirf read, user ki sahmati par**; impersonation nahi.
9. **Audit log**: admin ne kya badla (kab, kisne).

Pehla version chhota rakho: Users, Payments, Plans, Flags. Baaki baad me.

---

## 8. Domain: mexigoIndia.com

### 8.1 Sabse safe tareeka
- E-commerce site ko **bilkul touch mat karo**. App ko **subdomain** par rakho: `app.mexigoindia.com` (DNS me ek CNAME). Alag origin = alag cookies/storage/service worker, ecommerce site ka design aur SEO kharab nahi hota.
- Main site par sirf ek button/link: "Open Mexigo App" (aur "Download" me APK ki jagah PWA Install page).
- Admin: `admin.mexigoindia.com`. Staging: `staging.mexigoindia.com`.
- Path wala (`mexigoindia.com/app`) mat lo: main site ke SW/routing se takrane ka risk.

### 8.2 Steps
1. DNS provider me CNAME `app` -> `bir001.github.io` (ya naye host ka target).
2. Hosting me custom domain add + HTTPS on.
3. `manifest.json`: `start_url`, `scope`, `id` naye domain ke hisaab se; icons wahi.
4. Firebase Auth -> Authorized domains me `app.mexigoindia.com` add.
5. Firebase App Check reCAPTCHA domain list me add.
6. `sw.js` scope root of app, CACHE +1, purane origin ka redirect.

### 8.3 Sabse zaroori: purani origin ka data
- Browser storage **origin-wise** hota hai. `bir001.github.io` se `app.mexigoindia.com` jaane par local data aur login nayi origin me nahi dikhta.
- Isliye **beta users aane se pehle hi domain badal do.** Agar abhi kuch log purane link par hain:
  - Purane site par banner: "We have moved to app.mexigoindia.com", **"Back up my data"** button (cloud sync + JSON export), phir naya link.
  - Naya site: login karte hi cloud se data aaye; "Import backup" file option.
  - Purani site 2-3 mahine chalu, sirf read + export.
- PWA install bhi origin-wise hai: users ko naya install karna padega. Isliye ye sab **jaldi** karo.

### 8.4 Android APK
- Tumhara rule: website se APK download nahi. APK WhatsApp se. Website par sirf PWA "Install". Ye wahi rahe.

---

## 9. Modules

### 9.1 Foundation (pehle karo)
- Onboarding me business type: Retail/Garment, Jewellery, Restaurant, Kirana, Other.
- Settings me **Modules** list: har module on/off (plan allow kare to).
- Home screen business type aur on modules ke hisaab se sections dikhaye (jewellery me Girvi, restaurant me KOT).
- `mxCan(module)` ek jagah. Sab modules flags ke peeche (kill switch).
- Data layer wrapper (`mxData.get/set/list`) taaki local, cloud aur desktop sab ek hi API use karein. **Ye desktop ke liye bhi sabse zaroori hai.**

### 9.2 Variations (STEP 20)
- Item ke andar attributes (size, colour, ya custom) se variants. Har variant ka alag barcode, stock, price (aur default parent se).
- Billing me variant chunna ya scan; labels variant-wise (Label Studio data source se jode).
- Stock movement variant-level; reports parent + variant.
- Migration: purane items bina variant ke jaise hain vaise chalein.

### 9.3 KOT (STEP 21), restaurant module
- Alag opt-in module. Tables, table ka order, kitchen KOT slip **bina price**, add-on KOT, table settle par normal bill.
- Kitchen print (alag printer ya same). KOT numbering, cancel/void with reason, table transfer/merge, running order.
- "Online order" ka manual type pehle (Zomato/Swiggy ke liye). Aggregators sirf partner-only hote hain; pehle manual.
- Pehle `UI_POLISH_PLAN.md` me STEP 21 ka spec likhwao (prompt pehle diya tha, run nahi hua), phir 21A onward.

### 9.4 Jewellery girvi (pledge/loan)
- Girvi ticket: customer (naam, phone, optional ID), item(s) (description, gross/net weight, purity, optional photo), loan amount, interest rate (monthly %, ya per Rs 100), interest type (simple / monthly compound), date, due date.
- Payments: interest-only, part payment, renewal/re-pledge, **release** (final due = principal + interest tak, calculator).
- Ledger: customer-wise, day book, outstanding, due soon, overdue, release report.
- Notices: overdue/due-soon WhatsApp reminder (existing WhatsApp intent), girvi ticket aur release receipt print.
- Lost ticket procedure, auction/overdue notice template (sirf record, legal advice nahi).
- **Legal**: girvi/pawnbroking par state ke Pawnbrokers Act jaise niyam hote hain (licence, interest limit, record format). Karnataka ke liye CA/lawyer se verify karo. App me disclaimer.
- Extra jewellery tools baad me: old gold exchange, making charges, daily rate, HUID, GST 3%.

### 9.5 Baad ke modules
- Customer membership phir recurring subscription (discount %, monthly milk-type plans) + dashboard.
- Aggregators (Zomato/Swiggy) partner-only: pehle manual online-order type.
- Custom-domain website per user (higher plan): template + user ki domain setup; bada kaam, last me.
- Optional: motion polish, Mexigo ka apna APK.

---

## 10. Desktop (alag repo) aur sync

### 10.1 Idea
- Desktop UI/UX alag: **bottom menu nahi**, professional POS jaisa ek screen par alag sections (touch billing, items grid, cart, payment, customer, hold bills), keyboard shortcuts, barcode scanner (keyboard wedge), bade tables.
- **Engine, login, data wahi**: user mobile ya desktop kuch bhi kare, dono hamesha sync.

### 10.2 Kaise banayein (code duplicate nahi)
- Pehle **core extract** karo: `core/` = data layer, auth, sync, plan/entitlements, calculations (tax, ledger), printing encoders. UI usse bahar.
- Do tareeke:
  - **A (meri salaah, shuru me)**: ek hi repo, `index.html` (mobile) aur `desktop.html` (desktop) dono `core/` use karein. Ek deploy, ek login, koi sync-version mismatch nahi.
  - **B**: alag desktop repo jo `core` ko git submodule ya package se leta hai. Zyada kaam, par alag release cycle milti hai.
- Desktop pehle **PWA (Chrome/Edge)**. Silent print/USB/COM ke liye baad me wrapper: **Tauri (~10 MB)** ya Electron (~150 MB, bada download, dhyan rakho).

### 10.3 Pairing
- Pehla version: desktop par bhi **wahi email/mobile login**. Device limit plan se (Section 5.2).
- QR/PIN se linking (tumhara idea): bina Cloud Functions ke "device approval" ke tareeke se: desktop short-lived code `pairings/{code}` banata hai, phone (logged in) approve karta hai, `devices/{uid}/{id}` me entry. (Custom token ke liye Blaze + Function chahiye; baad me.)

### 10.4 Sync ke niyam
- Offline-first, delta sync, conflict (Section 5.3), schemaVersion mismatch par naya wala purane ko padhne ka tareeka, stock movement entries.
- Desktop aur mobile alag versions par ho sakte hain, isliye **cloud schema hamesha backward compatible**.

---

## 11. Label Studio: baaki kaam

1. Confirm karo run/pass hue: 22S-sheet-fix, 22M-3/4/5, 22R-home-1, 22K-4; aur pending: **22T-1** (Templates page UI), **22K-5** (Pro templates), **22L-3** (default gap 3 mm).
2. 22N help center + settings (tutorial videos YouTube embed tum baad me doge).
3. 22O performance pass (100+ labels, bade bitmaps, low-end phone).
4. PDF printing (pdf.js ~1.5 MB: sirf lazy-load, tabhi download jab PDF chuno).
5. Glass effect (optional): sirf bottom bars/sheets, toggle ke saath.
6. Print log CSV formula-injection fix (Section 5.3).
7. Printer: asli printers par test list (TSPL/ESC-POS, RawBT, Bluetooth, USB), head/tail direction.
8. Pro templates ko plan/entitlement se jodna (Section 6.4).

---

## 12. Pehle ye prompts chalao (read-only se shuru)

**Prompt A: Security audit (kuch edit nahi, sirf `docs/SECURITY_AUDIT.md` likhna)**
```
TASK: Mexigo security audit. READ ONLY. Sirf docs/SECURITY_AUDIT.md banao. Koi code edit nahi.
PEHLE padho: docs/LAUNCH_PLAN.md (Section 5), firebase-config.js, firestore.rules (sirf padho), sw.js, manifest, auth/login code, sync code, har jagah jahan Firestore read/write hota hai, import/export code (CSV, SVG, images), innerHTML ke uses.
RULES: App text English. Ye files na chhuyein: firebase-config.js, firestore.rules, native.js. Koi key/token ya secret report me copy mat karo (sirf "found in file X line Y" likho).
STEPS:
1. firestore.rules: kaun si collections open hain, kaun check nahi hota, default deny hai ya nahi.
2. Secrets scan: repo me private keys/tokens/passwords (git grep), .gitignore.
3. Auth: login flow, password rules, session, device limit code.
4. Data: kahan kya store hota hai (local keys, Firestore paths), personal data, delete/export.
5. XSS: innerHTML/insertAdjacentHTML/eval/new Function/document.write ki list, user-controlled data ke saath.
6. CSV/PDF export me formula injection.
7. Service worker: scope, caching, update flow, skipWaiting/reload.
8. Third-party scripts aur CDN (pinned version?).
9. Quotas: roz ke reads/writes ka andaza (kitne listeners, kitni baar sync).
10. Har finding ko High/Medium/Low + fix ka chhota plan (ek line).
11. node --check kuch nahi (code nahi badla). git add docs/SECURITY_AUDIT.md, commit "audit: security report", push.
STOP RULE: 25 tool calls se zyada lage to jitna ho gaya utna likhkar commit karo.
END ME: top 5 High findings ek line me.
```

**Baaki prompts (is order me, har ek alag, chhota, STOP RULE ke saath):**
1. Release process: `version.json`, SW update toast, busy flag, staging setup (Section 4).
2. Foundation: business profile + modules + `mxCan()` + data layer wrapper + schemaVersion (9.1).
3. Auth hardening: login rules (5.2), device sessions, roles.
4. Firestore rules (naye) + emulator tests (5.1).
5. App Check (monitor mode).
6. CSV formula-injection fix (5.3).
7. Plans: `plans/{uid}`, `mxCan`/`mxLimit`, grace, paywall screens (6.4).
8. Payment v1: renew screen, UTR request (6.5).
9. Admin dashboard v1: Users, Payments, Plans, Flags (7).
10. Domain move + banner + backup/import (8).
11. Legal pages + in-app links (5.6).
12. Private beta checklist (Section 15).

---

## 13. Faisle jo tumhe lene hain (inhe yahin likh do)

1. Device policy: ab mobile + desktop dono; plan-wise limit kya? (meri salaah: 1 / 1 / 2 / 4)
2. Spark par hi rahenge ya launch par Blaze (budget alert ke saath)? Meri salaah: beta Spark, **paid launch se pehle Blaze**.
3. Pricing: Rs 49/99/199 hi, ya annual aur add-ons ke saath? Pehle 10 dukaandaron se pucho.
4. Module order: Variations -> Girvi -> KOT, ya KOT pehle?
5. Hosting: Pages hi, ya Firebase Hosting/Cloudflare + private repo?
6. Desktop: ek repo (core shared) ya alag repo (submodule)?
7. Payment: sirf manual UPI abhi, Razorpay baad me, sahi?
8. Naam finalize: plans ke naam (Starter/Basic/Plus/Pro?).
9. Beta users: kitne, kaun (jewellers/garment), kitne din?

---

## 14. Risks

- **Sab ek saath karna** (security + modules + desktop): isi se pehle bade batches me app toota tha. Chhote steps, ek area, flag ke peeche.
- **Spark ka quota**: bahut users/sync par achanak band. Usage dashboard aur alert.
- **Origin badalne par data**: Section 8.3 ko ignore mat karo.
- **Manual payment verification**: users badhne par bottleneck. Blaze + gateway ki taiyari.
- **Girvi ka legal side**: professional se verify.
- **Printer variety**: har printer par test nahi ho sakta. Printer profiles + language chips + test prints.
- **Solo developer + support**: support WhatsApp + FAQ + help center (22N) pehle banao.
- **Dirty git state**: har `git add -A` se pehle `git status` (pichhle dirty files ka sawaal).

---

## 15. Launch gate checklist (sab tick hone par hi public launch)

Security
- [ ] `docs/SECURITY_AUDIT.md` ke sab High fix, Medium ka plan
- [ ] Firestore rules default deny + emulator tests pass
- [ ] App Check enforce (sab clients update ke baad)
- [ ] Koi secret repo ya client me nahi
- [ ] CSV injection fix
- [ ] Admin 2FA, `admins` doc sirf console se

Login aur data
- [ ] Signup, login, forgot password, logout (data safe), device limit
- [ ] Backup now + restore test ek baar
- [ ] Export aur Delete account
- [ ] Offline -> online sync test (2 devices)

Plans
- [ ] Free/paid limits kaam kar rahe, expiry + 7 din grace
- [ ] Payment request -> admin verify -> plan active (end to end)
- [ ] Downgrade/expiry par data safe

Updates
- [ ] Staging project aur staging site
- [ ] SW update toast (busy flag), rollback ek baar try
- [ ] Kill switch flag test

Domain aur legal
- [ ] `app.mexigoindia.com` + HTTPS + manifest + Auth domain + App Check domain
- [ ] Purani origin ka banner aur export/import
- [ ] Privacy, Terms, Refund, Contact pages
- [ ] Main ecommerce site par kuch nahi badla (sirf ek link)

Product
- [ ] R3 regression gate (3 purane labels same print)
- [ ] 3 alag phones aur 2 printers par print test (head/tail direction ke saath)
- [ ] Beta 10-20 dukaan, 2 hafte, koi data-loss bug nahi
- [ ] Support WhatsApp ready, help center me top 10 FAQ

Launch ke baad: roz errors dekho, har release 24 ghante monitor, flags se hi naye module chalao.
