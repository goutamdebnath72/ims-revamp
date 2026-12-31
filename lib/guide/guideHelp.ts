// lib/guide/guideHelp.ts
// The sixth tab (my request, 2026-12-31): the words and colours of IMS, and the questions people ask most.
import type { GuideTab } from "./guideTypes";

export const HELP_TAB: GuideTab = {
  id: "help",
  label: "Words & questions",
  audience: "Everyone",
  intro: "The colours and marks you see, and short answers to common questions.",
  sections: [
    {
      id: "colours",
      title: "Colours and marks",
      summary: "Status badges, priority colours and the small tags.",
      blocks: [
        { kind: "h", text: "Status badge" },
        { kind: "terms", items: [
          { term: "Blue", means: "New" },
          { term: "Teal / brand blue", means: "Processed" },
          { term: "Amber", means: "Pending Telecom Action or Pending ETL Action" },
          { term: "Green", means: "Resolved" },
          { term: "Grey", means: "Closed" },
        ] },
        { kind: "h", text: "Priority" },
        { kind: "terms", items: [
          { term: "Red", means: "High" },
          { term: "Amber", means: "Medium" },
          { term: "Sky blue", means: "Low" },
        ] },
        { kind: "h", text: "Tags on a person’s name" },
        { kind: "terms", items: [
          { term: "Raised for you by …", means: "Someone raised this incident for you." },
          { term: "On behalf of …", means: "You raised it for someone else." },
          { term: "Caller: …", means: "An admin raised it for a caller who is not a DSP employee." },
          { term: "Referred to you by an admin / With SP Admin", means: "An admin handed the job to the sup-admin." },
        ] },
        { kind: "p", text: "Names show the designation read live from the database. A location is always in capital letters. Dashboard cards use their own colours, which are just to tell them apart." },
      ],
    },
    {
      id: "faq",
      title: "Common questions",
      summary: "Short answers.",
      blocks: [
        { kind: "h", text: "Submit Incident is grey." },
        { kind: "p", text: "Look at the **Readiness Checklist** on the right. The line without a green tick is what is missing. If a quick check is unfinished, finish it, or choose **Request Visit Directly**. A PAX answer of **No** also keeps the button grey." },
        { kind: "h", text: "I closed the page in the middle of raising." },
        { kind: "p", text: "Open Chrome, go to www.dsp.com, click IMS and sign in. The form opens at the same step. Your work is kept for 4 hours." },
        { kind: "h", text: "I pressed Close, but my problem was solved." },
        { kind: "p", text: "Re-open it within 15 days if you still need help. If the problem was solved, the right button was **Resolved**, which also gives the team your stars." },
        { kind: "h", text: "Nobody has replied." },
        { kind: "p", text: "An admin picks up a New incident and writes the first reply. IMS shows no waiting time and sends no e-mail. Open your incident again, and keep the number you gave free." },
        { kind: "h", text: "Who can see my incident?" },
        { kind: "p", text: "You, the person it was raised for, and the C&IT admins (the sup-admin also sees system incidents). Telecom, ETL and a vendor see it only after it is referred to them. Your pictures are seen only by the admins and the people it concerns." },
        { kind: "h", text: "I raised the wrong type." },
        { kind: "p", text: "Write it in a comment. The admin can change the type after the first reply." },
        { kind: "h", text: "My PAX is not in the list." },
        { kind: "p", text: "Type it. Admins later see it in the PAX Directory Check, and it can be added to the directory in the intranet." },
        { kind: "h", text: "Does IMS work on my phone?" },
        { kind: "p", text: "Yes. The menu moves behind the round button at the top left, and tables become cards." },
        { kind: "h", text: "Who do I ring if IMS itself does not work?" },
        { kind: "p", text: "The C&IT Help Desk, PAX 42046." },
      ],
    },
    {
      id: "limits",
      title: "Good to know",
      summary: "What IMS does not do.",
      blocks: [
        { kind: "list", items: [
          "No timers: priority is a label, not a promise of time.",
          "No e-mail or SMS when the team replies (only the security e-mail after an ESS password reset).",
          "Nothing is ever deleted from the audit trail.",
          "Your sign-in is yours. Everything you do is recorded against it.",
        ] },
      ],
    },
  ],
};
