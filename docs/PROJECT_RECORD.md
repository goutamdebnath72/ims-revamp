# IMS project record: what was done, how, and what was thrown away

This is the long record of the IMS rebuild for Durgapur Steel Plant (DSP), written for me and for the next developer. It covers the original build (2025), the big rebuild (November and December 2026), the decisions, the things I discarded and why, and the rules I work by.

Companion files: `IMS_MODERNIZATION_PLAN.md` (the plan and the phase list), `INSTALLERS_ON_VERCEL.md` (the installer downloads, in detail), `downloads/README.md` (names of the installer files), `docs/AI_OPPORTUNITIES.md`.

The repository is **public**. So this record has no passwords, tokens, server addresses, phone numbers or personal data, and it must stay that way.

Record last updated: 2026-12-14. Latest IMS commit at that time: `ab01e50`.

---

## 1. The set of apps

IMS (Incident Management System) is one of three apps that share one database and one sign-in (the employee ticket number is the common key). Each app is its own repository on GitHub under `goutamdebnath72`.

| App | Folder on my Mac | Dev port | Purpose |
| --- | --- | --- | --- |
| `ims-revamp` (this one) | `/Users/apple/projects/ims-revamp` | 3002 | IT and Telecom incidents: raise, track, refer, report, close |
| `dsp-ess` | `/Users/apple/projects/dsp-ess` | 3001 | Employee Self Service (payslips, claims, township layout map and more) |
| `dsp-intranet` | `/Users/apple/projects/dsp-intranet` | 3000 | The intranet, with the search bar and the admin tools |
| `dsp-shared` | `/Users/apple/projects/dsp-shared` | none | One place for everything the three apps use in common |

Hosting is Vercel (free plan), functions run in Singapore next to the database (commit `12db5d8`, because sign-in was slow). Database: PostgreSQL on Supabase. The data layer is written so that it can later move to Oracle (see section 7 of the modernisation plan).

## 2. How the work is organised (rules I work by)

These are my standing rules. A future developer or assistant should follow them.

1. **Shared code lives once, in `dsp-shared`.** Never copy a file between apps. Order of work: push `dsp-shared` first, then update the lock in each app (`npm run shared:update` in the intranet and ESS; in IMS use `npm update dsp-shared`). If an app is pushed before `dsp-shared`, the Vercel build fails.
2. **Three strict UI rules.** (a) Maximum modularization and sharing. (b) Dynamic sizes: only `rem` or a share of the screen, no `px` except 1px hairlines and media-query breakpoints; a sizing guard test fails on any `px`. (c) A modern, jaw-dropping UI that still looks like the pages already built (glass cards, same tile, chip and press style, same page title style as the dashboard).
3. **One scale for all apps.** `dsp-shared/src/sizeScale.css` sets the root font size for IMS, ESS and the intranet, so all look the same on every monitor.
4. **A back button on every page** where going back makes sense: a "<" icon button in the shared `PageHeader`, in the same place everywhere.
5. **One page at a time.** A page is rebuilt, shown on my dev server, refined over my feedback, and committed only after I say so. Alternatives are added as switchable modules; what I approved is never replaced.
6. **Commit and push only when I ask.** Commit messages end with the co-author line.
7. **Never write to the live database from the assistant.** Reading is fine. Every SQL change is a numbered file in `sql/postgres/` that I run myself in the Supabase SQL editor; the assistant copies it to the clipboard (`pbcopy`) and shows the command.
8. **Terminal commands** given to me start with `cd <project root> &&` and use absolute paths only.
9. **Never print secrets** (passwords, tokens, `.env.local` lines). Only say whether they exist.
10. **Never stop my dev servers.** Only processes started for a test are stopped, by their own id.
11. **Test on a throwaway copy** when a test could change anything.
12. **Judge a request against the whole system.** If an instruction would break the bigger business logic, do the logically right thing and say why.
13. **Do not over-warn DSP users.** Many are not fluent in English. Use the simplest words and avoid extra warnings that confuse.
14. **Comments and documents are in my own first-person voice.**

## 3. Timeline

### 3.1 First build (June to October 2025)

Created from Create Next App with Material UI (MUI). Built in this order:

- June 2025: Search and Archive page, Raise Incident form, user menu, incident details page with audit trail, PDF report, star ratings.
- July 2025: role-based access (standard user, admin, vendor roles, Telecom, ETL, Biometric vendor), dashboard with charts, filtering and sorting, move from files to Vercel KV, then to the database.
- August 2025: Prisma and PostgreSQL, user-facing resolution workflow, Telecom workflow, flexible sign-in page that looks the same on small and big monitors.
- September 2025: Telecom referral, ETL referral, SAP password reset workflow, generic and role dashboards, global loading overlay, layouts tuned for screens from 600 to 2560 pixels wide, priority chart.
- October 2025: Next.js upgraded for a security fix.

### 3.2 The revamp (November to December 2026)

IMS joined the intranet (shared sign-in and shared people table) and was rebuilt in phases (details in `IMS_MODERNIZATION_PLAN.md`).

