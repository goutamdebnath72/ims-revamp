// lib/guide/guideRaise.ts
// The second tab (my request, 2026-12-31): how to raise an incident, step by step. Read from components/raise and lib/raise-rules.ts on that day.
import type { GuideTab } from "./guideTypes";

export const RAISE_TAB: GuideTab = {
  id: "raise",
  label: "Raise an incident",
  audience: "Employees, admins and sup-admins",
  intro: "The form has three cards. Each one opens when the one before it is complete.",
  sections: [
    {
      id: "overview",
      title: "The three steps in one look",
      summary: "Type and place, then title and words, then your contact number.",
      blocks: [
        { kind: "steps", items: [
          "**Incident & Location:** choose the type and the priority, answer the quick check if there is one, and write the place.",
          "**Title & Description:** a short title, then the problem in your own words. Pictures are optional.",
          "**Contact & Submit:** the number where C&IT can reach you, then **Submit Incident**.",
        ] },
        { kind: "p", text: "A glowing frame shows the part you should work on now. The panel on the right shows who you are, a **Readiness Checklist** and a small preview." },
        { kind: "tip", text: "**Submit Incident** stays grey until every line of the Readiness Checklist has a green tick. If it is grey, look at the checklist: the line without a tick is what is missing." },
      ],
    },
    {
      id: "step1",
      title: "Step 1: type, priority and place",
      summary: "Choose the right type. The place is written in capital letters.",
      blocks: [
        { kind: "h", text: "Incident Type" },
        { kind: "p", text: "Choose what is nearest to your problem. A few types need care:" },
        { kind: "list", items: [
          "**INTERNET (Google)** means the open internet only. If dsp.com, SAP and everything else are also gone, choose **NETWORK**.",
          "**ESS PASSWORD** cannot be raised for yourself, because without your password you cannot sign in. Ask a colleague to raise it with your ticket number.",
          "**SAP PASSWORD** asks first whether your SAP ID is your SAIL P/No (**ID - SAIL P/No**) or some other ID (**ID - Not SAIL P/No**).",
          "If you change the type, the answers you gave to the quick check of the old type are dropped.",
        ] },
        { kind: "h", text: "Priority" },
        { kind: "terms", items: [
          { term: "Low", means: "A small inconvenience." },
          { term: "Medium", means: "The normal choice. Work is slowed." },
          { term: "High", means: "Urgent. Work has stopped." },
        ] },
        { kind: "p", text: "Priority is a label for C&IT to sort the list. It does not start a timer. An admin may change it later." },
        { kind: "h", text: "Department and Location" },
        { kind: "list", items: [
          "**Department** is filled in for you from the employee directory and cannot be typed. It is the department of the person the problem is about.",
          "**Location** is where the problem is, for example the control room or a room number. It is always shown in capital letters.",
          "IMS remembers where you raised from last time and fills it in. Executives are offered up to 10 earlier places in a small list. You can always change it.",
        ] },
      ],
    },
    {
      id: "step2",
      title: "Step 2: title, description and pictures",
      summary: "Write it like an e-mail: a short subject, then the full story.",
      blocks: [
        { kind: "list", items: [
          "**Job Title:** at most 35 letters. Think of it as the subject line of an e-mail. IMS suggests one for the type; change it if you wish.",
          "**Detailed Description:** the body of the e-mail. Write the exact symptom, any error message, the place or machine, and what you already tried.",
          "**Pictures (optional):** up to 3. A photo of the screen or of the error message helps a lot. Only the C&IT administrators and the people the incident concerns can see them.",
        ] },
        { kind: "p", text: "Pictures are made smaller on your PC before they are sent, and hidden camera data such as the place is removed. Photos from a phone in HEIC form cannot be read: share them as JPEG. You can add pictures only in the first 30 minutes after raising." },
        { kind: "tip", text: "You do not type the quick check. IMS writes what you answered under your words, so the admin can read it in order." },
      ],
    },
    {
      id: "step3",
      title: "Step 3: contact number and Submit",
      summary: "Give a number where someone will answer when C&IT calls.",
      blocks: [
        { kind: "list", items: [
          "**Executives** (ticket numbers starting with 4) give their 10-digit CUG mobile number. IMS fills in your own.",
          "**Everyone else** gives a 5-digit PAX starting with 4, or the 10-digit CUG of a relevant executive.",
          "IMS offers the PAX numbers already known for your department and place. You can still type your own.",
        ] },
        { kind: "p", text: "After you type a number, two Yes / No questions appear: **Is the PAX active?** and **Are you available to take a call from C&IT on this number?** Both must be **Yes**. If the PAX is dead, or nobody will be there, give another number that works." },
        { kind: "p", text: "Executives may also give an **Area PAX**, a number for the people at that place, and tick that it works." },
        { kind: "p", text: "Press **Submit Incident** once. It switches itself off while it sends. If the same person sends exactly the same incident again within 2 minutes, IMS gives back the first one instead of making a second. **Reset** clears the form." },
      ],
    },
    {
      id: "saved",
      title: "Your work is saved automatically",
      summary: "Leave and come back within 4 hours. You lose nothing.",
      blocks: [
        { kind: "p", text: "IMS saves your answers a moment after every change. The draft is kept for **4 hours**. To come back, open Chrome, go to www.dsp.com, click IMS and sign in. The form opens at the same step with an amber bar **Resumed from Your Exact Last Step**." },
        { kind: "terms", items: [
          { term: "Locate Step", means: "Takes you to the part you were working on." },
          { term: "Start Fresh", means: "Clears the form and the saved draft." },
        ] },
        { kind: "h", text: "The two kinds of “saved” message" },
        { kind: "list", items: [
          "A **big card** (“Your work is saved. You will not lose anything.”) appears when you must really leave the page, for example to restart the PC or close Chrome. Wait until it says you can go.",
          "A **thin blue line** appears when the page can stay open, for example while you restart the broken PC and fill the form on another one. Just leave this page open.",
        ] },
        { kind: "warn", text: "If the big card says “Your work is NOT saved yet”, do not leave. Press **Try saving again**." },
        { kind: "p", text: "If the same draft was changed on another PC, a red bar asks which version to keep: **Use that version** or **Keep this screen**." },
      ],
    },
    {
      id: "after",
      title: "After you press Submit",
      summary: "You get an incident number. Your part does not end here.",
      blocks: [
        { kind: "p", text: "A green card says **Incident Submitted Successfully** and shows the incident number, such as 20261231101709-E6BD (the date and time, then four letters or digits)." },
        { kind: "list", items: [
          "**View Incident Details** opens the incident.",
          "**Raise Another Incident** gives an empty form.",
        ] },
        { kind: "warn", text: "Your part does not end at Submit. Open the incident again and again and read who has written; the admin, the vendor or Telecom may be waiting for your answer. When it is resolved, close it yourself with a short comment, or re-open it if you are not satisfied." },
      ],
    },
    {
      id: "onbehalf",
      title: "For admins: raising for a caller on the phone",
      summary: "Choose Another User, and answer the quick check for the caller.",
      blocks: [
        { kind: "p", text: "Admins see a switch **For Myself / Another User**. Choose **Another User** when someone telephones you with a problem." },
        { kind: "steps", items: [
          "Choose **DSP Employee** and type the 6-digit ticket number. IMS shows **Verified employee** with the name. Until then the rest stays locked.",
          "Or choose **Not a DSP Employee** (CISF, a contractor, a visitor) and type the caller’s name and organisation. There is no ticket and no department.",
          "Do the quick check with the caller on the line. You answer for them. Admins cannot skip it.",
          "The department, the contact number and the place are the caller’s, never your own.",
        ] },
        { kind: "p", text: "The employee sees the incident in their own sign-in, with your name as the one who raised it. A caller who is not a DSP employee has no IMS sign-in, so you answer for them by phone." },
      ],
    },
  ],
};
