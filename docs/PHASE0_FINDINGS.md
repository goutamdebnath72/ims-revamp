# Phase 0, step 1: what I found in IMS (read-only survey)

> Written 2 Dec 2026. Nothing in IMS was changed to produce this; it is a reading of the code and of what git tracks.
> Written for: the owner of IMS. Each item says what to do and what I need from him. Nothing is deleted or fixed until he confirms.
> Belongs to `IMS_MODERNIZATION_PLAN.md`, phase 0 ("safety net and clean-up").

---

## 1. Problems found that matter more than the plan's order

These are not about style. They are about who can see or change what, today, on the live site. I list them first because phase 0 is the right time to catch them, and each has a small, safe fix with a test.

| # | Finding | Why it matters | Suggested fix |
|---|---|---|---|
| S1 | **Two database dumps are tracked in git: `backup.sql` and `my_backup.sql`, and the repository is public.** `my_backup.sql` holds the old IMS database: 30 user rows (ticket numbers, names, e-mail addresses, SAIL P.Nos, contact numbers and their password hashes), 129 audit entries, and the old database's login tables. They were committed in "feat(auth): Phase 1 complete". | Anyone on the internet can read them. A password hash made from a SAIL P.No. (the first password of every account) is guessable. Deleting the files from the next commit does **not** remove them from the history. | Remove both files from the project; **purge them from the history** (the same rewrite-and-force-push we did for the commit messages, with a backup first); and, since a copy has already been public, treat those 30 old IMS passwords as known (the live IMS no longer uses them: it uses the intranet password, but anyone who reused that password elsewhere should change it). |
| S2 | `hash-checker.js` (tracked) holds a literal password-like value ("The password for your admin account"). `hash-password.js`, `check-db.js`, `test-resend.js` and `env.prisma.template` are also tracked at the root. | The value may be a real P.No. or password. | Remove them from the project; purge from the history with S1. The older history is also known to hold a Resend key and old secrets (my note of 26 Nov): rotate that key if it has not been rotated. |
| S3 | **`PATCH /api/incidents/[id]` checks only that somebody is signed in.** It does not check the role or whether the incident is the person's own. | Any signed-in employee who knows or guesses an incident number can change its status, type or priority, resolve it or close it. | Allow it only for the roles that may act on that incident (admin and sys admin; Telecom and ETL for their referrals; the requestor only for the "accept and close" and "re-open" actions), the same rules the screens already follow. |
| S4 | **`PATCH /api/audit-entries/[id]`** (editing an audit comment) has a session check but no role or author check. | Any signed-in employee can rewrite any comment of the audit trail by its id. The audit trail is the record. | Only the author of the entry, and only inside the time the screen allows. |
| S5 | **`GET /api/incidents/[id]` needs no sign-in at all.** | Anyone who guesses an incident number reads its description, the requestor's name and department, and its trail. | Require a session and the same visibility rule the lists use. |
| S6 | `GET /api/incidents` reads `session.user` even when there is no session. | A signed-out call ends in a server error (500) instead of a clean 401. | Return 401. |
| S7 | `GET /api/incident-types` and `GET /api/departments` need no sign-in. | Low risk (the lists are not secret), but an open route should be a decision, not an accident. | Require a session. |
| S8 | An incident id is a time stamp plus **four random hex digits** (`Math.random`). | Fine for neighbours in time, but it is a guessable pattern, which makes S3 and S5 easier to use. | Keep the readable id, but never rely on it as a secret; fixing S3 and S5 is what matters. |
| S9 | The home dashboards' "Team Availability" card shows **invented names** ("on leave" and "available") from `lib/team-availability.js`. | A real user may read it as true. | Remove the card, or feed it from the intranet's real roster (your decision). |

**My suggestion:** do S1 and S2 first (they are about what is public now), then S3 to S7 as one small change with a test for each rule, written *before* the fix so that it fails first. None of these changes a screen.

## 2. A gap that stops the AI work (and any analysis)

When an admin corrects an incident's type, **the type the user first chose is lost**: the audit line says only "Incident Type changed to X". So today nobody can say which wrong types users choose most. Fix, small and additive: write a **"Created" audit entry** at creation with the chosen type and priority, and keep the user's first choice in two new columns. This belongs to phase 2 (the migration), but it can be done earlier, and every day it waits is data lost for `AI_OPPORTUNITIES.md`.

## 3. The clean-up ledger (to confirm item by item, as the plan requires)

"Imported by" means another project file imports it (checked by reading every import in `app`, `components`, `context`, `hooks`, `lib`, `utils`, `emails`, `scripts` and `prisma`).