| Date | Commit | What |
| --- | --- | --- |
| 2026-11-26 | `696fee0` | IMS joins the intranet: one password for every employee, roles from the department, vendor accounts in their own table, one-time-code door for the intranet button, data in the intranet database (own `ims` schema). |
| 2026-11-27 | `12db5d8` | Vercel functions run in Singapore. |
| 2026-12-02 | `52c1fe1` | Phase 0: safety net, access fixes, clean-up. |
| 2026-12-02 | `ded11e1` | Phase 1: Next.js 16 and React 19. |
| 2026-12-03 | `2ff09b2` | Phase 2: Prisma replaced by an Oracle-portable TypeORM data layer. |
| 2026-12-03 | `b18ef0f` | Phase 3: the whole code base in strict TypeScript. |
| 2026-12-04 | `bd6e61d`, `f1b2b8c` | Phase 4 begins: theme, faster sign-in, embossed sign-in, Raise Incident page on Tailwind with step-gated cards. |
| 2026-12-05 to 07 | `35f12df` ... `5557f36` | Round embossed sign-in card (also in ESS), drafts and guides on /raise, sign-in locked by a fingerprint test, one shared picture gallery, one shared profile picture, picture protection, guide pictures open in a larger window, sign-in settle effect. |
| 2026-12-08 | `43a9f8b`, `dfa0cbf`, `957ce71` | Search and Archive rebuilt; incident details page rebuilt; team dashboards (Telecom, ETL, Network AMC, Biometric AMC) rebuilt as one role dashboard. |
| 2026-12-09 | `be76a80`, `fc2e9a8` | PAX directory check and the Raise form prefill rules; one ticket-number and contact-number rule. |
| 2026-12-10 | `2723529` ... `613c57b` | Results table columns, security headers and wrong-password limit, the slide switch, CCTV self-check, power-cut and modem questions in the Network check. |
| 2026-12-11 | `1fa6b04` ... `a9896ae` | Redesigned dashboard cards and charts, shared pixel theme switch. |
| 2026-12-12 | `fdb525f` | Troubleshooting before referral, field reports, closing rules, incident pictures, new-incident alert, grammar check, C&IT role roster and live role, CCTV, BAMS, PC-start and SRM Portal self-checks, Refer to SP Admin. |
| 2026-12-13 | `d880b11`, `bd80a7e` | SAP GUI Installation check and three PDF guides renewed from my real pictures and files; the check flow after the installation. |
| 2026-12-13 | `30066f0` | Pictures in the guide window enlarge on a click; sensitive details blurred in 7 pictures; PDFs rebuilt. |
| 2026-12-14 | `ab01e50` | Installers also work on Vercel (private GitHub Release). See `INSTALLERS_ON_VERCEL.md`. |
| 2026-12-15 | 56aa3ad (dsp-shared e8a8cb7) | One error log for the Intranet, ESS and IMS, with the browser's console.error / console.warn and failed API calls. Written in detail in `docs/ERROR_LOG_ALL_APPS.md` of the dsp-shared project. The notes of the project were gathered in this `docs/` folder (index: `docs/README.md`). |
| 2026-12-17 | `158bff4` (first try), then the owner's own rule | The first reply of an admin, for EVERY incident type: the admin alone judges (no program, no AI) with one question, "Is the caller's problem clear to you?" Clear / Doubtful. Clear: nothing more is written; Submit Update sends "Issue understood: Clear, as the caller described it." after the call line, the incident becomes Processed, the type and priority open, and the next steps appear (for a SAP or ESS password incident the Reset button, which stays until the password is reset). Doubtful: choose how the doubt is cleared (phone call with the caller, talk with a sup-admin), then write the issue and the action planned, as before. The race rule still sees a clear reply as a first reply. The filled-in form of the first try was removed (`lib/quick-reset.ts`, `QuickResetNote.tsx`). The SAP reset route refuses a Resolved or Closed incident, like the ESS one. A line under the type and priority says they open after the first reply. The SAP reset dialog says SAP is not connected, so the reset is only recorded. Files: `lib/field-report.ts` (`CLEAR_WORDS`, `composeFirstReply`, `firstReplyProblem`), `components/incident/action/FirstReplyForm.tsx`. 480 tests pass. |
| 2026-12-17 | (not yet pushed) | The three answers of the person who raised an incident once the support team has taken it up (Processed): **Resolved** (words + stars; the incident becomes Resolved and needs no further confirmation; a thank-you card with a re-open form), **Not resolved** (words; the incident stays open, the admin sees an amber message and the Reset button comes back if the reset did not work), **Close incident** (a reason + words; the dialog says closing is not the same as resolved, and warns when support has already acted). The free comment box and the dead Submit Update button are gone from that state. The server accepts only these action words from the person (`lib/requestor-answer.ts`), so nobody can write an audit line of their own. After a re-open or a 'not solved' the person's form waits for the support team's next entry and then opens again (before, a re-open held it for good). Files: `lib/requestor-answer.ts`, `components/incident/dialogs/RequestorAnswerDialog.tsx`, `components/incident/action/ResolvedCard.tsx`, `ReopenForm.tsx`. 483 tests pass. |
| 2026-12-17 | (not yet pushed) | When the admin has given the solution, the caller answers first (`lib/solution-wait.ts`). A solution is: a password reset, a complete "Report: Solved" (Telecom, ETL, a vendor), or the admin's own new button "Solution given" (he files the issue found and the solution provided; the status stays Processed). While it stands, for 3 days (`SOLUTION_WAIT_DAYS`): the caller sees Resolved / Not resolved / Close (before it, only the comment box and Close), and the admin's form is OFF on the screen and on the server (box, Submit, Resolve, referrals, close). It opens again when the caller says Not resolved, or re-opens (a new round: the Reset button is back and the admin sees the caller's words), or after 3 days without an answer (the button then says Resolve Incident again; Close as "User Unresponsive" also works). If the caller Closes first, the incident is Closed and the admin's job is dropped. The server refuses the caller's Resolved / Not resolved until a solution stands. Clear / Doubtful buttons are green / amber (shared SegmentedControl `tone`). 487 tests pass. |
| 2026-12-18 | see git log | The night shift and the incident number, made one module (`lib/shift-day.ts`). The number is now the REAL date and time of raising in India ("yyyyMMddHHmmss"): 1:30 AM on 18 Dec is 20261218013000, so the numbers sort in the order the incidents came even as plain text (before, the date stepped back one day before 6:00 AM, which put 20261216013000 below 20261216133000 although it was raised later). Numbers already given are unchanged. The SHIFT DAY (the date steps back one day before 6:00 AM, the real clock kept) stays in its own field `shift_date`, and nothing is written as 13 or 25 o'clock. Lists still sort by `reported_on`. One fault found on the dashboard: a date range with a shift chosen was counted on the calendar day, so "17 Dec, shift C" showed broken pieces (12-6 AM and 10 PM-12 AM of the 17th); with a shift chosen the range is now counted on `shift_date`, without a shift on the real day as before (`rangeColumn`). |
| 2026-12-18 | see git log | Incident times were 5 hours 30 minutes late for incidents raised from an Indian laptop (raised 10:11 AM, shown 3:41 PM). Cause: node-pg sends a Date in the wall-clock time of the machine, Postgres drops the offset for `timestamp without time zone`, and the reader (`dataSource.ts`) takes the stored value as UTC; Vercel runs in UTC so the site was always right. Fix: reading and writing as UTC through `installUtcDates(pg)` of dsp-shared (`dsp-shared/utcDates`, the one rule for IMS and the Intranet; sets `parseInputDatesAsUTC` and the OID 1114 reader), called in `lib/db/postgres/dataSource.ts` (test `lib/db/postgres/dates.test.ts`, run it with `TZ=Asia/Kolkata` to see the old fault). `sql/postgres/22_fix_shifted_times.sql` moves the times of the already wrong incidents back (detected by: stored time of day = the time in the incident number). 485 tests pass. |
| 2026-12-18 | see git log | Resolved and Closed are two different endings, not one after the other (`lib/closing-rules.ts`). **Resolved** = the work was done (the caller pressed Resolved with stars, or the admin resolved after the caller's 3 silent days); **Closed** = no solution was needed or possible (the caller pressed Close, or the admin closed a Processed incident with a reason). The "Accept & close" step, the 7-day admin close and the "No response from the user" reason are gone, and so is the `accept_close` action (the server refuses it). The progress line is a fork (`components/incident/details/LifecycleBar.tsx`): Raised and In progress on one line over the first half of the width, then two parallel lines over the second half, one to Resolved (above) and one to Closed (below), each with one plain line saying what it means (`ENDING_HINTS`); the ending reached gets the tick, the other stays empty. The caller of a Resolved incident sees a card (thank-you with stars, or "resolved by the support team") and may re-open it; the admin sees a plain "Resolved" card. The re-open window of 15 days now counts from the ending for both Resolved and Closed (before: Resolved could be re-opened at any time). Ended incidents are changed by nobody but their requestor re-opening. Files: `ResolvedCard.tsx`, `AdminResolvedCard.tsx`. 482 tests pass. |

## 4. Main features and how they are built

### 4.1 Raise Incident (`/raise`) and the self-checks

The person describes a problem and, for many types, answers a guided check first. Many incidents are solved by the check, and what the check found is written into the incident description so the administrator does not start from zero.

- Pure rules live in `lib/*.ts` with tests (the test runner cannot import `.tsx`). Screens are in `components/raise/...`.
- Every success or failure question is wrapped in `OutcomeGroup`: while unanswered, its buttons wear a thin turning border. The green "fixed" card is one shared `ResolvedExitCard` with one solid exit button that clears the form and the saved draft.
- Drafts are kept for 4 hours per signed-in person, so work survives a PC restart. The notice wording is in `lib/resumeCopy.ts`. A loud "your work is saved" card is shown only where the person leaves the same PC; in a total network outage only a quiet hint is shown (the form is probably open on another PC). The 20-minute "skip sign-in" pass is cancelled (database and cookie) when the person comes back through the intranet's password window (`app/enter/route.ts`), and by sign-out; the sign-in page (`app/login/page.tsx`) holds its card back until it knows whether a saved session or a pass takes the person straight on, so the card is never seen for a moment (2026-12-21).
- **Network and Internet check:** first asks whether the PC starts at all (a PC that does not start is hardware or operating system, so it goes to ETL, not to the network team). Then the four service rows (shared in `lib/connectivity-services.ts`), the modem and load-shedding questions (shared in `lib/connectivity-power.ts`, same for CCTV), and the LAN port lights picture.
- **CCTV check** (`lib/cctv-triage.ts`): all or some cameras; load shedding at the DVR place; DVR seen on a TV (never the network) or on a PC; the PC's four checks; viewer answer. It ends with a verdict line for the administrator. A setup diagram is shown as a guarded picture (no download, hides itself when the window is not active or a screenshot key is used; no web page can stop a photo of the screen).
- **Where a list lives (2026-12-23):** a rule that all three apps need goes in `dsp-shared` (ticket no., contact no., C&IT name, dates, gate codes, PAX matching, designation); what only one app needs lives once inside that app and every screen of it uses it. In IMS the incident-type and department lists are fetched and turned into dropdown choices only by `hooks/useLists.ts` and `lib/list-options.ts` (`lib/list-options.test.ts` fails if a screen asks for them by hand). The Select, SuggestInput and chips stay in IMS `components/ui` because only IMS has them.
- **The incident type is BAMS (was BIOMETRIC), 2026-12-23** (`lib/bams-type.ts`, `sql/postgres/23_bams_incident_type.sql`): one row renamed, so the dropdown and old incidents show BAMS. Every rule that asks "is this the BAMS type?" (raise form check, Biometric AMC list and dashboard, search lock, referral and report rules, incident page) calls `isBamsTypeName` there; it still accepts the old name so code and SQL may go live in either order. `lib/bams-type.test.ts` fails if a name is written by hand again. The team stays "Biometric AMC".
- **Biometric (BAMS) attendance check** (`lib/bams-attendance.ts`): two attendance symptoms and a fixed two-step advice. Contact numbers live only in that file.
- **EPMS password:** C&IT never resets EPMS passwords; the check tells the person to call the HR executive who does it. Only the executive's ticket number and phone are in code (`lib/epms-triage.ts`); name and designation are read live from the database.
- **SAP GUI Installation check** (section 5).
- **Optional pictures** (up to 3 JPEG, shrunk in the browser, EXIF removed) are stored in `ims.incident_images` and seen only by the administrator and the requestor.
- **Prefill rules** (`lib/raise-department.ts`, `raise-contact.ts`, `raise-location.ts`, `raise-subject.ts`): department by department code only; contact number only for executives; locations remembered per person; if the incident is on behalf of another person, everything follows that person. Locations are always capitals.
- **LAN lights, four answers (2026-12-24):** step 5 of the Network check asks what the two small lights show: both off / only the steady light / only the blinking light / both glowing properly (`lib/lan-lights-answer.ts`; the pictures and colours are the admin knowledge's own, `lib/lan-lights-knowledge.ts`; the boxes `components/raise/connectivity/LanLightsChoices.tsx`, the picture follows the answer). No steady light (both off, or only blinking) goes the old way (power at the switch's place, then the Network Team); the steady light on (only steady, or both) goes to the 10-minute wait and second restart. The log line saved with the incident says which of the four was seen. Saved drafts and old incidents keep their `off` / `blinking_ok` values.
- **Job Title starts filled (2026-12-24):** choosing an incident type puts a short title in the Job Title box (e.g. NETWORK: "No network on PC"; `lib/job-title-suggestion.ts`, one text per type, at most 35 letters; OTHERS and unknown types get none). It changes with the type only while the title is empty or still one of those texts; it is kept by the form's one fill-in helper (`components/raise/useAutoFill.ts`, as for Location and Contact Number), so whatever the person wrote, edited or cleared is never replaced until the form is started over.
- **PAX directory:** one master list `public.pax_directory`, kept by the HOD of C&IT in the intranet. IMS never writes to it. IMS records "sightings" (a PAX seen at a place on 2 different days is offered later) and reports differences on `/pax-check`. **Who may correct it (owner's decision, 2026-12-22):** every IMS admin and system admin, by default; the HOD can withdraw it from anyone (and give it back) in the PAX editor's "Authorised people" tab; executives the HOD authorised by hand keep their right. The intranet decides (`src/lib/pax/admin/defaultHolders.ts`, answered by `ims.employee_role`, withdrawals in `public.facility_default_withdrawn`, intranet sql 36); IMS only asks whether it was withdrawn (`lib/paxRights.ts`). On `/pax-check` a card is one thing: the whole card is the button for a person who may, plain information with the reason for one who may not; the sidebar item shows how many cards wait (`components/pax/usePaxPending.ts`). **Deleting a card (2026-12-24):** every admin and system admin may delete a card on `/pax-check` (the bin on the card, then a confirm window), whatever their right to change the directory. It only HIDES the card for everybody, in its own small table `ims.pax_card_dismissed` (sql `24`: who, when, what the card said); the sightings in `ims.location_pax` are never touched because the Raise form's PAX offer and the intranet omnibar's "reported" answers read them, and the master directory is never touched. A deleted card stays deleted; the schema owner brings one back with one line of SQL (in the file). Code: `lib/pax-dismiss.ts`, `lib/paxAnomalyRepo.ts` (`dismissPaxCard`), `DELETE /api/admin/pax-check`, `components/pax/PaxCardDeleteDialog.tsx`.
- **Duplicate guard:** the Submit button locks at once, and the server returns the first incident when the same person sends the same content within 2 minutes (`lib/duplicate-incident.ts`).

### 4.2 Incident life cycle and rules

- **Troubleshooting before referral** (`lib/troubleshooting.ts`): an administrator cannot refer a job to Telecom, ETL or a vendor without real troubleshooting on the incident, either the person's finished self-check or the administrator's own phone record. The server refuses too. Vendors see an incident only after an administrator has referred it. An AI second opinion (a small, fast model; the key is in the settings) can flag vague remarks; with no key the plain rules decide.
- **Field reports** (`lib/field-report.ts`): vendors, Telecom and ETL file a report (issue found, solution provided or not, details). Only an administrator or super administrator resolves, and only when the current round holds a complete solved report.
- **New-incident alert** (`components/NewIncidentAlert.tsx`): a sound and a corner message for a new general incident (administrator) or new system incident (super administrator), polled every 15 seconds, also in a background tab.
- **Roles:** super administrator and administrator come from two explicit lists in `ims.cit_roster` (not from department). The intranet has a tool for the HOD to authorise or withdraw them; a withdrawal never deletes and works instantly in IMS (`lib/live-role.ts`).
- **Designations** next to names are always read live from the database, never written in code.
- **Results table:** columns Incident, Requestor, Department, Location, Priority, Status, Reported; a strip with "Call received by" and "Last comment by" opens under a row when the mouse rests on it for 350 ms. "C&IT" is written one way in all apps (`dsp-shared/citName`).

### 4.3 Look and feel

- Tailwind 4 with the shared pixel theme switch, glass cards, one scale in `rem`.
- Dashboards: square stat cards, a pie chart whose grow-in animation must not be lazy-loaded (lazy loading killed it), the shared pill column chart for status.
- Sign-in card: round embossed card shared by IMS and ESS, flips on the click, draws a tick, with a small sideways settle on arrival (`dsp-shared/loginSettle`). Both sign-in pages are locked by fingerprint tests; a deliberate change must paste the new fingerprint in the same edit.
- Guide pictures open in the shared `PictureModal` (own aspect ratio, arrows and keys for a series).

### 4.4 Security

- Security headers and a wrong-password limit for all three apps (`dsp-shared`), 20 incidents per 10 minutes per person, user rows sent to browsers are stripped of private fields (`lib/public-people.ts`, the password column is `select: false`).
- All pictures in all apps are protected by `dsp-shared` (no download, no print, only routes that allow it).
- PDF uploads are checked for scripts and embedded files (`dsp-shared/pdfSafety`).
- Residual risks that are known and left open: the intranet has no Content-Security-Policy yet; the PDF check is a first screen and not an antivirus; the limiter tables are per running copy on Vercel; installers are served without a published hash.

## 5. SAP GUI Installation check (2026-12-13)

Incident type "SAP GUI INSTALLATION". It was built from my own screenshots and files.

Flow (`components/raise/sapgui/SapGuiInstallTroubleshooter.tsx`, rules in `lib/sap-gui.ts`):

1. Which Windows version (shared `WindowsVersionQuestion`).
2. Uninstall the old SAP programs by their exact names (Windows 7 can only have had 7.30; Windows 8, 10 and 11 may have had any version, so both lists are shown).
3. Delete the folder `SAP` inside `C:\Program Files (x86)` (for all versions).
4. Restart.
5. Choose the version (7.30 only on Windows 7; 7.50 or 7.70 on newer Windows) and download. WinRAR (64 or 32-bit) and Java are downloaded first if the PC does not have them.
6. Check after the installation: the Desktop shortcut `SAP Logon`, the tab `Connections`, and the four options (BI Production, ECC Production, End User Training, SCM Production).
7. If the four options are missing: SAPUILandscape.exe (7.50 and 7.70, runs without a window) or saplogon.exe (7.30 only, 64-bit Windows only, no window).
8. If ECC Production shows "Logon balancing error 88": first check dsp.com, Internet and the proxy. If all open: for 7.50 and 7.70 do the Security Settings first; then run SAPLIFELINE.exe (fills the hosts file) as administrator. If something does not open, it is a network problem and an incident is raised.

Three PDF guides (`assets/sap-gui-guides/`) are rebuilt by `node scripts/sap-gui-guides/build.mjs`. Words live once in `lib/sap-gui.ts` and are repeated in `scripts/sap-gui-guides/guides.mjs`; a test keeps them equal. All red marks on pictures live once in `lib/guide-marks.json` (used by the PDFs and the pop-ups). The guide pop-ups use the viewer `GuidePdfModal` (pdf.js, zoom 25 to 400 per cent).

Decisions and things dropped:

- No "delete only this folder, do not delete other SAP folders" warnings: before a fresh install everything of an earlier version is cleaned anyway, and warnings confuse DSP users.
- The Security Settings step is no longer mandatory; it is only used for error 88 on 7.50 and 7.70.
- Alternative download texts and intranet download links were removed from the PDFs: files are downloaded only from the Raise page.
- A screenshot from an old EPMS incident in my Drive folder was ignored on purpose.
- Pictures that showed server addresses and a user name were blurred in 7 images, because the repository is public. The older unblurred pictures still exist in the Git history of this public repository (not removed).
- `SNC Client Encryption 2.0`, seen on one PC, is left alone (not on the uninstall list).

## 6. Installer downloads on Vercel (2026-12-13/14)

Fully described in `INSTALLERS_ON_VERCEL.md`. In short: the 11 installer files are in the private repository `goutamdebnath72/dsp-installers`, Release `installers-v1`. The download routes check the sign-in and send the browser to GitHub's temporary signed address. A read-only token is kept only in Vercel settings. Rejected: public repository, `public/`, Vercel Blob, the database, and any paid storage. Verified on the live site on 2026-12-14.

## 7. ESS Township Layout map (2026-12-13, repository `dsp-ess`, commit `6551b4d`)

Problem: the hand-made canvas map drifted: street lines and street names slid off while zooming.

Options I considered and the decision:

- **Google Maps:** rejected. It has no plot or quarter detail of the township, needs a billing card and a key (I will not pay), DSP PCs may not reach Google, and my own drawing would still have to be laid over it and would drift again.
- **MapLibre GL on my own drawing:** chosen. Own data, no key, no fee, runs fully from our own server.

How it was done:

- The page `src/modules/township/map.html` now uses MapLibre GL 6.22.0 (exact version). The geometry moved out of the page into `assets/data.mjs` with the numbers untouched.
- The drawing has no real coordinates. It is placed near Durgapur at true scale (`ll()`, `toWorld()`, `kOf()`, `zOf()`). Line widths and text sizes follow the drawing by zoom expressions, with caps so deep zoom never makes heavy bands.
- Roads that nest (rings inside rings) are turned into polygons with holes when the page opens.
- Street names appear at the zoom where they can be read; fonts are the Open Sans Semibold glyph files, copied into the app.
- Files come only through one signed-in route `/api/township/asset?f=` with a fixed whitelist of names. The map page has its own strict Content-Security-Policy (`default-src 'none'` and only what the map needs).
- Light and dark themes, a Layers list, search with a pin, zone drawing, an overview mini map, no rotation, a loading cover that ends when the map is loaded.
- Tested in a browser on a throwaway copy (dev and production build): 18 checks passed, no console errors, no CSP violations, a 390 pixel wide screen has no sideways overflow.

Lessons: the `idle` event of the map was not reliable (use `map.loaded()` with a 20 second fallback); the text `let theme='dark';` must stay exactly like this because another file replaces it; the overview canvas must not be drawn before the first map render.

Known, not caused by this work: one old red self-test in ESS (`developers.selftest.ts`, "the deployed route carries the folder"), because its pattern does not match an escaped key in `next.config.js`.

## 8. Other shared work done in `dsp-shared` (summary)

- Sign-in card, sign-in settle, date field with a toggling calendar button, picture modal and series, picture guard, profile picture (one picture per person in one table for all three apps), account menu and avatar tools, sizing guard and scale, security headers, sign-in throttle, PDF safety, slide switch, pixel theme switch, one-time code door (`StepUpDoor`, glassy OTP card), one-press rule (`Button once`, `useSingleFlight`), PAX word matching, ticket and contact rules, `citName`.
- Intranet: IMS access manager (authorise or withdraw administrators; one code step for all admin pages), PAX editor link from IMS, omnibar sign-in rule, Heads of DSP portraits stored in the database.

## 9. SQL files (owner runs them by hand)

Files are in `sql/postgres/`. I run each once, as the schema owner, in the Supabase SQL editor. The assistant never writes to the live database. Run status is not tracked in this file; check the database.

| File | Purpose |
| --- | --- |
| `02` and `03` | Phase 2: the new Oracle-portable schema (copy of the live data) and the one-step swap to it |
| `04` | SAIL P.No index and view |
| `05` | Raise drafts |
| `06` | Puts back a cut-off job title |
| `07` | Location memory |
| `08` | PAX sightings |
| `09` | Read access to the master PAX directory |
| `10` | Incident contact number and area PAX (must run before the new code reaches a server) |
| `11` | Two indexes for the incident list |
| `12` | Incident pictures |
| `13`, `14`, `16` | C&IT roster, one person kept as super administrator, withdrawal fields |
| `15` | Only the requestor rates an incident: clears the stars left by staff steps |
| `17` | A fresh start: removes the General incidents raised under the old rules (System incidents untouched) |
| `18` | EPMS PASSWORD incident type (pending: run it once) |
| `24` | Deleted cards of the PAX directory check (pending: run it once; until then the bin answers that the table is missing) |

## 10. Tests and checks

- `npx tsc --noEmit`, `npx eslint lib components app`, `npm test` (454 tests at the last run, all passing).
- Sizing guard test (no `px`), sign-in lock tests, picture guard tests, tests that keep texts in code and in the PDF builder equal.
- UI is checked in light and dark, at several widths (390, 1024, 1280, 1440, 1920, 2560).
- For anything that touches the database or an account, a throwaway copy with a fake ticket is used, and the test row is deleted afterwards.

## 11. Open items and known limits

- Run SQL `18` (EPMS PASSWORD type).
- The grammar check needs a self-hosted LanguageTool server (Vercel cannot run it); without it the browser spell check is used.
- The AI second opinion needs an API key; without it plain rules decide.
- One old ESS self-test is red for a reason that is not related to recent work.
- The intranet needs a Content-Security-Policy after a pass over its PDF viewers.
- Old unblurred guide pictures are in the Git history of this public repository.
- Some picture questions are still open: the picture file name versus the text name for the 7.50 package, and pictures for 7.70 and older versions from another PC.
- The installer token has no expiration; if it is ever revoked, downloads stop until a new one is set in Vercel.

## 12. The "Back button hangs" fix (2026-12-14)

Report: on the Raise page, after a problem was solved in the middle of a check and the form was cleared, the Back button made the page hang and the person could not return.

What I found (the Back button was built on three weak points):

1. **A guess instead of the truth.** `lib/back-nav.ts` decided "there is a page to go back to" by watching URL changes. A page that replaces itself (sign-in, the "resume" step on `/raise`, a filter change) looks like a second page, but leaves no history entry. Then "back" left the app (a test tab went to a blank page) or did nothing.
2. **A loading mark that could stay on for ever.** `useBack` switched the global loading mark on and expected the page address to change to switch it off. When "back" did not move, nothing switched it off.
3. **The menu was locked by that mark.** The sidebar buttons were disabled while the mark was on, and the mark is also written by data loads (the dashboard's own request writes it on every page). So one stuck mark froze the whole menu: the page looked hung.

The fix:

- `lib/back-nav.ts`: reads the browser's own history (Navigation API) to know if an earlier page of this app exists (not the sign-in page, not another site, not the same address); the old guess stays only as a fallback for browsers without that API. Tests in `lib/back-nav.test.ts`.
- `hooks/useBack.ts`: if the address has not changed 0.9 seconds after "back", it opens the fallback page and switches the loading mark off.
- `context/LoadingContext.tsx`: the loading mark switches itself off after 45 seconds at most.
- `components/AppLayout.tsx`: the menu buttons are no longer disabled by the loading mark.

Checked in a real Chrome on a throwaway copy: reset then Back (button and browser's own Back) goes to the dashboard; a tab with no earlier page stays in the app; a "back" made to do nothing is rescued in under a second and the loading mark goes off.

Honest note: the exact hang on my own PC was not reproduced in the normal path (it worked); the three weak points above were found by reading and proven one by one. If it ever hangs again, look at the browser console first.

## 12A. Changes of 2026-12-18 (IMS)

1. **Closing reason "Beyond the Scope of C&IT".** The admin's list for closing an incident that is not resolved had a vague first entry "Out of Scope". I renamed it "Beyond the Scope of C&IT" (`lib/closing-rules.ts`). It is in the admin list only; the person who raised the incident never sees it, and the server uses the same lists, so a standard user cannot send it. Closed incidents keep the old stored words.
2. **Tab guard after a full-page jump.** When the dev server was slow, a click on a menu item became a full-page load and the guard took it for a reopened tab and signed me out. A full-page load that comes from a page of this same site (the referrer) is now allowed inside the same time limit (`isInteractiveReload` in `lib/tabSession.ts`, tested).
3. **A caller who is not a DSP employee (CISF, a contractor) and the network outage reported by phone.** In a real outage the people there ring the help desk and the admin on duty raises the incident for them while they stay on the line.
   - The admin's "Another User" box has a switch: *DSP Employee* (ticket number, as before) or *Not a DSP Employee* (name + organisation, with one-tap chips CISF / Contractor / Visitor). Rules in `lib/outside-caller.ts`.
   - No new column: the incident's existing `job_from` ("Job from") holds `NAME (ORGANISATION)`. The server builds it from the two parts (`lib/raiseSubjectRepo.ts`, `app/api/incidents/route.ts`) and never takes a ready-made `jobFrom` from the browser. The admin who raised it stays the requestor (the caller has no sign-in), the contact number is checked by the usual rule (a department PAX or a CUG), nothing is looked up under the admin's own ticket for the caller, and the results table shows no department rather than the admin's (`lib/incident-department.ts`).
   - Nobody waits three days for a caller who cannot answer: for such an incident the admin's form is not held and the admin may Resolve after the solution (`isOutsideCall` in `lib/on-behalf.ts`, used by `lib/solution-wait.ts`).
   - The incident page, the lists and the story say "Raised on the phone for NAME (ORG), who is not a DSP employee" (`OnBehalfBanner`, `OnBehalfTag`, `RaiseStory`). Two callers with the same words are two incidents (the duplicate lock includes the caller).
   - **No way out of the check for an admin or sup-admin** (`lib/phone-call.ts`). The bypass ("Request Visit Directly" in the Network check, "Skip & Raise Directly" in the Biometric and SAP GUI checks) is a privilege of the standard user (who may raise from another PC, or an executive of the department may raise for them). It is strictly not available to an admin or sup-admin, whoever they raise for: they do the prepared self-check, over the phone, with the affected person or the one who raised it. A draft saved on a bypass goes back to the check. The finished check in the incident is also what lets the admin refer it later (`lib/troubleshooting.ts`). When an admin raises for another person the questions are also worded for the admin ("Ask the caller..."). I first built a shortcut "Area Outage" and removed it on the owner's word.
   - **LAN-lights knowledge for admin and sup-admin** (`lib/lan-lights-knowledge.ts`, `components/raise/connectivity/LanLightsKnowledgeModal.tsx`). In the Network check, the LAN port picture has a button "What do the lights mean? (Knowledge)" at the bottom of the left half, shown only when `isAdmin` (admin or sup-admin). It opens a window with the four cases (both off = physical fault; one steady light = link good, no data, not the cable; one steady + one blinking = link and data good; blink only = link flapping, bad cable). Knowledge only, not a step.
   - **Admin's form is off after a referral to the Network or Biometric team** (`lib/vendor-wait.ts`). From the "Referred to Vendor" entry the admin's and sup-admin's whole form (box, Submit, type, priority, Resolve, referrals) is off, on the screen (`formDisabled`, with a plain note) and on the server (`canUpdateIncident`), until the team writes any comment or report. The team's entry is known by `authorRole`, put on the entries when the incident is loaded (`stampVendorAuthors` in `lib/incident-repo-typeorm.ts`, only for a referred incident). A re-open or the caller's "Not resolved" ends the wait. An admin who raised the incident himself is held too (he referred it). Telecom and ETL were already held by their status. The wording is now "Network Team" and "Biometric Team" instead of "vendor" in the timeline entry and the button. The heading of that entry on the screen reads "Referred to Network AMC" / "Referred to Biometric AMC" (`actionLabel` in `lib/closing-rules.ts`); the stored action stays "Referred to Vendor" because the vendor gate reads it.
   - **One report per round, locked, one correction** (`lib/field-report.ts`: `filedReportOf`, `canCorrectReport`, `visibleTrail`; `FieldReportForm.tsx`). After the Network or Biometric team files its report the form and the button are off and show the filed words. "Correct my report (only once)" asks to confirm, then deletes the old report at once (`withdrawReport` in `lib/incident-repo-typeorm.ts`: the words are erased; only an empty line with the action "Report: Withdrawn" stays so the correction cannot be used twice, and the screen does not list it), the admin's form closes again, and the form opens with the same words for the new report. Only the author, only while the incident is Processed, only once per round (a new referral, re-open or "Not resolved" starts a new round). The server refuses a second report (409) and a second correction (403). I decided on deleting the words, as the owner asked on 2026-12-18.
   - **Knowledge button "How a user PC is connected to the server"** (admin and sup-admin only, top of the Network self-check: `components/raise/connectivity/NetworkPathKnowledge.tsx`). It opens a window with six of my drawings, all the same wide shape (2400 x 1320) with big text because my eyes need it, each enlarges on a click, in the order of the network from the top down: (1) the whole path (PC, I/O box, copper patch panel, edge, area and core switches, Server Farm switches, servers, and two far-PC paths: through two media converters on fibre, and an emergency path through two DSL modems) with the journey in 11 steps; the plant has 18 area switches and up to 32 edge switches under one area (told by the network vendor, 2026-12-19); DSP uses single-mode fibre mostly; (2) the fibre links top to bottom (Server Farm-Core, Core-Core, Core-Area, Area-Edge), each with a LIU at both ends of the OFC; (3) from the edge switch to the user in three ways (normal desk through patch panel and I/O box, far PC over DSL modems, far PC over media converters); (4) a table that tells the DSL modem (an emergency, temporary link while a fibre is cut, on old telephone-type copper cable with joints, slow) from the media converter (optical fibre, full speed); (5) what an SFP port is, where it sits (every switch with a fibre link, not only the edge), how many an edge switch has (2 or 4 is common, not fixed) and why two (a second link: backup, the next switch, or more speed); (6) every short form written in full, in big type. The drawings are `lib/network-path-diagram.ts` (SVG text, served only to those two roles by `app/api/knowledge/network-path/route.ts?part=path|liu|user|far|sfp|forms`; anyone else gets 404); the words are in `lib/network-path-knowledge.ts`. Boxes with a dashed border are what I took as typical; I will confirm them on site and draw again. **Seen in the switch room, 2026-12-19 (photos by the owner):** CORE SWITCH 01 and AS-01 are the same model, a Foundry/Brocade FastIron SX 800 chassis; AS-01 has two 24-port SFP fibre modules (48 fibre ports), CORE SWITCH 01 two 24-port SFP modules and one 24-port copper module; the cords are yellow single-mode, LC plug at the switch, SC at the LIU; LIU names LIU-CS01e, LIU-AS01b, LIU-ES0101. The layers (told by the owner, 2026-12-19, not from the photos): core and area switches are Layer 3, edge switches are Layer 2; picture 1 shows them. **The pictures cannot be saved or kept:** the route refuses to be opened on its own (`pictureRouteAllowed`) and sends `no-store`; the window and the enlarged view hide the pictures when the window is not the active one, on a screenshot shortcut and while printing (dsp-shared `captureShield`, now built into `PictureModal` for every app; no page can stop a photograph of the screen). Since 2026-12-19 dsp-shared `ImageGuard` hides EVERY picture of EVERY app the same way (one attribute on html; the clipboard is overwritten only by these diagrams), and one picture opened from a card uses dsp-shared `PictureLightbox` (built on `PictureModal`); the intranet's own viewer was removed.
   - **Data moving ON picture 1 (2026-12-24, my request: "on the picture itself, in the full view too; first PC to server, then server to PC, not both at a time, endlessly").** `lib/network-path-flow.ts` adds a layer of SVG animation (SMIL, no script, so it plays inside the `<img>`) to the SVG text of picture 1 (`withDataFlow` in `lib/network-path-diagram.ts`): the knowledge window and the enlarged view show the same moving picture. Every cable of the drawing carries packets at the speed of its medium; first all red packets go towards the servers (request), then the server answers, then all green ones go back to the PC (answer), then again for ever. Three bright packets, one on each way to a PC (normal desk, media converter, DSL modem), make the whole round trip together: the converter road is home first, the DSL road last. A small card in the "Server rooms" box says which turn it is and the speeds. Hidden under reduce-motion. **Speeds and cable colours: `lib/network-flow.ts`** (10 Gbit/s core fibre, 1 Gbit/s area to edge and converter fibre, 100 Mbit/s UTP, 4 Mbit/s DSL: typical, to confirm on site). The packets' paths are the cables as drawn in picture 1 (its own coordinates): when picture 1 is drawn again, check the paths in `network-path-flow.ts`. A first version, a separate animated panel under picture 1 (boxes, time bar, link details), was dropped at once because I wanted the picture itself; a copy is not kept in the repository.
   - **One rule for the top number cards** (`lib/stat-card-shape.ts`, `GOLDEN_RATIO` in `lib/constants.ts`, used by `GenericDashboard`). With 5 cards or more I make them squares (the Admin dashboards); with 4 or fewer they are rectangles of one shape, the golden ratio (1.618 : 1, computed as (1 + sqrt(5)) / 2). On a phone (two-column grid) they stay squares. The standard user's one-screen page keeps its own fit rule. The Telecom, ETL, Network and Biometric dashboards (3 or 4 cards) were huge squares before. If the shape ever spoils the 4-card dashboards, I give the rule up in this one place.
   - A caller who is not a DSP employee is asked **no department** (`kind: "none"` in `lib/raise-department.ts`); who they are is the name and organisation, shown on the side summary instead.
   - The journey reader's "visit requested directly" test now looks only at the line the check itself writes, so a word like "declined" in an admin's own note cannot change it (`lib/raise-journey.ts`).
   - No SQL to run for any of this.

## 12B. Step cards and the active step of a self-check (2026-12-20 / 21)

Every step of every self-check (Network, CCTV, Biometric and attendance, SAP GUI install, SAP password, SRM, EPMS) is its own card: `components/raise/shared/StepCard.tsx` (number badge, question, note, answers). The step the person is following is the ACTIVE card: lifted a little, with a thin salmon border (rgb 230 141 119, `--active-card-rgb`) that glows and fades again every 2 seconds (`.step-card` in `app/globals.css`; under reduced motion the border stands still). The steps already followed stay flat and quiet. The owner chose this look on 2026-12-21 after trying a rainbow ring and a white border; blue and then magenta text did not stand out on the dark blue page.
Nobody says which step is active: every `<StepCard>` registers itself, and the last one on the page is the active one (`lib/step-flow.ts`, `lib/step-flow.test.ts`). Steps shown together share a `group` (Biometric B, C, D; the remedy steps of the dsp.com question): the first one not `done` yet is the active one, and when the person closes a step's visual guide (`components/raise/shared/useGuideProgress.ts`) or presses the SAPLIFELINE download, that step goes quiet and the glow moves to the next; the question that ends the group stays active at the end. This only moves the highlight; it is never written to the incident and never blocks anything (my rule, 2026-12-21: software cannot force a person, it only helps the one who follows the steps). A new step needs only `<StepCard number={n} title={…}>…</StepCard>`; `lib/step-card-guard.test.ts` fails when a step is typed by hand ("3. …" or a hand-made "Step B" pill).
Two remedies used by more than one check are written once, in `components/raise/shared/BrowserFixSteps.tsx`: set the Windows proxy Exceptions (`ProxyExceptionsStep`, the list itself in `lib/windows-proxy.ts`) and clear the browser history (`ClearHistoryStep`).

## 12C. "Is any specific page of dsp.com not opening?" (2026-12-21)

A person whose dsp.com opened but whose Universal Search (the employee search of the old dsp.com) did not, had no way on: all items were "Opens" and the Network check stopped. Universal Search is NOT an incident type of its own (a person picks DSP.COM APPLICATIONS); the question lives once in the shared Network check (`components/raise/connectivity/DspPagesCheck.tsx`, rules and log words in `lib/dsp-pages.ts`), shown as step 3 when every item opens.
Answers: every page opens (the check ends, the person describes the problem); Universal Search does not open (download SAPLIFELINE, the same file the SAP GUI install check gives, `sapHelperDownloadHref("lifeline")`, run it as administrator: it fills the hosts file); another page does not open (clear the browser history, set the proxy Exceptions as per the guide, restart the PC if wished). Then "does it open now?": yes ends with no incident; no goes on to raise it. The answers are kept in the draft (`pagesAnswer`, `pagesOutcome`, `pagesDownloaded`) and written into the incident log.

## 13. Lessons learned (short)

- Push the shared package first, then the apps.
- A Vercel setting is read only by a deployment made after it was saved. Check the Deployments page for the commit id.
- Do not lazy-load an animated chart. A chart whose radius changes while it grows cancels its animation.
- Next.js dev does not reload edits made inside `node_modules/dsp-shared`; remove `.next` and restart only your own server.
- Never run `npm install --no-package-lock` in these apps; it moved about 144 packages and broke running dev servers.
- A `px` anywhere fails the sizing guard; use `rem`.
- Signing out of the GitHub command line tool can remove the saved Git sign-in from the keychain; check before signing out.
- Never print secrets, even inside a check command.

### Raise page speed (2026-12-20 note, owner: "it took long to load the Raise Incident page on Vercel")
- The raise page's own code went from 81 KB to 23 KB (gzip): the five checks (Network, Biometric, CCTV, EPMS/SRM, SAP GUI install) are separate downloads (`components/raise/lazyChecks.ts`, `next/dynamic`, browser only) and are fetched quietly once the form stands (`preloadChecks()`).
- The sidebar items are buttons, so Next never loaded a page ahead of the click; `AppLayout` now prefetches every menu page when the browser is idle, and asks for the incident-type and department lists (`preload`, same key as the form's) so the form opens with them.
- `/api/incident-types` and `/api/departments` send `Cache-Control: private, max-age=300, stale-while-revalidate=3600`.
- Not changed, and the likely rest of the wait on a cold start: each API call on Vercel starts its own function and re-reads the role from the database (`lib/live-role.ts`). To find the exact slow call, open the browser's Network tab on the raise page and read the Time column.


## 12D. The Raise page and its return within the saved time (2026-12-21)

Measured on a production build (gzip): the page's own code is 25 KB; the five checks are separate downloads (`components/raise/lazyChecks.ts`); the rest of the first download (about 330 KB) is the framework, the sign-in and the shared Radix pieces that every page needs. What was slow on a return was the chain of waits (page, then the saved draft, then the check's code), so:
- Every guide window is a `lazyModal` (`components/raise/shared/lazyModal.tsx`, list in `components/raise/guide/lazyGuides.ts`): downloaded when first opened, not with the check. `lib/lazy-guides-guard.test.ts` fails when a screen imports a guide window's file directly.
- The name of the last check (one word) is kept in the browser (`ims.lastCheck`); the sign-in page and the form fetch that check's code at once (`preloadRememberedCheck`), and the form fetches the check a saved draft needs before the draft is drawn (`preloadCheckFor`). The sign-in page also prefetches `/raise` while it checks the skip pass.
- The three big cards share one shell, `components/raise/shared/RaiseCard.tsx`; card 2 is its own file, `components/raise/TitleDescriptionCard.tsx`. RaiseIncidentForm went from 2136 to about 1930 lines.
- Still inside RaiseIncidentForm and worth moving into hooks, one at a time and with a signed-in test: the draft save / restore / conflict logic (about 350 lines), card 1 and card 3 bodies.

## 12E. "Sign in" and "sign out", never "login" and "logout" (2026-12-24)
- My rule (owner's words, 2026-12-24: "in all the three apps where the login keyword is present, replace it by sign in, and logout by sign out, everywhere"): every word a person reads, and every comment, in IMS, ESS, the intranet and dsp-shared says **sign in / sign-in / signed in / sign out**. The verb is "sign in" ("please sign in"), the noun or adjective is "sign-in" ("the sign-in page", "a vendor's shared sign-in").
- What was NOT touched, on purpose: addresses and routes (`/login`, `/api/auth/...`), file and folder names (`login.lock.test.ts`, `components/login/`), names in code (`useLogin`, `loginId`, `loginSettle`, `state: "login"`), database columns and SQL files, the SQL word `LOGIN` in `CREATE ROLE ... LOGIN`, regular expressions that read what a person types, and the words "log" and "logged" meaning a record (`logged once`, `the server log in development`).
- One reader keeps both words on purpose: an incident saved before this day says "SAP Login ID:" in its text, new ones say "SAP Sign-in ID:"; `parseSapAccount` (`lib/raise-journey.ts`) reads both, and a test keeps it so.
- The developer references of ESS and the intranet were rebuilt with `npm run docs:api`.
