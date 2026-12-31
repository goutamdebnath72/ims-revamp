// lib/guide/guideFollow.ts
// The fourth tab (my request, 2026-12-31): what the person who raised an incident sees and does afterwards. Read from components/incident and lib/ on that day.
import type { GuideTab } from "./guideTypes";

export const FOLLOW_TAB: GuideTab = {
  id: "follow",
  label: "After you raise it",
  audience: "Everyone who raised an incident",
  intro: "Raising is the beginning. This tab says where to look, what the words mean and what you must answer.",
  sections: [
    {
      id: "where",
      title: "Where to find your incident",
      summary: "Dashboard, Search & Archive, or the link after you submit.",
      blocks: [
        { kind: "list", items: [
          "**Dashboard:** your cards are **Your Open Incidents**, **Your Resolved** and **Your Closed**, with your latest five below. Press a card to open the list.",
          "**Search & Archive:** type the incident number (a part of it is enough) and press **Search**. Status and Priority buttons narrow the list.",
          "You see the incidents you raised and those raised **for** you by an admin (marked **Raised for you by …**).",
        ] },
        { kind: "p", text: "Nobody else can open your incident by guessing its number. If someone may not see an incident, IMS says only **Incident not found**." },
      ],
    },
    {
      id: "page",
      title: "The incident page",
      summary: "A progress line, the history, and a box to write in.",
      blocks: [
        { kind: "list", items: [
          "**The top:** the incident number (a copy button is beside it), who raised it, the status, the priority and the type, and a progress line.",
          "**How this incident was raised:** your own words, the quick check you did and your pictures.",
          "**Audit trail:** every comment, referral, report and answer, with who wrote it and when. Nothing is deleted.",
          "**Full details:** type, status, priority, your contact number, the place and the PAX. On a phone a switch moves between the history and the details.",
          "**Take action:** the box where you write. It opens once the support team has processed your incident.",
        ] },
        { kind: "p", text: "When the incident is resolved or closed, the audit trail has a **Download PDF** button." },
      ],
    },
    {
      id: "status",
      title: "What the status words mean",
      summary: "New, Processed, Pending, Resolved, Closed.",
      blocks: [
        { kind: "terms", items: [
          { term: "New", means: "Raised. Nobody from C&IT has replied yet." },
          { term: "Processed", means: "An admin has replied and the job is being worked on. (The progress line calls it “In progress”.)" },
          { term: "Pending Telecom Action", means: "C&IT handed the job to the Telecom department and is waiting for their report." },
          { term: "Pending ETL Action", means: "C&IT handed the job to the ETL department and is waiting for their report." },
          { term: "Resolved", means: "The work was done and the problem is solved." },
          { term: "Closed", means: "No service is needed any more. It is **not** the same as solved." },
        ] },
        { kind: "p", text: "A job sent to a vendor (Network or Biometric team) keeps the status **Processed**. Resolved and Closed are two separate endings; neither comes after the other." },
      ],
    },
    {
      id: "answers",
      title: "When the support team gives the solution: your three answers",
      summary: "Resolved, Not resolved, or Close incident.",
      blocks: [
        { kind: "p", text: "When the support team has done the work they write **Solution given**. The page then says “The support team has given the solution. Tell them how it went.” and shows three buttons:" },
        { kind: "terms", items: [
          { term: "Resolved", means: "Press it only if their work solved your problem. Write what happened (at least two words) and give 1 to 5 stars. Then press **Yes, it is resolved**. The incident becomes Resolved at once." },
          { term: "Not resolved", means: "The problem is still there. Say what is wrong, for example “the new password does not work”, and press **Tell the support team**. The incident stays open and the admin acts again." },
          { term: "Close incident", means: "You do not need any service on this incident any more, for any reason. Choose a reason and write why." },
        ] },
        { kind: "warn", text: "Close is not Resolved. If the support team solved your problem, do not close. Press **Resolved**, so that they get your thanks and your stars. A closed incident counts as “not solved”." },
        { kind: "p", text: "Before the solution is given you can still write a comment (**Submit Update**) or press **Close Incident**." },
        { kind: "p", text: "You answer first. For 3 days the admin cannot close it while waiting for you. If you do not answer in 3 days, the admin may resolve or close it." },
      ],
    },
    {
      id: "reopen",
      title: "If the problem comes back: re-open",
      summary: "Within 15 days of the ending.",
      blocks: [
        { kind: "p", text: "You can re-open a Resolved or Closed incident for **15 days** after it ended. The page shows the last date. Write why (at least two words) and press **Re-open incident**." },
        { kind: "list", items: [
          "The status goes back to **Processed** and a new round of work begins.",
          "The old report, the old solution and the old troubleshooting record no longer count.",
          "After 15 days the page says: “Please raise a new incident.”",
        ] },
        { kind: "p", text: "Only the person who raised it, or the person it was raised for, can re-open." },
      ],
    },
    {
      id: "comments",
      title: "Writing comments",
      summary: "Spell check underlines mistakes. You can edit a comment once.",
      blocks: [
        { kind: "list", items: [
          "Write in **Provide a detailed update** and press **Submit Update**.",
          "Mistakes are underlined as in Gmail. The check runs on a DSP server; your words do not leave DSP. You can switch it off in the account menu (**Spell Check**).",
          "You can edit your own comment **once**, and only while the incident is Processed.",
          "Pictures can be added only by the person who raised the incident, in the first 30 minutes.",
        ] },
      ],
    },
    {
      id: "wait",
      title: "How long will it take, and how will I know?",
      summary: "IMS has no timers and sends no e-mail. Look again.",
      blocks: [
        { kind: "p", text: "IMS does not promise a time for a priority, does not mark incidents as overdue and does not close them by itself." },
        { kind: "warn", text: "IMS does not send you an e-mail or SMS when the team replies. Open your incident from time to time. The one e-mail IMS sends is a security alert after your ESS password is reset." },
        { kind: "p", text: "If it is urgent, keep your phone or PAX free: the admin calls the number you gave." },
      ],
    },
  ],
};
