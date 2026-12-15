# IMS (Incident Management System), Durgapur Steel Plant

The place where an employee raises an incident (network, SAP, password, PC and so on) and C&IT, Telecom, ETL and the two vendors act on it. Next.js 16 and React 19 in strict TypeScript, TypeORM (portable to Oracle) on the `ims` schema of the shared Postgres database; the screens are being moved from MUI to Tailwind CSS 4 + Radix UI (phase 4 of the plan).
Sign-in is the intranet's: an employee uses the intranet password (or the intranet's IMS button); the two vendors have their own accounts (`ims.vendor_accounts`).

- Plan for the rebuild: `docs/IMS_MODERNIZATION_PLAN.md`. Where AI could help, noted only: `docs/AI_OPPORTUNITIES.md`. All the important notes of the project are in the folder `docs/` (the index is `docs/README.md`).
- Run: `npm run dev`. Tests (no database, no server needed): `npm test`.
- Database changes are made only by the numbered files in `sql/`, which I run by hand (the latest is `sql/postgres/05_raise_drafts.sql`, for the /raise auto-save); nothing runs a migration tool against the shared database.
- Who may see or change an incident is decided in one place, `lib/incident-access.ts`, and every route that touches an incident uses it.
