// lib/guide/guideChecks.ts
// The third tab (my request, 2026-12-31): the quick checks of the raise form, in simple words. Most people never need most of this: the page asks the questions one at a time. The words and the order are read from components/raise on that day.
import type { GuideTab } from "./guideTypes";

export const CHECKS_TAB: GuideTab = {
  id: "checks",
  label: "Quick checks",
  audience: "Everyone who raises an incident",
  intro: "For many problem types IMS asks a few short questions before the form opens. They are the same steps a C&IT person would do with you. Many problems end here.",
  sections: [
    {
      id: "how",
      title: "How a quick check works",
      summary: "Answer in order. A red star means the answer is needed.",
      blocks: [
        { kind: "list", items: [
          "The questions open one after another. A question with a red star must be answered.",
          "Press an answer again to take it back. If you change an early answer, the later ones are cleared.",
          "Your answers are saved with the draft, and written into the incident for the admin to read.",
          "**Show Me How** and guide buttons open pictures you can zoom.",
          "The checks that end in “fixed” show a green card. Then you do not raise anything.",
        ] },
        { kind: "tip", text: "Do the steps on the PC that has the problem. It may be a different PC from the one you are using for this form." },
      ],
    },
    {
      id: "network",
      title: "Network and internet (including dsp.com and SAP connection)",
      summary: "Does the PC start? Which things open? Then the LAN lights.",
      blocks: [
        { kind: "p", text: "This check opens for NETWORK, INTERNET, DSP.COM applications, SAP CONNECTIVITY and iLink." },
        { kind: "steps", items: [
          "**Does the PC start properly** (Windows loads and the desktop with icons and taskbar appears)? If **No**, the check stops: this is a PC or Windows fault, not a network fault. Contact the ETL department (their PAX numbers are shown). You may still raise the incident.",
          "**Which of these does not open?** www.dsp.com (intranet), SAP, iLink, Internet (Google / sail.in). For SAP and iLink choose **Not Installed** if the PC does not have them. Internet needs the Windows Proxy to be set.",
        ] },
        { kind: "terms", items: [
          { term: "Everything opens", means: "The network is fine. The last question asks whether a particular dsp.com page does not open (see below)." },
          { term: "Some open, some do not", means: "The network is fine. Only one program has a problem, so a network visit will not help. The page gives first-aid steps for that program." },
          { term: "Nothing opens", means: "A total outage. Go to the next section." },
        ] },
        { kind: "h", text: "When only one thing fails" },
        { kind: "list", items: [
          "**www.dsp.com:** press Ctrl + F5, try another browser, check the proxy exceptions.",
          "**Internet (Google):** check the Windows Proxy settings (the guide button **Windows Proxy** shows them), or try another browser.",
          "**SAP:** Is the SAP Logon shortcut on the Desktop? Does it show ECC Production? If the options are missing, download and run **SAPLIFELINE**. If the dialog does not open at all, restart the PC once and double-click once.",
          "**iLink:** Is the shortcut on the Desktop? If yes, close any frozen iLink window and open it again, or sign out of Windows and back in.",
        ] },
        { kind: "p", text: "IMS may suggest a better type with a button such as **Switch Type to INTERNET**. At the end press **Yes — Issue Fixed!** or **No, still failing — Proceed to raise incident**." },
      ],
    },
    {
      id: "outage",
      title: "When nothing opens: restart, modem and the LAN lights",
      summary: "Restart, check the modem, read the two small lights, ask about power.",
      blocks: [
        { kind: "steps", items: [
          "**Restart that PC and wait 30 seconds** after the desktop appears, then test again. About half of the problems end here. Answers: **Fixed — All Open Now**, **Some Open — Only 1 App Fails**, **Still Down — Nothing Opens**.",
          "**Does this PC connect through a modem?** A modem is a small box with blinking lights between the wall socket and the PC. If yes, switch it off, wait 30 seconds, switch it on and wait about 2 minutes.",
          "**Look at the two small round lights on the LAN port** behind the CPU and choose what you see: both off, only the steady light, only the blinking light, or both glowing properly (one steady, one blinking). A PC that is switched off shows no light.",
        ] },
        { kind: "terms", items: [
          { term: "Both off, or only blinking", means: "No link. IMS asks whether there is load shedding (a power cut) at the place of the network switch that serves your area. If yes, ring the MRS department to restore power; the network returns by itself. If no, it is a physical fault and the job goes to the Network Team." },
          { term: "Only steady, or both glowing", means: "The wire link is fine. Wait 10 minutes and restart again; the connection often returns. If it does not, forward it to the Network Team." },
        ] },
        { kind: "tip", text: "If you fill the form on another PC, leave this page open while you restart the broken one. A thin blue line says your answers are saved." },
      ],
    },
    {
      id: "dsppages",
      title: "One dsp.com page does not open",
      summary: "Universal Search, or some other page.",
      blocks: [
        { kind: "p", text: "When everything opens, the last question is whether any particular page of dsp.com does not open." },
        { kind: "list", items: [
          "**Universal Search (the employee search):** download **SAPLIFELINE** and run it as administrator on this PC. It fills the PC’s hosts file. Then check whether Universal Search opens.",
          "**Another page:** clear the browser history (Ctrl + H, Delete browsing data, All time), set the proxy Exceptions as shown in the guide, optionally restart, then open the page again.",
        ] },
        { kind: "p", text: "Answer **Yes, it opens now** (no incident is needed) or **No, it still does not open** (raise the incident below)." },
      ],
    },
    {
      id: "cctv",
      title: "CCTV camera problem",
      summary: "All cameras or some? Power at the DVR? Viewed on a PC or a TV?",
      blocks: [
        { kind: "p", text: "IMS tells which team should come, so the right people reach you first." },
        { kind: "steps", items: [
          "**Which camera views are missing?** If **only some**, this is not a network fault. A camera or its cable is the suspect: Telecom’s work. Name the cameras in your description.",
          "If **all**, is there **load shedding at the place of the DVR**? If yes, the DVR and cameras cannot work. Ring MRS. After power returns the DVR needs a few minutes.",
          "**How do you see the cameras?** On a TV or monitor plugged straight into the DVR, the network is not involved: check the TV is on and on the right input and the DVR light is on; otherwise it is Telecom’s work.",
          "On a PC: does the PC start (as above)? What opens? Is there a modem? Then: does the viewer say **It cannot connect to the DVR**, or does it connect but show **black pictures**? Black pictures mean the network is fine and the cameras or cables are the suspect.",
        ] },
        { kind: "p", text: "The check ends with a plain verdict: the C&IT network team, Telecom, the MRS department or the ETL department. It never closes the incident by itself; the admin refers it." },
      ],
    },
    {
      id: "bams",
      title: "BAMS attendance (Biometric)",
      summary: "Five problems, each with its own short path.",
      blocks: [
        { kind: "terms", items: [
          { term: "Sign-in page not appearing", means: "Choose your Windows version, set the Proxy Exceptions (the most common fix), clear the browser history, then as a last option try another browser or install Chrome afresh (download buttons for 64-bit and 32-bit are given)." },
          { term: "Sign-in fails with the correct password", means: "ESS, IMS and Biometric share one password. The only fix is an ESS password reset by an admin, so raise it through a colleague’s sign-in, not your own. After the reset: sign in to ESS first and change the password, then wait at least 30 minutes before trying Biometric." },
          { term: "OTP SMS not received", means: "Restart the phone and clear old SMS; then look in “Spam and blocked” in the SMS app and mark the OTP as not spam." },
          { term: "Portal shows Absent, but I was present", means: "Your HOD can correct your attendance. Ask the HOD first. If it is still wrong, the page names who you may contact." },
          { term: "Face-reading machine problem", means: "Choose: captured by the machine but not shown in the portal (the machine has probably lost its link; it keeps the data and sends it when it reconnects), time mismatch, or another problem. The page names who to contact." },
        ] },
        { kind: "p", text: "Each path ends with **Yes, it is solved** (nothing to raise) or goes on to the form." },
      ],
    },
    {
      id: "sapgui",
      title: "SAP GUI installation",
      summary: "About 15 minutes. Most people can install it themselves.",
      blocks: [
        { kind: "p", text: "SAP GUI comes in three versions: 7.30, 7.50 and 7.70. Windows 7 can use only 7.30. The steps open one after another:" },
        { kind: "steps", items: [
          "Choose your Windows version.",
          "**Uninstall the old SAP programs** from the list of installed programs (the SAP ones and the three SAP runtime programs; Microsoft’s own stay). **Show Me How** has pictures.",
          "**Check the SAP folder** in Program Files (x86). A leftover folder named SAP blocks the new installation; delete it with Shift + Delete.",
          "**Restart the PC** once. Your answers are saved and you come back to this page.",
          "**Choose the version** (7.50 and 7.70 need WinRAR; 7.70 also needs Java; the page gives the downloads).",
          "Make a folder named **temp** on the Desktop and **download** the SAP GUI file into it.",
          "**Install** with the guide (**Open the Installation Guide**; a PDF you can zoom).",
          "Open **SAP Logon** and double-click **ECC Production**. If the SAP sign-in page appears, you are done.",
        ] },
        { kind: "p", text: "If the four connection options are missing, or you see “Logon balancing error 88”, the page shows an extra helper for exactly that. For error 88, first make sure dsp.com and Google open; if not, it is a proxy or network problem." },
        { kind: "p", text: "If the sign-in page did not appear, raise the incident. Everything you did is written into it." },
        { kind: "warn", text: "A forgotten or wrong SAP user id or password is a different type: SAP PASSWORD / AUTHENTICATION." },
      ],
    },
    {
      id: "sappwd",
      title: "SAP password and ESS password",
      summary: "No quick check, but a few rules.",
      blocks: [
        { kind: "h", text: "SAP PASSWORD" },
        { kind: "list", items: [
          "**ID - SAIL P/No**: only for your own account. Tick that the request is for your own account.",
          "**ID - Not SAIL P/No** (for example an id shared within a department): type the id. It must not be a SAIL P/No. On the SAP sign-in screen the id must show **locked** in red at the bottom. The admin cannot act until it is locked.",
          "For this kind of id choose **Just Unlock the ID** (you will keep the old password) or **Reset Password & Unlock ID**.",
        ] },
        { kind: "h", text: "ESS PASSWORD" },
        { kind: "list", items: [
          "A colleague raises it for you: type your 6-digit ticket number in **Affected Employee’s Ticket No.** You cannot raise it for yourself.",
          "The admin resets it to a temporary password. Sign in to ESS first and change it at once. You will get a security e-mail about the reset.",
        ] },
      ],
    },
    {
      id: "srm",
      title: "SRM portal and EPMS password: do you need an incident?",
      summary: "One question. A password change needs no incident.",
      blocks: [
        { kind: "list", items: [
          "**SRM portal:** to change your SRM password you do not need an incident. Sign in to SAP and, from inside your own SAP account, send a mail to the id shown on the screen.",
          "**EPMS password:** C&IT does not reset it. The page shows the name and CUG number of the executive to call.",
        ] },
        { kind: "p", text: "If your problem is something else, choose **Something else is wrong** and the form opens." },
      ],
    },
    {
      id: "fixed",
      title: "When the check fixes it",
      summary: "A green card. Press Done and nothing is raised.",
      blocks: [
        { kind: "p", text: "A green card says something like **Great! Your connectivity is back up** or **You do not need to raise an incident**." },
        { kind: "list", items: [
          "**Done — Clear & Reset Form** clears the form and the saved draft. You will not be brought back to this page when you sign in again.",
          "A small link such as **Wait — It stopped working again** takes the answer back.",
        ] },
      ],
    },
    {
      id: "skip",
      title: "If you cannot do the check now: Request Visit Directly",
      summary: "For employees only. An admin then troubleshoots with you by phone.",
      blocks: [
        { kind: "p", text: "In the Network, CCTV and BAMS checks a switch at the top reads **Quick Check / Request Visit Directly** (for BAMS and SAP GUI: **Skip & Raise Directly**). Use it only when you really cannot do the steps now, for example you are away from the PC." },
        { kind: "steps", items: [
          "Choose **Request Visit Directly**.",
          "Optionally write a note (“please come to my seat”).",
          "Tick the box: **I cannot do these checks now. Please raise this complaint and send help.**",
        ] },
        { kind: "warn", text: "Admins and sup-admins never get this way out. They must do the check, by phone with the caller." },
        { kind: "h", text: "Why the quick check matters: no troubleshooting, no referral" },
        { kind: "p", text: "An admin can hand a job to Telecom, ETL or a vendor only when the incident holds real troubleshooting. Either you finished the quick check to its end, or the admin phoned you and recorded the checks. If you skip, the admin will phone you first. So be reachable on the number you gave." },
      ],
    },
  ],
};
