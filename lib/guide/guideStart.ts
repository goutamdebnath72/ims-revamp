// lib/guide/guideStart.ts
// The first tab of the guide (my request, 2026-12-31): what IMS is, who you are in it, how to sign in, where things are. Facts read from the code on that day; if a rule changes, change the sentence here and the date in guideContent.ts.
import type { GuideTab } from "./guideTypes";

export const START_TAB: GuideTab = {
  id: "start",
  label: "Start here",
  audience: "Everyone",
  intro: "IMS is the place where you tell C&IT about a problem and follow it until it is solved. Read this page first.",
  sections: [
    {
      id: "what",
      title: "What IMS is for",
      summary: "One place for every computer, network, telephone and SAP problem.",
      blocks: [
        { kind: "p", text: "IMS is the **Incident Management System** of Durgapur Steel Plant. An “incident” is any problem you want C&IT to look at: no network, a camera that shows nothing, an attendance machine that does not read your face, a locked SAP or ESS password, a PC that will not start, and so on." },
        { kind: "p", text: "You write the problem once. IMS keeps it, shows who is working on it, and keeps a record of everything that was said and done." },
        { kind: "tip", text: "Before you write anything, IMS asks a few short questions for most problem types. Many problems are fixed by those questions, and then you do not need to raise an incident at all." },
      ],
    },
    {
      id: "who",
      title: "Who you are in IMS",
      summary: "Your sign-in decides what you see. Seven kinds of people use IMS.",
      blocks: [
        { kind: "terms", items: [
          { term: "DSP employee", means: "Any employee. You raise incidents, follow your own, and answer when the support team gives a solution. You see only your own incidents and those raised for you." },
          { term: "C&IT admin", means: "The support person on duty. Admins reply first, refer jobs to Telecom, ETL or a vendor, and give the solution. They see every general incident." },
          { term: "Sup-admin", means: "A senior C&IT person. Does everything an admin does, and also looks after the system incidents (SAP, Jagriti, SBI payment gateway, web applications) and the jobs that admins hand over." },
          { term: "Telecom and ETL", means: "Employees of those departments. They see only the jobs C&IT referred to them, and they write a report on each job." },
          { term: "Network AMC and Biometric AMC", means: "The two outside vendors. Each has one shared sign-in for all its staff. They see only the jobs that C&IT referred to them." },
        ] },
        { kind: "p", text: "Admin and sup-admin rights are given by the HOD of C&IT in the intranet. If your right is given or taken away, IMS notices within about half a minute and takes you to your dashboard. You do not need to sign in again." },
        { kind: "warn", text: "Only DSP employees who are admins, sup-admins or ordinary employees can raise an incident. Telecom, ETL and the vendors work on the jobs they are given." },
      ],
    },
    {
      id: "signin",
      title: "Signing in",
      summary: "Employees: ticket number and the same password as ESS. Vendors: the id C&IT gave them.",
      blocks: [
        { kind: "steps", items: [
          "Open Chrome, go to www.dsp.com and click **IMS** (or open IMS directly).",
          "Type your 6-digit ticket number in **User ID / Ticket No.**",
          "Type your ESS (payslip) password in **Password**. The eye button shows or hides it.",
          "Press **Sign in** (the Enter key works too).",
        ] },
        { kind: "p", text: "There is no separate IMS password. IMS, ESS and the intranet use the same one. If you change it in ESS, the new one works in IMS." },
        { kind: "list", items: [
          "Vendors use the shared id and password that C&IT gave them. It works in IMS only.",
          "A sign-in lasts 8 hours. An admin is also signed out when the shift changes (A 6:00 to 14:00, B 14:00 to 22:00, C 22:00 to 6:00).",
          "If you close the browser without pressing **Sign out**, you are signed out the next time IMS opens. Refreshing the page or opening another IMS tab does not sign you out.",
          "All times in IMS are Indian time.",
        ] },
        { kind: "warn", text: "After 6 wrong passwords for one ticket number in 15 minutes, further tries from that computer are refused for a while, even with the right password. The page shows the same red message as for a wrong password. Wait 15 minutes and try again." },
        { kind: "p", text: "Cannot sign in? Ring the C&IT Help Desk on PAX 42046." },
      ],
    },
    {
      id: "screens",
      title: "The screens of IMS",
      summary: "A menu on the left, the page in the middle, your account at the top right.",
      blocks: [
        { kind: "terms", items: [
          { term: "Dashboard", means: "The first page. It counts the incidents by status. Press any card to open the matching list." },
          { term: "Raise Incident", means: "The form for a new incident. Admins, sup-admins and employees only." },
          { term: "Search & Archive", means: "Find any incident, new or old, and open its full record." },
          { term: "PAX Directory Check", means: "Admins and sup-admins only. Shows PAX numbers that people typed which do not match the directory." },
          { term: "Pending / All Incidents (SYS)", means: "Sup-admins only. The queue of system incidents." },
        ] },
        { kind: "h", text: "The top right corner" },
        { kind: "list", items: [
          "The **?** button opens this guide.",
          "The sun and moon switch changes between light and dark.",
          "Your round picture: press it to choose or change your picture. It is the same picture in IMS, ESS and the intranet.",
          "Your name opens a menu: Remove picture, Spell Check on or off, Developer reference (for staff, it opens a technical page in a new tab) and **Sign out**.",
        ] },
        { kind: "p", text: "Small messages appear in the bottom right corner and go away by themselves. On a phone, the round menu button at the top left opens the menu." },
      ],
    },
  ],
};