| # | Item | What I found | Proposed action |
|---|---|---|---|
| C1 | `lib/incident-repo-kv.js`, `lib/incident-repo-local.js`, `lib/incidents.json` | Used only by the selector `lib/incident-repo.js`, which is hard-coded to `'prisma'`. Pulls in `@vercel/kv`. | Delete the three files; make `incident-repo.js` export the Prisma functions directly; remove `@vercel/kv`. |
| C2 | `incident-repo.js` **at the project root** | An older Vercel-KV version that seeds from `lib/incidents.json`; every import in the application goes to `@/lib/incident-repo`, none to this file. | Delete. |
| C3 | `components/ActionFormContainer.jsx` | Imported by nothing. | Delete. |
| C4 | `context/IncidentContext.jsx` | Imported by nothing. | Delete. |
| C5 | `lib/biometric-amc.js` | Imported by nothing. | Delete. |
| C6 | `lib/citusers.js` (399 lines), most of `lib/departments.js` (301 lines), `prisma/seed.js` | Used only by the seed script: the old hand-made user and department lists. The intranet is now the source of both. | Delete after you confirm the seed is never run again; keep only what `RaiseIncidentForm` and the search page still read from `departments.js`. |
| C7 | `lib/network-amc.js` | Imported only by `context/DashboardFilterContext.jsx`. | Keep for now; look at it again when the vendor dashboards are rebuilt. |
| C8 | `scripts/finalize-amc-migration.js`, `update-amc-names.js`, `update-roles.js`, `test-db.js` | One-off migration helpers; nothing imports them; `test-db.js` calls the removed selector. | Delete (their work is done and recorded). |
| C9 | Root files `hash-checker.js`, `hash-password.js`, `check-db.js`, `test-resend.js`, `env.prisma.template` | See S2. | Delete with the history purge. |
| C10 | `prisma/migrations/*` | Seven old migrations of the old database. The plan says never to run `prisma migrate` against the shared database. | Keep as history until phase 2 replaces Prisma, then delete the folder. |
| C11 | Libraries in `package.json` that no file uses: **`html2canvas`, `framer-motion`, `@fortawesome/*` (three packages), `@prisma/extension-accelerate`** | The plan assumed two icon sets; only MUI icons are used. | Remove the five (you run the install). |
| C12 | `bcrypt` (native) | Used only in `lib/verifyEmployee.test.mjs`; the application uses `bcryptjs`. | Remove `bcrypt`; make the test use `bcryptjs`. |
| C13 | `react-email` and `@react-email/components` and `resend` | **Used**: `emails/PasswordResetNotification.jsx` and the change-ESS-password route send a mail. | Keep. (Their key is the S2 question.) |

## 4. The tests phase 0 should write (before anything is changed)

IMS has one test file today (`lib/verifyEmployee.test.mjs`). I propose to add, first as pure-logic tests that need no database and no server:

1. **Status flow:** New becomes Processed on the first admin action; a Telecom referral becomes "Pending Telecom Action"; Resolved, Closed, and re-opening (Resolved to Processed unlocks the type and priority).
2. **Visibility of lists by role** (`filterIncidents` and the role filters of the repository): standard user, admin, sys admin, Telecom, ETL, network vendor (never sees "New"), biometric vendor.
3. **Type and priority locks:** the first change locks; "unlock type" opens it; a second change while locked does nothing.
4. **System incident types** (the 15 in `SYSTEM_INCIDENT_TYPES`) are recognised in any letter case.
5. **Raising rules:** an ESS-password incident for oneself is refused; the contact number is a 5-digit PAX, or a 943479-prefixed 10-digit CUG for an executive; the job title at most 25 characters.
6. **The three sign-in paths** (an employee through the intranet's password; the intranet button's one-time code; a vendor), and that a vendor can never use an employee path.
7. **The access rules of S3 to S7**, as tests that **fail today** and pass after the fix.

