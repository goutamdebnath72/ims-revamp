# IMS (Incident Management System), Durgapur Steel Plant

The place where an employee raises an incident (network, SAP, password, PC and so on) and C&IT, Telecom, ETL and the two vendors act on it. Next.js 14, MUI, Prisma on the `ims` schema of the shared Postgres database.
Sign-in is the intranet's: an employee uses the intranet password (or the intranet's IMS button); the two vendors have their own accounts (`ims.vendor_accounts`).

- Plan for the rebuild: `IMS_MODERNIZATION_PLAN.md`. Where AI could help, noted only: `docs/AI_OPPORTUNITIES.md`. What phase 0 found and did: `docs/PHASE0_FINDINGS.md`.
- Run: `npm run dev`. Tests (no database, no server needed): `npm test`.
- Database changes are made only by the numbered files in `sql/`, which I run by hand; `prisma migrate` is never run against the shared database.
- Who may see or change an incident is decided in one place, `lib/incident-access.js`, and every route that touches an incident uses it.
