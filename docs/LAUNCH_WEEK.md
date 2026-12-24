# Mexigo Launch Week (free private beta)

## How to run (OpenCode)
Do ONLY the first step below marked `[ ]`. Then stop.
- If the step says USER TEST, leave it `[ ]`, commit, push, and stop. Mark it `[x]` only when the user says "test pass".
- Otherwise mark it `[x]` in the same commit.
- Steps marked MANUAL are for the user. Tell him what to do and stop.

## Global rules
- Guard first: `git log -5 --oneline`, `git status`, `git branch --show-current`. Branch must be firebase-connect (except Step 6). Tree must be clean, except this file on first run (commit it). Else STOP.
- Do not touch stash. Never force-push.
- Do not open, print or edit firebase-config.js, firestore.rules, native.js without separate permission.
- No new users doc field. No new or renamed storage keys.
- App text in simple English. Never show keys, tokens or passwords.
- No installs or downloads without warning the user first. No APK from the website.
- Small edits. `node --check` changed JS. If app files changed, sw.js cache +1. Commit and push.
- Max 25 tool calls per step. If unsure or data could be lost, STOP and report.
- No new features. No read-reduction Steps 2-6.
- End with a 5 line summary and a phone test checklist.

## Step 1 [x] First sync guard with safe merge (USER TEST)
If already committed (check git log), do not redo it. Just give the test checklist.
1. In the startSync reset path, when the device never synced (no sy.since, no sy.bid), keep local prods and cats the user created or edited. Drop seeded ones identical to DEF.
2. Same id: cloud wins. Local-only items are kept and uploaded once. No duplicate categories by name. Data must survive a reload before the first snapshot.
3. Store the pending flag inside existing sy metadata. Clear it only after a non-cache server snapshot is applied. Never upload or restore the flag.
4. Treat `!sy.since && !sy.bid` as pending, not only DB.fresh.
5. Block CloudPrefs.flush while Cloud.bootPending(). An empty new account must still upload normally.

Test (test account): cloud has items; before login make 1 item and 1 bill; login; reload before first sync. Cloud items, new item and bill appear once; no extra default items; shop settings stay from cloud.

## Step 2 [x] Pre-launch audit (read-only)
Write docs/PRELAUNCH_AUDIT.md. No code changes. Check: billing, print, offline then sync, logout safety, backup and restore, login and reset, Hindi/Hinglish text, broken links or placeholders (APK_URL, admin number: report file and line only if visible outside protected files), absolute paths that break on a new domain. List MUST FIX (data loss, security, billing broken) and LATER.

## Step 3 [x] Fix MUST FIX items only (USER TEST)
One item per run. Leave this step `[ ]` until no MUST FIX item is left and the user says "test pass". Anything touching protected files: ask first.

## Step 4 [x] New domain readiness (USER TEST)
App must work at the root of app.mexigoindia.com and still at /Mexigo/. Check manifest start_url and scope, service worker registration and cached paths, icons, internal links. Use relative paths.

## Step 5 [x] MANUAL: real printer and phone test
Cash, UPI and credit bill; 2 inch or 3 inch print; offline bill then reconnect; backup then restore on a test account. Tell the result to OpenCode.

## Step 6 [x] Merge to main
Only after Steps 1-5 pass AND the user types exactly: MERGE OK (this includes the Firebase config going to main).
Tag current main as `pre-beta` and push the tag. Merge firebase-connect into main with a normal merge. On conflict STOP. Push. Report how to roll back without force-push. Then switch back to firebase-connect.
Passed: merge commit `c3468dd`, `pre-beta` tag, sw `mexigo-v196`.

## Step 7 [x] MANUAL: domain
1. Cloudflare Pages: connect repo bir001/Mexigo, branch main. Build command: `rm -rf docs *.md firestore.rules` (keeps notes and rules off the website). Output directory: `/`
2. In Pages, add custom domain app.mexigoindia.com, then add the CNAME it shows in your DNS. Do not change other DNS records.
3. Firebase console, Auth, Authorized domains: add app.mexigoindia.com
Passed: app.mexigoindia.com is live and added to Firebase authorized domains.

## Step 8 [x] MANUAL: final check and beta
On app.mexigoindia.com: login, bill, print, offline sync, password reset. Create accounts for 5-10 trusted users, then turn sign-up off. Share only the new link. Check Firestore reads daily.
Passed on the new domain: login, bill, offline sync, data separation between accounts. Password reset email reaches inbox.
Passed: real printer test, own test accounts. Sign-up is OFF: a new account is blocked, old accounts login fine.
Known gap: restore is blocked while cloud sync is on (fix after beta). Backup download works.
Later: branded reset email and reset page, Firebase public-facing name.