They need a way to run (Node's built-in test runner, with a small loader for the `@/` import alias, so **no new package is needed**). Then the baseline screenshots for each of the seven roles.

## 5. What I need from you now

1. **S1/S2:** may I prepare the removal of the dump and secret files and the history purge (a backup bundle first, the same script style as before; the force-push is yours)? And do you want the 30 old IMS users informed?
2. **S3 to S7:** may I write the failing access tests first, then the fix? (This changes no screen.)
3. **C1 to C12:** confirm, or strike, each deletion of section 3. A quick "all as proposed" is enough if you agree.
4. **S9:** remove the invented team-availability card, or feed it real data?
5. The count I asked for in `AI_OPPORTUNITIES.md`, section 7 (so the AI plan rests on facts), and, when you can, your troubleshooting sequences for the ten commonest types.

---

## 6. What was done on 2 Dec 2026 (my decisions of that day, carried out)

I decided: the public dumps are not a concern (no history purge); remove every piece of dead code, unused file and unused library, and Vercel KV; keep the invented Team Availability card (it is a demonstration for senior management); keep the type the user first chose; AI stays a noted list (`AI_OPPORTUNITIES.md`), nothing built.

| Item | Done |
|---|---|
| S3, S4, S5, S6, S7 (open incident routes) | `lib/incident-access.js` holds who may see and who may change an incident, from what the screens already do; `app/api/incidents/[id]/route.js` uses it for GET and PATCH (including the edit of an audit comment); `GET /api/incidents`, `/api/incident-types` and `/api/departments` need a sign-in. Tests: `lib/incident-access.test.mjs` (17) and `lib/api-guard.test.mjs` (a scan that fails when any route forgets the sign-in check; it failed on the old routes before the fix). `/api/audit-entries/[id]` is deleted (nothing used it: the screens edit a comment through the incident route). |
| S1, S2, C9 | The two dumps and the five root helper files are deleted from the project. Their history is left alone, as decided. |
| C1 to C6, C8 | Deleted: the KV and local back ends, `lib/incidents.json`, the root `incident-repo.js`, `ActionFormContainer`, `IncidentContext`, `lib/biometric-amc.js`, `lib/network-amc.js` (it turned out that nothing imported it; my first note was wrong), `lib/citusers.js`, `lib/departments.js`, `lib/incident-types.js`, `prisma/seed.js`, the four one-off scripts. `lib/incident-repo.js` stays as a thin re-export of the Prisma repository (it is the plug of phase 2). |
| C10 | The seven old Prisma migrations are deleted, with the `db:dev`, `db:deploy`, `db:reset`, `db:status` and `db:seed` scripts (the plan forbids `prisma migrate` against the shared database, and `db:reset` would wipe it). |
| C11, C12 | Removed from `package.json`: the three FontAwesome packages, `framer-motion`, `@prisma/extension-accelerate`, `@vercel/kv`, `bcrypt`, `react-email` (the preview tool; `@react-email/components` stays), `@types/bcryptjs`, `dotenv` (only the deleted scripts used it). `html2canvas` is removed from my list, but `jspdf` still pulls it in as its own optional dependency, which is correct. |
| Public files | The five default Next.js pictures and four unused user pictures are deleted. |
| The lost first choice | `sql/01_original_choice.sql` adds `original_type` and `original_priority` to `ims.incidents` and fills them for incidents never corrected; new incidents write them at creation; the first correction of an older incident writes them when certain (`lib/original-choice.js`, tested). The audit line now says `changed from "X" to "Y"`. The "Full Details" tab shows "Type chosen by the user" and "Priority chosen by the user" when an admin changed them. |
| S9 | Kept as it is (decided). |
| README | Replaced the Next.js boilerplate with a real one. |

Checked: `npm test` (37 tests), a production build in a throwaway copy with the removed packages deleted from it, and the answers of the signed-out routes (401) on a throwaway server. Not checked, because it needs the live database and real sessions: each role's screens. That is the baseline-screenshot work still to do.

### Added later on 2 Dec 2026: the rule tests, and one more hole found by them

- `lib/incident-flow.test.mjs` (24 tests) pins today's business rules by running the real functions of `lib/incident-repo-prisma.js` against a fake database object: the status flow (New to Processed, referral to Telecom, resolve, close, re-open), the type and priority locks and unlocking, the first choice that is kept, the audit lines, creating an incident, and what each role's list asks the database for. `npm test` now runs everything (61 tests, no database, no server); the `@/` import alias is taught to Node's test runner by `lib/test-alias.mjs` (no new package).
- **Found by writing the tests (S10):** in `getAllIncidents` a status asked for in the address (`?status=New`) replaced the statuses a role may see, so the network vendor, the biometric vendor, Telecom and ETL could list incidents their screens never show (for example New ones). Fixed: a status asked for can narrow what a role sees, never widen it (`narrowStatus`); the test failed before the fix. One side effect: the biometric vendor's default list no longer includes "Pending Telecom Action" (a Biometric incident is never in that state for that role).
- The update normalisation of the route (referral to Telecom; first action makes a New incident Processed) moved unchanged into `lib/incident-flow.js` so that it can be tested.
- Not done: the sign-in paths are covered by `lib/verifyEmployee.test.mjs` (33 tests); the role that follows from a department is decided by the intranet's department table and `lib/syncEmployee.js`, which needs the database; it is left for the baseline run with the real sessions. The baseline screenshots are the owner's own of 2 Dec 2026 (six roles; the standard employee's is still missing).
