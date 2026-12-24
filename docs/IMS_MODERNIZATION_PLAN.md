# IMS modernization plan

> Status: **agreed in outline, 28 Nov 2026.** One part is still open: the list of small issues (section 9).
> Scope: the project `ims-revamp` only. The same ideas will later be applied to the other two applications of the set (the DSP Intranet and ESS), but nothing here changes them.
> Rule of this document: it is changed only by a deliberate decision, and every change is dated in section 12.

---

## 1. Why this plan exists

IMS works and is live. Its internals are old, and four things need to change:

1. **The framework is two major versions behind.** IMS runs Next.js 14 and React 18. The Intranet and ESS run Next.js 16 and React 19.
2. **The database layer cannot move to Oracle.** IMS uses Prisma, and Prisma has no Oracle support. If IMS is ever installed in an office that runs Oracle, the data layer must be TypeORM, which does support Oracle.
3. **The user interface is a different family.** IMS uses Material UI (MUI). The Intranet and ESS use Tailwind CSS 4.3, `lucide-react` icons and `react-hot-toast`.
4. **The code is plain JavaScript,** while the other applications and the shared package `dsp-shared` are TypeScript.

Also known: the dashboard feels slow after sign-in (see section 8) and there is a list of small defects (section 9).

## 2. Decisions made

| # | Decision | Date |
|---|---|---|
| 1 | Upgrade to **Next.js 16** and **React 19** | 27 Nov 2026 |
| 2 | Convert the code to **TypeScript** (strict checking, converted gradually, no big-bang) | 28 Nov 2026 |
| 3 | Replace **Prisma with TypeORM**, and build the data model so it is **portable to Oracle** (section 6) | 27 Nov 2026 |
| 4 | Replace **MUI with Tailwind CSS 4.3**, using **Radix UI** as the unstyled, accessible building blocks for dialogs, menus, selects and tooltips (section 7) | 28 Nov 2026 |
| 5 | Everything IMS needs from its surroundings goes behind a small replaceable "plug" (database, file storage, AI model), so a new place of installation means new settings, not new code (section 10) | 27 Nov 2026 |
| 6 | The live IMS is **never broken**: work happens on a local branch, nothing is pushed until a phase is finished and verified, and a deployment happens only from `main` at the end of a phase | 27 Nov 2026 |

Already done before this plan: IMS runs from the Singapore region (`vercel.json`), next to its database. That cut a one-query call from about 1.6 s to about 0.4 to 0.7 s.

## 3. Facts about IMS today (the starting point)

