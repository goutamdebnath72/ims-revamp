# IMS Modernization & Revamp — Engineering Handoff Document

> **Repository:** `/Users/apple/projects/ims-revamp`  
> **Updated:** 2026-12-05 (`Asia/Kolkata`)  
> **Active Branch:** `phase-4-tailwind` (branched from local `main` @ `f1b2b8c`; `origin/main` @ `bd6e61d`)  
> **Core Stack:** Next.js `16.4.6` · React `19.3.1` · TypeScript `6.0.3` (`strict: true`) · TypeORM `1.1.3` (`pg`) · NextAuth `4.24.15` · Tailwind CSS `4.3.5` · Radix UI `1.8.1` · `lucide-react` · `luxon` · `swr`

---

## 1. Git Branch & Working Tree Status

| Ref / Scope | Commit / State | Notes |
|---|---|---|
| `origin/main` | `bd6e61d` | Phase 0 (`52c1fe1`), Phase 1 (`ded11e1`), Phase 2 (`2ff09b2`), Phase 3 (`b18ef0f`), and Phase 4 Foundation + Login + Dashboards (`bd6e61d`). |
| Local `main` | `f1b2b8c` *(1 commit ahead, unpushed)* | Initial Tailwind migration of `/raise` with 3 step-gated Bento cards, CUG/PAX rules, and SAP Password single/multi user rules (`SAIL_PNO` check). |
| Working tree (`phase-4-tailwind`) | **Uncommitted** | Auto-logout tab lifecycle, full `components/raise/` modularization, Network/Internet/SAP/iLink guided troubleshooter, Windows Proxy 5-step visual modal, `SAPLIFELINE` download route, Biometric troubleshooter + privacy-blurred SMS OTP guide, server-backed Raise Draft auto-save (`raise_drafts`), single-use 20-minute PC Restart Pass, and 2.8s Resume Spotlight highlight. |

---

## 2. Architecture Summary by Topic

### Topic 1 — Security, Oracle-Portable Data Layer & TypeScript Foundation (Phases 0–3)

