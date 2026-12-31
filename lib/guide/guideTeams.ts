// lib/guide/guideTeams.ts
// The fifth tab (my request, 2026-12-31): the work of the support side (admin, sup-admin, Telecom, ETL, the two vendors). Read from components/incident, components/dashboard and lib/ on that day.
import type { GuideTab } from "./guideTypes";

export const TEAMS_TAB: GuideTab = {
  id: "teams",
  label: "For support teams",
  audience: "Admins, sup-admins, Telecom, ETL and the vendors",
  intro: "Everyone may read this tab, so that employees know what happens on the other side. Each section says who it is for.",
  sections: [
    {
      id: "who",
      title: "Who sees and does what",
      summary: "A short table in words.",
      blocks: [
        { kind: "terms", items: [
          { term: "Admin", means: "Sees every general incident. First reply, type and priority, referrals, reports, solution given, resolve, close, password resets." },
          { term: "Sup-admin", means: "Everything an admin does, plus the system incidents (SAP, Jagriti, SBI payment gateway, web applications). Cannot refer to the sup-admin (the job is already theirs)." },
          { term: "Telecom", means: "Sees NETWORK incidents referred to Telecom (Pending Telecom Action, Resolved, Closed). Writes a report; the report hands the job back to C&IT. Cannot resolve or close." },
          { term: "ETL", means: "The same for PC & PERIPHERALS jobs referred to ETL." },
          { term: "Network AMC / Biometric AMC", means: "Sees only the jobs the admin referred to them. Writes a report and notes. A report does not change the status. Cannot resolve or close." },
        ] },
        { kind: "p", text: "Telecom, ETL and the vendors cannot see the employee’s pictures. Only admins and sup-admins can close or resolve on the support side." },
      ],
    },
    {
      id: "dash",
      title: "Dashboards and filters",
      summary: "Cards, the date and shift filter, and a refresh every 15 seconds.",
      blocks: [
        { kind: "list", items: [
          "**Admin cards:** New Incidents, Processed, All Open, Pending Telecom, Pending ETL, Resolved, Closed. Press a card to open Search with the same status, date and shift.",
          "**Panels:** Incidents by Status, Open Incidents by Priority (press a slice to drill down) and Recent Activity (the latest five).",
          "**Filter bar:** the round **Reset Filters** button, the date button (Today, This Week, This Month, All Time, or a custom range) and the shift (All, A, B, C). An admin starts on Today and the current shift.",
          "**Sup-admin** has a switch **General View / System View**, and an amber card **Referred to you by admins** with the jobs waiting for them.",
          "**Telecom, ETL and vendors** have their own dashboard with the cards that fit their work, starting on All Time.",
        ] },
        { kind: "p", text: "The numbers refresh by themselves every 15 seconds for admins and sup-admins." },
      ],
    },
    {
      id: "alert",
      title: "The new-incident alert",
      summary: "A bell sound and a corner message, on any page.",
      blocks: [
        { kind: "list", items: [
          "An **admin** hears it for a new general incident. A **sup-admin** hears it for a new system incident, and when an admin refers a job to them (“Incident Referred To You”).",
          "It rings once for an incident that is still New. It does not ring for an incident you raised yourself, or one another admin has already picked up.",
          "It checks every 15 seconds, also while the tab is in the background.",
        ] },
        { kind: "warn", text: "If the browser blocks the sound, a message says **Sound is off**. Click anywhere on the page once to switch it on." },
      ],
    },
    {
      id: "first",
      title: "The first reply (admin and sup-admin)",
      summary: "Is the problem clear? Then submit. The senior person’s reply stands.",
      blocks: [
        { kind: "p", text: "On a New incident the **Take action** card shows a stepped form instead of a plain box." },
        { kind: "steps", items: [
          "The first line is written by IMS: “Call received from …, at …”. It cannot be changed.",
          "**Is the caller’s problem clear to you?** Choose **Clear** or **Doubtful**. You decide, not a program.",
          "If **Doubtful**, choose how you will clear the doubt (**Phone call with the caller** or **Talk with a sup-admin**), write what the issue is after clearing it, and the **Action planned** (chips: Remote support, Site visit, Vendor visit, Refer to Telecom / ETL).",
          "Press **Submit Update**. The incident becomes **Processed**.",
        ] },
        { kind: "warn", text: "Several admins see the same New incident. If two send a first reply within 10 minutes, the more senior person’s reply stands and the junior’s is removed. Your text comes back into the box so you can add it as a comment." },
        { kind: "p", text: "Until you reply you cannot change the type or priority, record troubleshooting, refer, resolve or reset a password." },
      ],
    },
    {
      id: "type",
      title: "Type and priority",
      summary: "Change them after the first reply. They then lock.",
      blocks: [
        { kind: "list", items: [
          "Use **Change incident type** and **Change priority** after your first reply. What the employee chose first is kept and shown as “Type chosen by the user”.",
          "After a change the padlock beside the type closes. Press it to open it again (this is written in the trail).",
          "After a password reset the type is locked for good.",
          "If you changed the type and have not saved, the referral buttons stay off.",
        ] },
      ],
    },
    {
      id: "gate",
      title: "Troubleshoot first: no troubleshooting, no referral",
      summary: "Telecom, ETL and vendors get a job only when it holds real checks.",
      blocks: [
        { kind: "p", text: "You may refer a job only when the incident holds concrete troubleshooting. That is true in one of two ways:" },
        { kind: "list", items: [
          "the employee finished the quick check of that type to its end, or",
          "**you** troubleshot by phone with the person and recorded it.",
        ] },
        { kind: "p", text: "If the employee skipped the check (**Request Visit Directly**), left it unfinished, or raised a type that has no check (PC & PERIPHERALS), you must record it yourself. The referral buttons stay off, and the server refuses a referral without it." },
        { kind: "steps", items: [
          "Open the amber box **Troubleshoot by phone first** (after your first reply).",
          "Fill **Who is on the phone?** and **Their phone number** (a 5-digit PAX or a 10-digit mobile).",
          "Answer each check **Yes**, **No** or **N/A**. The checks fit the type (Network: PC starts, LAN cable, link light, intranet, SAP, internet. PC: powers on, Windows starts, cables, other socket, other PC. BAMS: powered on, date and time, finger or card, network cable, others affected).",
          "Write **What did you find?** (at least 6 words, at least 3 real words).",
          "Press **Save troubleshooting record**. A green line says **Troubleshooting is on record: you may refer the job.**",
        ] },
        { kind: "p", text: "Free-text remarks also get a second opinion from a small AI model. If a remark is vague (“network issue”, “fixed it”), the button stays off and the screen says what to add. Only the remark words and the type go to the model, never a name or a number. If the model is slow or unavailable, the plain rules decide and work is never blocked." },
        { kind: "tip", text: "A clear remark: “UTP patch cord between the I/O box and the switch was cut; replaced it with a new 3 m cord and the port link came up.”" },
      ],
    },
    {
      id: "refer",
      title: "Referring a job",
      summary: "Telecom, ETL, a vendor team, or the sup-admin.",
      blocks: [
        { kind: "terms", items: [
          { term: "Refer to Telecom (NETWORK)", means: "Choose the tasks (OFC, Media Converter, UTP cable, RJ-45 connector, modem, I/O box, camera), write the instructions (needed) and press **Submit referral**. Status: Pending Telecom Action." },
          { term: "Refer to ETL (PC & PERIPHERALS)", means: "Tasks: Hardware issue, OS related issue, with instructions. Status: Pending ETL Action." },
          { term: "Refer to Network Team / Biometric Team", means: "One press, no box. The vendor can then see the incident. The status stays Processed. Your form is off until the team writes anything." },
          { term: "Refer to SP Admin", means: "Admins only. Give a reason of at least 3 words. The sup-admin looks after it from then on; you can still read it." },
        ] },
        { kind: "p", text: "While a job is with Telecom or ETL your form is greyed. When they file their report the job comes back to you as Processed." },
      ],
    },
    {
      id: "report",
      title: "Writing a job report (Telecom, ETL, vendors)",
      summary: "Issue found, solution or why not. At least 3 words each.",
      blocks: [
        { kind: "steps", items: [
          "**What was the issue found?**",
          "**Could you provide a solution?** Choose **Solution provided** or **Could not provide a solution**.",
          "Write the solution, or why a solution could not be provided.",
          "Press **File report**.",
        ] },
        { kind: "warn", text: "Every box needs at least 3 words. “Solved” or “Done” alone is not accepted. Each box may hold up to 2000 characters." },
        { kind: "list", items: [
          "One report per person per round. After filing, the form is locked: “Your report is filed. It is now locked.”",
          "The two vendors may take their report back **once** (**Correct my report (only once)**, then **Yes, take it back**). After the correction it is final.",
          "A new round (a new referral, a re-open, or “Not resolved”) gives a fresh report.",
        ] },
      ],
    },
    {
      id: "solution",
      title: "Solution given, Resolve and Close (admin and sup-admin)",
      summary: "The caller answers first. You may resolve after 3 days of silence.",
      blocks: [
        { kind: "steps", items: [
          "Press the green **Solution given** button. A solution “stands” when this round holds a password reset or a complete solved report (from Telecom, ETL, a vendor, or one you write there: **Issue found** and **Solution provided**).",
          "Confirm with **Confirm solution given**. The status stays Processed.",
          "Your form is off for up to **3 days** while the caller answers.",
          "If the caller says **Not resolved**, or re-opens, your form opens again. If the caller is silent for 3 days, the button reads **Resolve Incident**. Write the final comment and press **Confirm resolution**.",
        ] },
        { kind: "p", text: "You can also choose **Close incident** in the same box. Reasons: Beyond the Scope of C&IT, User Unresponsive, Referred to External Department, Duplicate Incident, Resolved by User. A comment is needed. A New incident, or one that is with Telecom or ETL, cannot be closed." },
        { kind: "tip", text: "A caller who is not a DSP employee has no IMS sign-in. Nobody waits for them: confirm by phone and resolve at once." },
        { kind: "p", text: "A plain comment that only says “solved” is refused. Use the report form: the issue found and the solution provided." },
      ],
    },
    {
      id: "reset",
      title: "ESS and SAP password reset (admin and sup-admin)",
      summary: "Needs your own password. Counts as the solution given.",
      blocks: [
        { kind: "list", items: [
          "**Reset ESS Password** and **Reset SAP Password** appear for those types after your first reply.",
          "IMS shows who the person is and asks for **your own password** to confirm. Too many wrong tries make you wait a few minutes.",
          "The ESS reset sends the employee a security e-mail. The SAP reset records the reset and the default password in the incident, because SAP is not connected to IMS.",
          "A reset counts as the solution given. The type is then locked. If the caller says Not resolved, the reset button comes back.",
        ] },
      ],
    },
    {
      id: "sysadmin",
      title: "Sup-admin: system incidents",
      summary: "SAP and other enterprise types, and jobs handed over by admins.",
      blocks: [
        { kind: "list", items: [
          "The sidebar has **Pending Incidents (SYS)** and **All Incidents (SYS)**. Search has an extra **Category** pill: Any, System or General.",
          "Admins never see system incidents. A system incident number typed in the address gives them “Incident not found”.",
          "When an admin refers a job to you, the page shows who referred it and the reason is in the audit trail.",
        ] },
      ],
    },
    {
      id: "pax",
      title: "PAX Directory Check (admin and sup-admin)",
      summary: "Finds PAX numbers that do not match the directory.",
      blocks: [
        { kind: "p", text: "Every incident keeps the PAX number that was typed for its department and place. This page lists the ones that do not agree with the master PAX directory, which is kept in the intranet. IMS only reports. The directory is corrected in the intranet." },
        { kind: "terms", items: [
          { term: "Not in the directory (amber)", means: "The directory has no line for this department at this place." },
          { term: "Differs from the directory (blue)", means: "The directory lists another number for this place." },
          { term: "Listed for another place (red)", means: "The number belongs to another place or department." },
        ] },
        { kind: "list", items: [
          "Press a card to open the **PAX editor** in the intranet with the number filled in. You sign in there if needed.",
          "Every admin holds the right to change the directory unless the HOD of C&IT has withdrawn it. Then the cards are for information.",
          "The bin on a card deletes that card for every admin. The directory is not touched.",
          "The number on the sidebar item shows how many cards are waiting.",
        ] },
      ],
    },
    {
      id: "search",
      title: "Search & Archive for the support side",
      summary: "One bar that works out what you typed, and filters.",
      blocks: [
        { kind: "list", items: [
          "The bar reads an incident number, a name, a ticket number or a SAIL P.No. A small switch in the bar shows its guess; flip it if it guessed wrong.",
          "Filters: Status, Priority, **Period**, **Department**, **Type** (Telecom, ETL and vendors have it fixed to their own kind).",
          "Rest the mouse on a row for a moment: a strip shows **Call received by** and **Last comment by**.",
          "Switch **Table** or **Timeline**; page size 10, 20, 30 or 50. The web address holds your search, so you can share it.",
        ] },
        { kind: "p", text: "There is no export or print on this page." },
      ],
    },
  ],
};