- About **93 source files, about 12,800 lines**: 5 pages (sign-in, dashboard, raise, search, incident details) and 16 API routes.
- **Prisma is used in 19 files.** The data layer has four storage back ends (Vercel KV, a local JSON file, Prisma, and a selector); only the database one is in real use.
- **MUI is used in 40 files**, plus MUI X Data Grid (1 file) and MUI X Date Pickers (6 places). Two icon sets (FontAwesome and MUI icons) are used.
- Other libraries to keep an eye on: `recharts`, `swr`, `framer-motion`, `react-countup`, `jspdf`, `jspdf-autotable`, `html2canvas`, `react-email`, `resend`, `react-markdown`.
- **Where the data lives:** the single database of the DSP Intranet, in its own schema `ims`. IMS reads employees and departments from the Intranet, which is the only source of truth for them. IMS keeps only a slim record of a person (their role, and the reference old incidents point to). Roles come from the person's department.
- **How the database is reached:** IMS has its own narrow database sign-in, so it cannot touch the Intranet's or ESS's tables.
- **Sign-in:** one password for every DSP employee (the Intranet's). Two vendor sign-ins live in their own table and are never accepted by the other applications. The Intranet's IMS button hands over a one-time code.
- The dashboards download **all incidents** and compute their totals in the browser. This is the second reason for slowness (section 8).

## 4. How the work is organised

- **Six phases (0 to 5), then an optional phase 6.** Each phase ends with an IMS that works, is tested, and can be deployed on its own.
- **A local branch** carries the work of a phase. Nothing is pushed to a branch (a branch push creates a duplicate Vercel preview). When the phase is verified, it is merged to `main` and deployed.
- **Tests come first.** Before anything is changed, the current behaviour is pinned by tests, so a change that alters behaviour is caught at once.
- **A throwaway copy** is used for anything risky (as with the earlier work on the three applications), and the live database is never used for experiments.
- **Never run `prisma migrate`** against the shared database. (After phase 2 Prisma is gone, and database changes are made only by the numbered SQL files described in section 6.)
- Each phase leaves a short note in section 12 and in the project's notes.

## 5. The phases

### Phase 0: safety net and clean-up
**Goal:** know exactly what IMS does today, and remove what nothing uses.
- Write tests that pin the business rules: the status flow of an incident (New, Processed, Pending Telecom Action, Pending ETL Action, Resolved, Closed), who may do which action, how a role is chosen from a department, and the three vendor and employee sign-in paths.
- Record a set of screenshots of every screen for each role (standard employee, Telecom, ETL, admin, super admin, network vendor, biometric vendor) as the visual baseline.
- Find the code nothing uses and **confirm each item before deleting it**: the Vercel KV and local-JSON storage back ends, the sample incidents file, old hard-coded vendor and user lists, unused libraries and the second icon set.
- **Done when:** the tests pass on today's IMS, the baseline screenshots exist, and the clean-up list is confirmed.

### Phase 1: Next.js 16 and React 19
**Goal:** the same IMS on the new framework, still using MUI and Prisma.
- Move to Next.js 16 and React 19, and to MUI and MUI X versions that support React 19.
- Adapt to the framework changes (for example, request values such as parameters, cookies and headers are now asynchronous), using the Intranet and ESS, which already run Next.js 16, as the working examples.
- Keep NextAuth v4 as in the other two applications.
- **Done when:** every screen behaves as in the baseline, all tests pass, and a production build succeeds.

### Phase 2: the data layer, Prisma to TypeORM
**Goal:** a TypeORM data layer written in TypeScript and portable to Oracle (section 6), with Prisma removed.
- Define the entities in TypeScript. Put all database access in a small repository layer, with the sign-in and role logic behind one interface (the "employee directory"), so the way employees are looked up can change per installation.
- **Safe cutover by schema swap:** build the new layer against a copy of the data in a second schema inside the same database, prove the results are identical, then swap the two schemas by renaming them in one transaction. If anything is wrong, the swap is reversed by renaming back.
- **Proof of equivalence:** run the old (Prisma) and new (TypeORM) data layers on the same data and compare every query result.
- One numbered SQL migration changes the table and column names to the portable naming and replaces the two list columns with JSON text (section 6).
- **Done when:** the old and new layers return identical results, all tests pass, and IMS runs on TypeORM with no Prisma left in the project.

### Phase 3: TypeScript for the rest
**Goal:** no JavaScript source file is left.
- Convert page by page and component by component, with strict checking on everything new, and the type check as part of the build.
- **Done when:** the project type-checks cleanly with no remaining JavaScript source files.

### Phase 4: MUI to Tailwind CSS 4.3, screen by screen
**Goal:** the Intranet and ESS look and feel, with no MUI left.
- Build a **small component kit** first (section 7), then convert the screens in this order: sign-in, standard dashboard, raise incident, search and archive, incident details, the role dashboards (Telecom, ETL, admin, vendors), and the modal dialogs.
- Use the same colour tokens, rem-only sizes and light/dark theme rules as the other two applications.
- Compare each converted screen with the baseline screenshots (layout and function, not an exact copy of the old look).
- **Done when:** no `@mui` or `@emotion` package remains, every screen is converted, the baseline comparison is accepted, and the bundle is smaller.

### Phase 5: the small issues, and the speed of the dashboard
**Goal:** fix the defects in section 9, and make the dashboard fast (section 8).
- Each issue gets a test that fails first and passes after the fix.
- Where it is natural, an issue is fixed inside the phase that touches that code, so it is not done twice.
- **Done when:** every listed issue is closed and the dashboard is measured at the target of section 8.

### Phase 6 (later, optional): AI assistance and the shared plugs
**Goal:** the assistance described in section 10, built on the plugs.
- Start only after phases 0 to 5.

## 6. Oracle portability rules (for the data model)

The rule is: **everything portable by construction, proven on a real Oracle later.** It can only be proven when an Oracle instance exists (the free Oracle edition on a Linux server is a suitable test target). Until then the claim is "designed to be portable", not "tested on Oracle".

| Rule | Reason |
|---|---|
| Use the TypeORM repository and query builder; **no hand-written SQL** except inside a clearly named database-specific folder | Oracle and Postgres write the same query differently |
| No list columns, no `jsonb`: store lists as **JSON text** | Oracle has no list column type |
| No `ILIKE`; compare with lower-cased values | Oracle has no `ILIKE` |
| No `gen_random_uuid`; the application creates ids (36-character text) | Oracle has no such function |
| **Short snake_case names**, every identifier at most 30 characters | Older Oracle versions limit names to 30 characters, and quoted camel-case names are awkward |
| Dates stored in UTC with the shared Luxon transformer | One date rule for both databases |
| Yes/no values stored as a small number, not `boolean` | Older Oracle has no `boolean` column type |
| Setup scripts are kept **per database**: one folder for Postgres, one for Oracle | The two setup languages differ |
| The role-from-department lookup sits behind **one interface** | It reads the Intranet's tables, and an installation elsewhere may read employees from a different place |
| A **guard test** fails the build if Postgres-only code appears outside the Postgres folder | Keeps the promise from slipping |

## 7. User interface: what replaces what

| Today (MUI) | New |
|---|---|
| Material components (buttons, fields, cards, alerts) | A small in-house kit styled with Tailwind: Button, Input, Select, Textarea, Card, Badge, Alert, Table, Tabs |
| Dialog, menu, select, tooltip, popover | **Radix UI** building blocks (they supply the keyboard handling, focus handling and screen-reader labels; they draw nothing), styled with Tailwind |
| MUI X Data Grid | TanStack Table with Tailwind |
| MUI X Date Pickers | `react-day-picker` (dates still handled with Luxon) |
| FontAwesome and MUI icons | `lucide-react` (as in the Intranet and ESS) |
| MUI Snackbar | `react-hot-toast` (as in the Intranet and ESS) |
| Charts | Recharts stays |
| MUI theme | The Intranet's and ESS's colour tokens and light/dark rules |

Radix UI and Tailwind are independent: Tailwind gives only the look, Radix gives only the behaviour. Radix is added only where a screen needs an accessible dialog, menu, select or tooltip.

## 8. Speed

- **Done:** the server code runs in Singapore, next to the database (it used to run in the United States). A single database call dropped from about 1.6 s to about 0.4 to 0.7 s, and the long wait after sign-in is much shorter.
- **Still to do (phases 2 and 5):**
  - The dashboards currently download all incidents and compute totals in the browser. They should ask the server for totals only (counts by status, priority and team), computed in one database step, and load the incident list in pages.
  - Run independent database questions in parallel, not one after another, on sign-in and on the dashboard.
  - Load heavy libraries (PDF export, charts) only when they are used.
- **Target (to be measured, not promised):** the dashboard is usable within about 2 seconds of sign-in on a normal connection.

## 9. Small issues to fix (to be completed by me)

I will list the issues, even roughly. Each is then placed in the phase that touches that code.

| # | What happens | Where (screen or role) | Phase |
|---|---|---|---|
| 1 | Empty search results show `Showing 1–0 of 0` and `Page 1 of 0` | Search & Archive (`app/(main)/search/page.jsx`) | Phase 4 (or 5) |

## 10. The three plugs (shared by the whole set later)

Each of these is something that differs from one place of installation to another. The application asks a plug and never knows what is behind it.

1. **Database plug:** Postgres today, Oracle when needed (section 6).
2. **File storage plug:** Vercel Blob today. In an office without a file server the first alternative is a database table of binary files (an Oracle BLOB table, or Postgres binary data), and later a file server or an object store, with no change to the application.
3. **AI plug:** a cloud model today, and the organisation's own model on its own server later (reached through a standard OpenAI-compatible interface).

AI features in IMS (phase 6) follow one rule: **assist, never decide.** Examples: suggest an incident type, priority and department from the description; correct typing mistakes in names and numbers and ask the person to confirm; warn about a similar open incident; suggest a resolution from similar past incidents; summarise a long audit trail; weekly summaries of recurring problems. The deterministic validation stays the authority, every feature has an off switch, and IMS works fully with AI switched off.

## 11. Risks and how they are handled

| Risk | Handling |
|---|---|
| A change alters behaviour unnoticed | Tests first (phase 0), baseline screenshots, and the old-against-new comparison in phase 2 |
| The live site breaks during the data-layer change | Schema swap that can be reversed by renaming back, and a backup before the swap |
| Oracle behaves differently from the Postgres tests | Portability rules and the guard test now; a real Oracle test as soon as an instance exists |
| The interface rewrite takes longer than expected | It is the largest phase and goes last, screen by screen, so IMS is always usable |
| A library needs a version that does not support React 19 | Checked at the start of phase 1, before any change |
| Work is lost or confused between phases | One short note per phase in section 12 |

## 12. Record of changes to this plan

| Date | Change |
|---|---|
| 28 Nov 2026 | First version, written from the discussion of 27 and 28 Nov 2026. TypeScript and Radix UI confirmed by me. The list of small issues is still to come. |
| 2 Dec 2026 | Phase 0 started: `docs/PHASE0_FINDINGS.md` (security findings S1 to S9, the clean-up ledger, the tests to write first) and `docs/AI_OPPORTUNITIES.md` (where AI can help: the guided check before the form, type suggestion, outage grouping, the admin first-response guide). The first type and priority a user chose are now kept (decided and done, see the next row); AI stays a noted list, nothing is built. |
| 2 Dec 2026 (later) | Phase 0 carried out as far as it needs no screens: the incident routes now enforce who may see and change an incident (`lib/incident-access.js`, tests, a route guard test); all dead code, the old migrations, the KV and local back ends and nine unused libraries removed; the type and priority a user first chose are kept (`sql/01_original_choice.sql`, run by me before the new code goes live). Details in `docs/PHASE0_FINDINGS.md`, section 6. Still to do in phase 0: baseline screenshots of the seven roles. |
| 2 Dec 2026 (evening) | Phase 0 tests finished (`lib/incident-flow.test.mjs`; `npm test` runs 61 tests); the tests found one more hole, a status asked for in the address widened what a role may list (fixed). Phase 1 rehearsed in a throwaway copy, not yet applied: Next.js 16.4.6 and React 19.3.1 with MUI 5.18, MUI X 7.29, next-auth 4.24.15 (no switch to a newer MUI major was needed). The production build, the 61 tests and the lint pass, and every screen of the seven roles renders with no browser error in development and production mode (invented data, no live database). One change in my own code was needed: the search page asked for itself over and over on Next 16 (`resetSearch` pushed the address it was already on). The three changed files are kept as `~/Documents/ims-phase1-next16.patch`; it is applied on a local branch after phase 0 is committed. |
| 2 Dec 2026 (night) | Added small issue #1 in section 9: empty search results show `Showing 1–0 of 0` and `Page 1 of 0` (`app/(main)/search/page.jsx`), scheduled for Phase 4 (or 5). |
| 2 Dec 2026 (Phase 1) | Phase 1 applied and verified on local branch `phase-1-next16`: upgraded to Next.js 16.4.6 and React 19.3.1 (with MUI 5.18, MUI X 7.29, `next-auth` 4.24.15) and applied the `resetSearch` fix in `context/SearchContext.jsx`. `npm test` (61/61), `npm run lint` (0 errors), `npm run build`, and live-DB checks (standard user, `/search`, `/raise`, `/login`, `sys_admin`, `/incidents/[id]`) passed with Vercel Node.js set to `22.x`. Ready to merge to `main`. |
| 3 Dec 2026 (Phase 2) | Phase 2 completed on local branch `phase-2-typeorm`: replaced Prisma with an Oracle-portable TypeORM data layer in TypeScript (`lib/db/entities.ts`, `lib/db/transformers.ts`, `lib/incident-repo-typeorm.ts`, `lib/imsRepoTypeorm.ts`), placed employee/department lookups behind `EmployeeDirectoryPort` (`lib/db/employeeDirectoryPort.ts`) and Postgres-specific code inside `lib/db/postgres/`, added `sql/postgres/02_typeorm_copy_schema.sql`, `sql/postgres/03_swap_schemas.sql`, and `sql/oracle/01_schema.sql`, proved equivalence across 38 live queries (`ims` Prisma vs `ims_v2` TypeORM), verified `npm test` (71/71 including the Oracle portability guard) and live screens against `ims_v2` (also fixed a MUI v5 `TextField` `slotProps` warning in `RaiseIncidentForm.jsx` and `ResetPasswordModal.jsx`), and removed Prisma. Ready for schema swap and merge to `main`. |
| 3 Dec 2026 (Phase 3) | Phase 3 completed on local branch `phase-3-typescript`: converted all remaining JavaScript/JSX source files (78 files across `lib/`, `hooks/`, `utils/`, `emails/`, `context/`, `app/api/`, `app/enter/`, `components/`, and `app/`) to TypeScript under `strict: true`, added `types/next-auth.d.ts` and shared domain DTOs in `lib/types.ts`, integrated `tsc --noEmit` into `npm run build`, and verified zero `.js`/`.jsx` source files remain with `npm run typecheck`, `npm run lint`, and `npm test` (71/71) passing cleanly. Ready for production build check and merge to `main`. |
| 7 Dec 2026 | Clean-up of notes and where the plan stands. Removed `docs/PHASE0_FINDINGS.md` (phase 0 is finished and merged; the findings are in git history up to `5557f36`) and `HANDOFF_IMS_REVAMP.md` (its branch state and to-do list were out of date). Status: phases 0 to 3 are done and on `main`. Phase 4 is part done: the kit, sign-in, `/raise` and the home dashboards are on Tailwind and Radix; still on MUI are the search page and its form and grid, the incident-details page and its cards and dialogs, the Telecom, ETL, Network AMC and Biometric AMC dashboards, the four dialogs (description, resolution, referrals, password resets), and the theme and notification providers, after which `@mui/*` and `@emotion/*` leave `package.json`. Phase 5 (small issue #1 and the dashboard speed in section 8) and phase 6 (AI, `docs/AI_OPPORTUNITIES.md`) have not started. |
| 8 Dec 2026 | Search & Archive rebuilt on Tailwind and Radix (no MUI left on that page; small issue #1 is fixed there). Form: one smart search bar (works out incident number, name, ticket number or P.No), status chips, multi-select priority chips (`priority=low,high`, read by the browser and the server through `lib/priority-filter.ts`), a period picker with quick ranges and a custom From/To range with separate month arrows, department/type/category pills, instant apply. Results: the table (default, as approved) or a Timeline view grouped by day, chosen with a switch and remembered per browser; each view is one file in `components/search/results/`, listed in `views.tsx`, rules in `lib/results-view.ts`. Pure rules in `lib/search-rules.ts`, `lib/pagination.ts`, `lib/priority-filter.ts`, `lib/results-view.ts` with tests (`npm test`: 141). The old `IncidentSearchForm.tsx` and `IncidentDataGrid.tsx` are removed. Still on MUI: the incident-details page and its cards and dialogs, the Telecom, ETL, Network AMC and Biometric AMC dashboards, the four dialogs, and the theme and notification providers. |
| 8 Dec 2026 (incident page) | Incident-details page rebuilt on Tailwind and Radix, not yet committed. Top card with the back button, copy-number, status/priority/type and a four-step progress line; audit trail as a thread (initials marks, Markdown comments with no raw HTML, stars, edit pencil, PDF loaded only when pressed); facts in four auto-fitting cards, beside the thread on wide pages and behind a switch on narrow ones; one "Take action" card whose role form (admin, requestor, Telecom/ETL, AMC) is chosen by `lib/incident-view-rules.ts` and says why it is on hold. Dialogs: resolution (also inline for the requestor's answer), one referral dialog for Telecom and ETL (`lib/referral-tasks.ts`), ESS and SAP resets on one shell (`AdminResetDialog`), full description. What is sent is built by `lib/incident-update.ts`. The permission rules were moved out of the page and the form into tested functions (npm test: 160); one latent bug fixed: two missing ticket numbers counted as "the same person". New kit atoms: `BackButton` (also on Raise Incident, `PageHeader` `back` slot, `hooks/useBack`, `lib/back-nav.ts`), `Rating`, `PasswordInput`. Removed: eleven MUI files and `utils/fluidScale.ts`. Still on MUI: the Telecom, ETL, Network AMC and Biometric AMC dashboards, and the theme and notification providers. |
| 8 Dec 2026 (team dashboards) | The Telecom, ETL, Network AMC and Biometric AMC dashboards rebuilt on Tailwind as ONE screen (`components/dashboard/RoleDashboard.tsx`, header in `DashboardHeader.tsx`); what differs between the teams is data only (`lib/role-dashboards.ts`: statuses counted, card names, which incidents; tested). Four MUI files removed. Small fixes on the shared charts: priority ring no longer overlaps its labels, its slices have names for screen readers, an odd last stat card spans the full row on a phone. Not yet committed. |
| 8 Dec 2026 (notifications, MUI removed) | The corner messages ("Incident updated", "New incident raised", sign-in errors) rebuilt as one Tailwind card (`components/ui/Notice.tsx`) with its rules in `lib/notice-rules.ts` (tested: how long each kind stays, which are urgent for screen readers, the same message shown twice is shown once); `context/NotificationContext.tsx` keeps its `showNotification` call and adds `notify()`, which the sign-in page now uses instead of its own `react-hot-toast` call, so there is one system. `ThemeRegistry`, the MUI theme and the date-picker provider are deleted, and `@mui/*` and `@emotion/*` are removed from `package.json` and the lock (phase 4 "done when": no MUI package remains). Not yet committed. |