1. **Incident Access & Business Rule Guards (Phase 0 — `52c1fe1`)**
   - Enforced role-scoped read/write checks in `lib/incident-access.ts` (`canViewIncident`, `canUpdateIncident`, `canEditAuditEntry`) across all `/api/incidents/*` routes.
   - Added first-choice preservation (`original_type`, `original_priority`) in `lib/original-choice.ts`.
   - Added static guard tests:
     - [lib/api-guard.test.mjs](file:///Users/apple/projects/ims-revamp/lib/api-guard.test.mjs): Verifies every `app/api/**/route.ts` calls `getServerSession(` unless explicitly exempted (`auth/[...nextauth]/route.ts`, `gate/route.ts`, `dev/console/route.ts`).
   - Supporting analysis artifacts in [docs/PHASE0_FINDINGS.md](file:///Users/apple/projects/ims-revamp/docs/PHASE0_FINDINGS.md) and [docs/AI_OPPORTUNITIES.md](file:///Users/apple/projects/ims-revamp/docs/AI_OPPORTUNITIES.md).

2. **Next.js 16 & React 19 Upgrade (Phase 1 — `ded11e1`)**
   - Upgraded to Next.js `16.4.6` and React `19.3.1` (`dev` and `build` run with `--webpack`; Next.js async dynamic request APIs updated).
   - Fixed recursive route replacement bug in `SearchContext` during `resetSearch`.

3. **Prisma Removal & Oracle-Portable TypeORM Layer (Phase 2 — `2ff09b2`)**
   - Replaced Prisma with TypeORM EntitySchemas in [lib/db/entities.ts](file:///Users/apple/projects/ims-revamp/lib/db/entities.ts).
   - Schema portability rules strictly enforced by [lib/db/portability-guard.test.mjs](file:///Users/apple/projects/ims-revamp/lib/db/portability-guard.test.mjs):
     - Every table/column/index identifier is `snake_case`, `<= 30` chars, and avoids Oracle reserved words (`timestamp`, `comment`, `user`, etc. — e.g. `entry_at`, `comment_text`).
     - App-generated 36-char UUIDs (`newId()`), no DB `boolean` (uses `smallint` `0/1` transformers), no `jsonb` or Postgres arrays (JSON text in `varchar`/`text`), all timestamps stored UTC via Luxon (`utcDateTransformer`), no `ILIKE` / `::` casts / `RETURNING` / `.query()` outside `lib/db/postgres/`.
   - Intranet directory lookups abstracted behind `EmployeeDirectoryPort` ([lib/db/employeeDirectoryPort.ts](file:///Users/apple/projects/ims-revamp/lib/db/employeeDirectoryPort.ts)) with Postgres adapter in [lib/db/postgres/intranetDirectory.ts](file:///Users/apple/projects/ims-revamp/lib/db/postgres/intranetDirectory.ts).
   - SQL scripts live under [sql/oracle/](file:///Users/apple/projects/ims-revamp/sql/oracle) and [sql/postgres/](file:///Users/apple/projects/ims-revamp/sql/postgres) (`03_swap_schemas.sql` performed the atomic `ims_v2` → `ims` cutover).

4. **Strict TypeScript Conversion (Phase 3 — `b18ef0f`)**
   - Converted all source files to `.ts` / `.tsx` with `tsc --noEmit` wired directly into `npm run build` ([package.json](file:///Users/apple/projects/ims-revamp/package.json)).

---

### Topic 2 — Phase 4 UI Kit, Theme, Login & Core Dashboards (`bd6e61d`)

- **Local Self-Hosted Fonts:** Bundled offline `.woff2` assets under `public/fonts/poppins/`, `public/fonts/source-sans-3/`, and `public/fonts/fira-code/` configured in `app/layout.tsx`.
- **Tailwind CSS 4.3 + Radix UI Component Kit ([components/ui/index.ts](file:///Users/apple/projects/ims-revamp/components/ui/index.ts)):**
  - `Aurora`, `BrandMark`, `ThemeToggle`, `Button`, `Input`, `Textarea`, `Card` (`Section`), `Badge`, `Alert`, `Dialog*`, `Select*`, `DropdownMenu*`, `Popover*`, `DatePicker`, `Tabs*`, `Tooltip`.
- **Converted Screens & Layout:**
  - [app/login/page.tsx](file:///Users/apple/projects/ims-revamp/app/login/page.tsx) & `components/LoginInfoPanel.tsx`: Embossed neumorphic split-panel login (`userId`, password, CapsLock warning, flip success transition, Intranet info cards).
  - [components/AppLayout.tsx](file:///Users/apple/projects/ims-revamp/components/AppLayout.tsx): Sidebar navigation (`LayoutDashboard`, `FilePlus2`, `Search`), shift indicator, spellcheck toggle, theme toggle, mobile drawer, and logout action.
  - `AdminDashboard.tsx`, `GenericDashboard.tsx`, `StandardUserDashboard.tsx`, `DashboardFilterBar.tsx`, `PriorityChart.tsx`, `StatusChart.tsx`, `RecentIncidentsCard.tsx`, `TeamAvailabilityCard.tsx`, `ViewToggle.tsx`.

---

### Topic 3 — Tab & Browser Close Auto-Logout Guard (`phase-4-tailwind`, uncommitted)

To prevent shared plant PCs from staying logged in after a tab or browser closes without manual logout:

- **Files:** [lib/tabSession.ts](file:///Users/apple/projects/ims-revamp/lib/tabSession.ts), [components/AuthGuard.tsx](file:///Users/apple/projects/ims-revamp/components/AuthGuard.tsx), [components/AppLayout.tsx](file:///Users/apple/projects/ims-revamp/components/AppLayout.tsx), [app/login/page.tsx](file:///Users/apple/projects/ims-revamp/app/login/page.tsx), [app/enter/route.ts](file:///Users/apple/projects/ims-revamp/app/enter/route.ts).
- **How It Works:**
  1. Authorized tabs write `ims.tabAuth = "1"` into `sessionStorage`.
  2. `pagehide` records `ims.tabUnloadAt = Date.now()`.
  3. On return (`verifyTabSessionDetailed()`):
     - Interactive reloads (`performance.getEntriesByType("navigation")[0].type === "reload"`) within `RELOAD_GRACE_MS = 4000` stay signed in.
     - Fresh SSO launches from DSP Intranet (`/enter`) set a 60s cookie `ims.fresh-enter=1`, consumed cleanly on initial mount.
     - New tabs opened while another IMS tab is open verify via `BroadcastChannel("ims-tab-session-sync")` (`IMS_TAB_PING` / `IMS_TAB_PONG`).
     - Reopened closed tabs or browser restarts fail those checks (unless an explicit single-use **PC Restart Pass** exists — see Topic 8), triggering `clearTabSession()`, `signOut({ redirect: false })`, and redirect to `/login`.
  4. Manual logout broadcasts `IMS_LOGOUT` across sibling tabs and burns any armed server restart pass (`clearServerRestartPass()`).

---

### Topic 4 — Modular `/raise` Composer Architecture (`phase-4-tailwind`, uncommitted)

Because the `/raise` workflows grew substantially, the page was refactored into reusable modules under `components/raise/` with thin backward-compatible re-exports in legacy `components/*.tsx` files.

```text
components/raise/
├── index.ts                              # Public barrel exports & types
├── types.ts                              # Form, SAP, Draft & Checklist TS interfaces
├── constants.ts                          # Priorities, glass classes, CUG/PAX/SAIL P/No regex, type matchers
├── RaiseIncidentForm.tsx                 # Main 3-card Bento composer, validation, draft sync & spotlight
├── RaiseSidebarSummary.tsx               # Sticky Step-by-Step Progress Checklist & summary
├── RestartPrepBanner.tsx                 # Shared "Save & Prepare for PC Restart (20 min)" banner
├── SapPasswordTriageSection.tsx          # Single vs Shared ID SAP Password wizard
├── connectivity/
│   ├── NetworkTroubleshooter.tsx         # Daily services matrix, partial vs total outage logic, Admin log
│   ├── LanPortVisual.tsx                 # Vertical rear-PC CPU / RJ-45 NIC LED comparison + 2-NIC note
│   ├── WindowsProxyGuideModal.tsx        # 5-image Run/inetcpl.cpl proxy guide modal + zoom lightbox
│   └── SapIlinkClientChecks.tsx          # SAP Check 1/2/3 (ECC Prod, SAPLIFELINE, OS hang) & iLink check
└── biometric/
    ├── BiometricTroubleshooter.tsx       # Portal, Credentials/ESS-30min rule, and OTP SMS flows
    └── OtpSpamGuideModal.tsx             # 2-step privacy-blurred Google Messages "Spam and blocked" guide
```

Legacy wrapper shims preserved for compatibility:
- `components/RaiseIncidentForm.tsx` → re-exports `@/components/raise/RaiseIncidentForm` and `@/components/raise/types`
- `components/NetworkTroubleshooter.tsx`, `components/LanPortVisual.tsx`, `components/WindowsProxyGuideModal.tsx`

---

### Topic 5 — `/raise` Core Validation & SAP Password Rules (`f1b2b8c` + `phase-4-tailwind`)

- **Step-Gated 3-Card Bento UI:**
  - `1 · Incident & Location` (Sky gradient header, `id="raise-anchor-card-1"`): Admin *For Another User* 6-digit ticket lookup (`/api/users/[ticketNo]`), Incident Type, Priority (`Low`/`Medium`/`High`), Department, Location, plus conditional triage modules.
  - `2 · Title & Description` (Violet gradient header, `id="raise-anchor-card-2"`): Unlocks only when Step 1 (`isCard1Valid`) completes; enforces `jobTitle <= 25` chars (`InfoTooltip` subject-line guidance) and `description`.
  - `3 · Contact & Submit` (Teal gradient header, `id="raise-anchor-card-3"`): Unlocks only when Step 2 (`isCard2Valid`) completes; enforces DSP contact rules and submits.
- **Contact Validation (`constants.ts`):**
  - Executives (`user.ticketNo.startsWith("4")`): Must match `EXECUTIVE_CUG_REGEX` (`/^(?:943479\d{4}|9434778966|9434776105)$/`).
  - Non-Executives: 5-digit Dept PAX (`DEPT_PAX_REGEX`, `/^\d{5}$/`) or `EXECUTIVE_CUG_REGEX`.
- **SAP Password Triage ([SapPasswordTriageSection.tsx](file:///Users/apple/projects/ims-revamp/components/raise/SapPasswordTriageSection.tsx)):**
  - **Single User (`ID - SAIL P/No`):** Requires `user.sailPNo` in profile + confirmation checkbox acknowledging SAIL security policy rules.
  - **Multi User (`ID - Shared ID`):** Guards against employees entering any SAIL Personal Number via regex `SAIL_PNO_PATTERN` (`/^[A-Za-z]\d{6}$/`) AND debounced directory check `GET /api/users/check-sap-id` ([lib/sap-id-guard.ts](file:///Users/apple/projects/ims-revamp/lib/sap-id-guard.ts)), checking both IMS `users` and Intranet `ims.v_all_sail_pno` (indexed via [02_sail_pno_index.sql](file:///Users/apple/projects/ims-revamp/sql/oracle/02_sail_pno_index.sql) and [04_sail_pno_index_and_view.sql](file:///Users/apple/projects/ims-revamp/sql/postgres/04_sail_pno_index_and_view.sql)).
  - Requires confirming SAP screen status (*Locked in Red Bar*) and selecting `unlock_only` vs `reset_and_unlock`, appended to `payload.description` and persisted in DB fields.

---

### Topic 6 — Network, Internet, SAP Connectivity & iLink Troubleshooter (`phase-4-tailwind`, uncommitted)

Triggered when `isConnectivityIncidentType(incidentType)` is true (`network`, `internet`, or containing `dsp.com`, `sail.in`, `sap connectivity`, `ilink`).

1. **Daily Services Availability Matrix ([NetworkTroubleshooter.tsx](file:///Users/apple/projects/ims-revamp/components/raise/connectivity/NetworkTroubleshooter.tsx)):**
   - Tests 4 items (`www.dsp.com (Intranet)`, `SAP`, `iLink`, `Internet (Google / sail.in)`) with `Opens` / `Does Not Open` (+ `Not Installed` or `Proxy Not Set / N/A` for optional apps).
   - Quick-fill helper button: *"Remaining Not Installed / N/A"*.
   - **Logical Scoping Rules (no irrelevant suggestions):**
     - **Windows Proxy check & modal trigger:** Shown **only** when `www.dsp.com` (#1) and/or `Internet` (#4) fail (`partialProxyEligible`). Explicitly suppressed when only `SAP` and/or `iLink` fail while `www.dsp.com` / `Internet` work.
     - **Dual LAN port / cable switch suggestion:** Shown **only** during **Total Outage** (all applicable services down), accompanied by an explicit disclaimer that **very few DSP PCs have two LAN cards/ports**.
     - Non-blocking toggle: *Quick Check* vs *Request Visit Directly* (`skip_visit` with confirmation + optional note).

2. **5-Step Windows Proxy Visual Guide ([WindowsProxyGuideModal.tsx](file:///Users/apple/projects/ims-revamp/components/raise/connectivity/WindowsProxyGuideModal.tsx)):**
   - Top high-visibility **"Start Here"** amber banner showing Windows key + `R` shortcut keys (`⊞ + R`), plus 1-click copy chips for:
     - Command: `inetcpl.cpl`
     - Address & Port: `proxydc.saildsp.co.in` · `3128`
     - Exceptions: `10.*;128.*;www.dsp.com;*.saildsp.co.*`
   - Scrollable modal (`max-h-[94dvh]`) with 5 color-badged native-aspect screenshots (`public/images/proxy-guide/step-1-run.jpg` .. `step-5-exceptions.jpg`), click-to-zoom lightbox, and bold sequential `OK` closing reminder.

3. **Rear-PC RJ-45 NIC LED Guide ([LanPortVisual.tsx](file:///Users/apple/projects/ims-revamp/components/raise/connectivity/LanPortVisual.tsx)):**
   - Interactive vertical rear PC I/O schematic toggling **Lights Present (OK)** *(Fixed Green Link + pulsing `.nic-amber-led` Activity LED)* vs **Lights OFF (Faulty)** *(dark LEDs)*.
   - Total outage progression: Step 2 **Restart PC & Wait 30s** → Step 3 **Check LAN Port Lights** (`Lights OFF` directs to Network AMC Team / `NETWORK`; `Blinking OK` leads to Step 4) → Step 4 **Wait 10 Minutes & 2nd Restart** (C&IT Console PAX `42046` note / forward to Network Team).

4. **SAP Connectivity & iLink Client Sub-Checks ([SapIlinkClientChecks.tsx](file:///Users/apple/projects/ims-revamp/components/raise/connectivity/SapIlinkClientChecks.tsx)):**
   - **SAP Check 1:** Is the SAP Logon Pad shortcut on Desktop? (`present` vs `missing`).
   - **SAP Check 2:** Does double-clicking show **ECC Production** (~4 options)? (`entries_present`, `entries_missing`, `dialog_not_opening`).
   - **SAP Check 3 (if `entries_missing`):** Built-in **Download SAPLIFELINE Patch** button calling `GET /api/downloads/saplifeline` ([app/api/downloads/saplifeline/route.ts](file:///Users/apple/projects/ims-revamp/app/api/downloads/saplifeline/route.ts)) — serves any file prefixed `saplifeline*` placed in `public/downloads/` *(pending binary upload from user)*.
   - **SAP Check 3 (if `dialog_not_opening`):** Explains OS-level hang from repeated double-clicks on slow PCs and advises PC restart (with inline `RestartPrepBanner`).
   - **Self-Resolved Check / Screenshot Guidance:** Marks resolved cleanly (`Yes — ECC Production & SAP Login open now!` or `Yes — Dialog, ECC Production & SAP Login open!`) only on valid recovery paths without forcing an unnecessary incident.
   - **iLink Check:** Desktop shortcut presence (`present` vs `missing`) + frozen-window / Windows sign-out tip.
   - **Suggested Incident Type Switcher:** One-click button (`Switch Type to INTERNET / SAP CONNECTIVITY / NETWORK`) preserving all triage progress when incident type stays in connectivity category.
   - **Sequential Admin Summary:** Generates numbered `--- Connectivity Triage Log ---` lines appended verbatim to `payload.description` so Admins see every check performed in order.

---

### Topic 7 — Biometric Troubleshooter & Privacy-Blurred SMS OTP Guide (`phase-4-tailwind`, uncommitted)

Triggered when `isBiometricIncidentType(incidentType)` is true (`typeName.toLowerCase().includes("biometric")`).

1. **[BiometricTroubleshooter.tsx](file:///Users/apple/projects/ims-revamp/components/raise/biometric/BiometricTroubleshooter.tsx) — Three Symptom Branches + Non-Blocking *Skip & Raise Directly*:**
   - **Branch 1 (`portal_not_opening` — Portal Login Page Not Appearing):**
     - Notes DSP Intranet is already working (user signed into IMS).
     - **Step A:** Windows OS version (`win10_11` / `win8` / `win7`) with `⊞ Win + Pause / Break` shortcut hint to view OS + 32/64-bit. If `win7` + `chrome`, warns Chrome is EOL on Windows 7 and advises Edge or Firefox (noting Firefox uses its own `Settings → General → Network Settings` proxy).
     - **Step B (98% Confirmed Fix):** Replace Proxy Exceptions with clickable copy chip `10.*;128.*;www.dsp.com;*.saildsp.co.*`, open `WindowsProxyGuideModal`, and click `OK` sequentially.
     - **Step C:** Clear Google Chrome history (`Ctrl + H` → *Clear/Delete browsing data* → *All time* / *Advanced* tab → tick all boxes → *Clear data* → close Chrome completely → reopen `www.dsp.com` → click **Biometric** link), with inline **Save Progress Before Closing Chrome** (`RestartPrepBanner`).
   - **Branch 2 (`login_fails` — Login Fails With Correct Password):**
     - Explains `ESS`, `IMS`, and `Biometric` share one credential, and password is valid (since IMS login succeeded).
     - Advises raising via a **colleague's IMS login** so the user doesn't lock out their own IMS session when Admin resets ESS password; provides a **"Log Out Now So a Colleague Can Sign In"** button (`clearTabSession()` + `clearServerRestartPass()` + `signOut`) or colleague 6-digit Ticket No. input.
     - Enforces acknowledgement of mandatory post-reset instructions: *log in to ESS with temporary default password → change immediately (cannot match last 5 passwords) → wait **at least 30 minutes** before attempting Biometric login*.
   - **Branch 3 (`otp_not_received` — OTP SMS Not Received on Mobile):**
     - **OTP Check 1:** Restart mobile phone and clean overcrowded SMS inbox.
     - **OTP Check 2:** Open Google Messages → tap top-right **Profile Icon** → **Spam and blocked** → tap OTP SMS → **Report as safe / Not spam**.

2. **Privacy-Blurred Google Messages Guide ([OtpSpamGuideModal.tsx](file:///Users/apple/projects/ims-revamp/components/raise/biometric/OtpSpamGuideModal.tsx)):**
   - Displays 2 `502×1024` programmatic multi-pass box-blurred JPEGs with click-to-zoom lightbox:
     - [sms-step-1-profile-icon.jpg](file:///Users/apple/projects/ims-revamp/public/images/biometric-guide/sms-step-1-profile-icon.jpg): Keeps **Google Messages** title & Profile Icon ring crisp while blurring all message rows, sender names, numbers, and inner avatar pixels.
     - [sms-step-2-spam-blocked.jpg](file:///Users/apple/projects/ims-revamp/public/images/biometric-guide/sms-step-2-spam-blocked.jpg): Heavily blurs account card (name, Gmail address, avatar) and neighboring menu rows while keeping **`Spam and blocked`** razor sharp.

---

### Topic 8 — Server-Saved Raise Drafts, 20-Min Restart Pass & 2.8s Spotlight (`phase-4-tailwind`, uncommitted)

Solved the UX problem where restarting the PC or clearing Chrome cookies (`Ctrl + H`) during troubleshooting forced users to re-sign-in, re-navigate, and redo every selection:

1. **Database Storage (`raise_drafts` Table — 4-Hour TTL):**
   - Entity `RaiseDraft` added to [lib/db/entities.ts](file:///Users/apple/projects/ims-revamp/lib/db/entities.ts) and SQL schemas (`sql/oracle/01_schema.sql`, `sql/postgres/02_typeorm_copy_schema.sql`).
   - Postgres runtime auto-creation guard in [lib/db/postgres/draftStore.ts](file:///Users/apple/projects/ims-revamp/lib/db/postgres/draftStore.ts) (`ensureRaiseDraftsTable`, idempotent `CREATE TABLE IF NOT EXISTS` cached per schema).
   - Oracle-portable CRUD in [lib/raiseDraftRepo.ts](file:///Users/apple/projects/ims-revamp/lib/raiseDraftRepo.ts): `getActiveRaiseDraft`, `upsertRaiseDraft`, `consumeRaiseDraftRestartPass`, `deleteRaiseDraft`.

2. **Authenticated APIs & Scoped Restart Pass Security:**
   - [app/api/raise-draft/route.ts](file:///Users/apple/projects/ims-revamp/app/api/raise-draft/route.ts): `GET` / `PUT` (`MAX_DRAFT_BYTES = 32_768`, optional `issueRestartPass: true`) / `DELETE`.
   - [lib/restartPass.ts](file:///Users/apple/projects/ims-revamp/lib/restartPass.ts): Mints & timing-safe verifies HMAC-SHA256 tokens (`{ sub, jti, exp }`) signed with `NEXTAUTH_SECRET`, stored in an `HttpOnly`, `SameSite=Lax`, 20-minute cookie (`RESTART_PASS_COOKIE`, `RESTART_PASS_SECONDS = 1200`).
   - [app/api/raise-draft/restart-pass/route.ts](file:///Users/apple/projects/ims-revamp/app/api/raise-draft/restart-pass/route.ts): `POST` verifies cookie signature + expiry + authenticated user match, atomically clears `restart_jti` in DB (single-use), and clears cookie.

3. **Zero-Click Return & 2.8-Second Visual Spotlight:**
   - **Auto-Save:** `RaiseIncidentForm.tsx` debounces (`650ms`) meaningful changes to `PUT /api/raise-draft` AND flushes synchronously via `fetch(..., { keepalive: true })` on `pagehide`.
   - **Intranet Entry ([app/enter/route.ts](file:///Users/apple/projects/ims-revamp/app/enter/route.ts)):** Checks `getActiveRaiseDraft(user.id)` — redirects `303` directly to `/raise?resume=1` instead of `/` when a draft exists.
   - **Credentials Login ([app/login/page.tsx](file:///Users/apple/projects/ims-revamp/app/login/page.tsx)):** Checks `GET /api/raise-draft` on sign-in and routes directly to `/raise?resume=1` if active.
   - **PC Restart Restore ([lib/tabSession.ts](file:///Users/apple/projects/ims-revamp/lib/tabSession.ts) & [components/AuthGuard.tsx](file:///Users/apple/projects/ims-revamp/components/AuthGuard.tsx)):** When an armed Restart Pass is redeemed via `/api/raise-draft/restart-pass`, bypasses re-login once and navigates to `/raise?resume=1`. Normal tab closes without pressing `RestartPrepBanner` still auto-logout.
   - **Hydration & Highlight:** `/raise` restores all form + Connectivity + Biometric states, displays a dismissible resume banner (*Locate Step* / *Start Fresh*), scrolls smoothly to `lastAnchor`, and applies `.resume-spotlight` ([app/globals.css](file:///Users/apple/projects/ims-revamp/app/globals.css#L431-L472)) for **2.8s** (`prefers-reduced-motion` static fallback included).
   - **Cleanup:** Drafts are deleted on successful incident submission ([app/(main)/raise/page.tsx](file:///Users/apple/projects/ims-revamp/app/(main)/raise/page.tsx)) or **Start Fresh** / **Reset Form**.

---

## 3. Verified Commands & Test Results

Last executed cleanly on `2026-12-05` after all edits:
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npm run lint` (`eslint .`): **0 errors** *(1 pre-existing warning in `eslint.config.mjs`)*
- `npm test` (`node --import ./lib/test-alias.mjs --test "lib/**/*.test.mjs" "lib/**/*.test.ts"`): **72 / 72 passing** (`0` failed, `0` skipped), including:
  - [lib/api-guard.test.mjs](file:///Users/apple/projects/ims-revamp/lib/api-guard.test.mjs)
  - [lib/db/portability-guard.test.mjs](file:///Users/apple/projects/ims-revamp/lib/db/portability-guard.test.mjs) *(includes `lib/raiseDraftRepo.ts` & `RaiseDraft` entity checks)*
  - [lib/restartPass.test.ts](file:///Users/apple/projects/ims-revamp/lib/restartPass.test.ts)
  - `lib/db/transformers.test.ts`, `lib/incident-access.ts`, `lib/incident-repo-typeorm.test.ts`, `lib/original-choice.ts`, `lib/verifyEmployee.ts`

---

## 4. Immediate Next Steps & Remaining Modernization Backlog

### Immediate Actions Before Next Commit
1. **Downloads (done on the development Mac 2026-12-06):** the SAPLIFELINE patch (`saplifeline*`) and the two Chrome installers (`ChromeStandaloneSetup64*`, `ChromeStandaloneSetup32*`) live in the top-level `downloads/` folder (see `downloads/README.md`), NOT in `public/` and NOT in Git (public repository, large files, internal patch). They must be placed by hand on every machine that runs IMS; the routes return a clean 404 notice until then. A Vercel deployment does not have them.
2. **Live Browser End-to-End QA on `/raise` (`http://localhost:3000/raise`):**
   - Verify `SAP PASSWORD` single/multi-user flows.
   - Verify `NETWORK`, `INTERNET`, `SAP CONNECTIVITY`, and `iLink` branches + Windows Proxy 5-step modal + vertical RJ-45 LED visual.
   - Verify `BIOMETRIC` branches + Chrome cache instructions + blurred OTP `Spam and blocked` modal.
   - Verify **Save Progress & Prepare for PC Restart**, close/reopen Chrome (and Intranet `/enter` entry), confirm auto-resume to `/raise?resume=1` and 2.8s `.resume-spotlight` ring.
   - Verify idle tab/browser close *without* clicking Restart Pass still triggers auto-logout to `/login`.
3. **Commit `phase-4-tailwind` Work & Push `main` When Ready:** Commit current tested changes on `phase-4-tailwind` (and decide when to push local `main` `f1b2b8c` + `phase-4-tailwind` to `origin`).

### Remaining Phase 4 & Phase 5 Work (`@mui/*` Removal Targets)
Files still importing `@mui/*` or `@emotion/*` that need Tailwind CSS 4.3 + Radix UI + TanStack Table migration:

- **Next Recommended Screen:** [app/(main)/search/page.tsx](file:///Users/apple/projects/ims-revamp/app/(main)/search/page.tsx), `components/IncidentSearchForm.tsx`, `components/IncidentDataGrid.tsx` *(also close Phase 4/5 small issue #1 in `IMS_MODERNIZATION_PLAN.md`: empty results showing `Showing 1–0 of 0` / `Page 1 of 0`)*.
- **Incident Details & Modals:** `app/(main)/incidents/[id]/page.tsx`, `components/IncidentHeader.tsx`, `components/IncidentDetailsCard.tsx`, `components/IncidentActionForm.tsx`, `components/IncidentAuditTrail.tsx`, `components/EditableComment.tsx`, `components/DescriptionModal.tsx`, `components/ResetPasswordModal.tsx`, `components/ResolutionDialog.tsx`, `components/SapPasswordResetModal.tsx`, `components/EtlReferralModal.tsx`, `components/TelecomReferralModal.tsx`.
- **Remaining Role Dashboards:** `components/BiometricAMCDashboard.tsx`, `components/ETLDashboard.tsx`, `components/NetworkAMCDashboard.tsx`, `components/TelecomDashboard.tsx`.
- **Theme Infrastructure Cleanup:** `app/ThemeRegistry.tsx`, `app/providers.tsx`, `app/theme.ts`, and final removal of `@mui/*` and `@emotion/*` dependencies from `package.json`.
- **Phase 5 Performance Optimization:** Server-side aggregated dashboard counts + paginated queries (see Section 8 of [IMS_MODERNIZATION_PLAN.md](file:///Users/apple/projects/ims-revamp/IMS_MODERNIZATION_PLAN.md#L131-L138)).
