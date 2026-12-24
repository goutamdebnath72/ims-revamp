// lib/contact-notice.ts
//
// WHAT THE PEOPLE WHO WORK ON AN INCIDENT ARE TOLD ABOUT HOW TO REACH THE PERSON (owner, 2026-12-23). The answers given under the number (lib/raise-pax-answers.ts: "this PAX is active", "I will be available at this number to talk with C&IT") make the admin and the sup-admin aware from the start, and the Network / BAMS vendor, Telecom or ETL the moment the incident is referred to them (they cannot open it before: lib/troubleshooting.ts vendorMayView).
// Both answers are required and can only be "yes" (a dead PAX, or a person who will not be at the number, must give another one), so the notice is always good news: this number works and the person is there. This file decides the words; components/incident/ContactNotice.tsx draws them and the incident page decides who looks. Pure: no screen, no database.
import { DEPT_PAX_REGEX } from "./raise-rules";
import type { ContactPaxAnswers } from "./raise-journey";

export interface ContactNotice { title: string; text: string; /** the number inside the text, so the screen can make it stand out (my rule, 2026-12-23) */ number: string }

const clean = (v: unknown) => String(v ?? "").trim();
const KIND = (n: string) => (DEPT_PAX_REGEX.test(n) ? "PAX" : "CUG number");

/** `number`: the number given for this incident. Nothing when the person was not asked (an executive's own CUG, an older incident, an answer other than "Yes"). */
export function contactNotice(answers: ContactPaxAnswers, number: string | null | undefined, forOther = false): ContactNotice | null {
  const n = clean(number);
  const what = n ? `${KIND(n)} ${n}` : "The number";
  if (answers.available === "Yes") {
    const title = `You can call the person on this ${n ? KIND(n) : "number"}`;
    // raised for somebody else: the raiser confirmed it for the person the incident is about
    if (forOther) return { title, number: n, text: `The person who raised it confirms that ${answers.active === "Yes" ? `${what} is active and that ` : ""}the person this incident is about will be available at ${answers.active === "Yes" ? "it" : what} to talk with C&IT.` };
    return { title, number: n, text: answers.active === "Yes" ? `The person says ${what} is active and they will be available at it to talk with C&IT.` : `The person says they will be available at ${what} to talk with C&IT.` };
  }
  return null;
}
