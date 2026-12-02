# Where AI can help IMS: an evaluation

> Written 2 Dec 2026, from reading the code of `ims-revamp` as it is today (not from its data: I have not seen the incidents, see section 9).
> Written for: the owner of IMS, to read, decide on and, if he wishes, show to the HOD of C&IT.
> It belongs to `IMS_MODERNIZATION_PLAN.md` (section 10, phase 6) and refines it. It is a noted list of possible uses only (decided 2 Dec 2026): nothing in it is built, except that the type and priority a user first chose are now kept.

---

## 1. The short answer

AI helps IMS most **before an incident is raised** and **in the first minutes after it is raised**, not in the screens' speed.

| Aim you named | What really moves it | Where AI is needed |
|---|---|---|
| Fewer wrong incident types | Ask the user the right questions first; suggest the type from the words; learn from what admins correct | Suggestion from the description; the questions themselves are a fixed tree |
| Fewer incidents that need no admin (restart, LAN card, one application down) | A guided check **before** the form, in your own sequence (restart first, then the four-application test) | Little: the tree is rules. AI only picks the right tree from free text and talks in the user's words |
| Less downtime | First response in the right order; the right team the first time; one outage seen as ONE outage; nothing left waiting unseen | Similar past incidents, ordering the checks, clustering, summaries |
| Admins who are not equally expert | A first-response guide per incident, drawn from your team's own past resolutions | Retrieval of similar resolved incidents; drafting the update text |
| Application performance | Server-side totals, parallel queries, lazy libraries (plan section 8) | **None.** AI does not make a screen faster. It makes the *process* faster by removing incidents and mistakes |
| Accuracy | Keep what the user first chose, ask for what is missing, never let the AI decide | Detecting a probable mismatch; asking for a missing detail |

One rule from the plan stays above everything: **assist, never decide.** The user or the admin always presses the button. IMS must work fully with AI switched off.

## 2. What the code tells me today (the evidence)

- The form asks for **42 incident types** in one drop-down, a Low/Medium/High priority chosen by the user, a department, a location, a contact number (a 5-digit PAX, or a 10-digit CUG for executives), a job title of at most 25 characters, and a free description.
- The system already records, for every incident, the user's **IP address**, the **department**, the location and the time (shift A, B or C).
- An admin can **change the type and the priority**; after the first change each is **locked** (`isTypeLocked`, `isPriorityLocked`) unless the type is unlocked again. Each change is written to the audit trail as "Incident Type Changed" or "Priority Changed". This is a ready-made record of *how often users choose wrongly*.
- **A gap:** the type the user first chose is **not kept** after an admin changes it (the audit line says only the new type). So today the size of the wrong-type problem can be counted, but not *which* wrong types are the common ones. This must be fixed first (section 7, step 1).
- Telecom and ETL referrals exist as task lists. Resolution and closing carry a comment and a rating. Every resolved incident therefore has a **written resolution**, which is the raw material for guiding admins.
- Some types are already special (the "system" types: SAP functional, Jagriti, SBI gateway; the password types; the two vendors only see network or biometric incidents).

## 3. The ideas, in the order I would build them

### A. A guided check before the form (the biggest win, and mostly no AI)

Your own example, as a flow:

1. **"What is not working?"** The user ticks any of the four things he uses every day: SAP, ILink, dsp.com, Internet.
2. **The tree decides.**
   - Only SAP fails: not a network incident. Offer the SAP checks (logon, VPN, password), then the type SAP CONNECTIVITY or SAP PASSWORD/AUTHENTICATION.
   - Only ILink: the ILink checks, then the right type. Only dsp.com: DSP.COM APPLICATIONS. Only Internet: INTERNET (proxy, browser, site).
   - **All four fail:** it is probably the PC's network card or the line. **"Restart your PC, wait three minutes after you sign in, and test again."** A hung LAN card clears itself in a large share of cases, and this single step would remove those incidents.
   - Still all four after the restart: "Is the cable firmly in, and does the small light at the socket blink? Does the PC next to you work?" If the neighbours also fail, it is a **group** problem (switch, area): raise NETWORK with high priority and the answers attached.
3. **The incident is raised already filled in:** type, suggested priority, and a line "Restarted: yes; cable checked: yes; neighbours: also down". The admin starts with the facts.
4. **"Solved without raising an incident"** is a button, and it is counted. That number is the real measure of downtime saved.

The tree is **data, not code** (a small file per playbook that C&IT edits), so your team can improve it without a programmer. The AI's part is only to choose the right playbook from what the user types ("my net is not working", Hindi, Bengali or English), to answer a follow-up in plain words, and to write the summary.

### B. Suggesting the type and priority from the words

- While the user types the job title and description, IMS suggests a type (and a priority with its reason) and asks: "This looks like INTERNET. Is that right?" It never chooses silently.
- It also **warns on a mismatch**: the user picked NETWORK but wrote "SAP shows error when I post an invoice".
- **How it is judged:** the history of admin changes is the answer sheet. When an admin corrected a type, the final type is the truth for that description. A test set is built from past incidents, exactly as ESS's omnibar is tested with its golden questions, and a new model or prompt must score at least as well as the last one.
- **Cost:** a small, fast model (or a local one) is enough; a classification of a short text costs paise.

### C. One outage, not fifty incidents

- If several NETWORK (or SAP, or dsp.com) incidents arrive from one department, location or IP range within a short time, IMS shows the admin **one probable outage** with a count, tells the vendor team at once, and shows new users a banner: "Already reported at 10:42, the team is working on it." Duplicates stop; admins stop answering the same call fifty times.
- This is counting and time windows. AI is needed only to write the one-line summary.

### D. A first-response guide for the admin

When an admin opens an incident:

- **The checks in order**, for the type and for what the user already tried ("he restarted; skip that").
- **Three similar resolved incidents** (found by meaning, not by words) with how they were resolved, and who resolved them.
- **Questions to ask the user** ("which SAP system? which t-code? the exact message?").
- **A draft of the update comment** that the admin edits and sends.
- **Escalation hints** with the reason: refer to Telecom, ETL, or the network vendor, as the past incidents of this kind were.
- For a newer admin, a "guided mode" that shows the steps one by one. For an expert, it stays out of the way.
- The knowledge comes from **your own history and documents**: past resolutions, the vendors' contact sheet, SOPs the team already has, error-code lists. The AI never answers from its own general knowledge about DSP's systems (the same rule that ESS follows for pay and tax: ask, code, test).

### E. Not letting anything wait unseen

- A **waiting-time watch** per priority: an incident still "New" past its target gets a nudge to the shift, then to the HOD.
- A **shift hand-over note** at the end of shifts A, B and C: the open incidents, what was tried, what is next. Drafted by AI, checked by the outgoing admin.

### F. Finding what keeps coming back

- By IP, department, location and type: "the same PC has raised a LAN-card incident three times in a month" points to a **hardware replacement**, not a fourth restart.
- A **weekly summary for the HOD**: the top recurring problems, the types most often corrected, the hours lost, the busiest shifts. Numbers are counted by code; AI only writes the plain-language paragraph around them.

### G. Smaller helps

- **Complete incidents:** if the description lacks the error message, IMS asks for it before submitting.
- **Passwords:** a short, clear guide for the ESS and SAP password incidents (what the admin will need, how long it takes) before the user raises one.
- **Language:** the user may write in Hindi, Bengali or English; the admin sees the English summary and the original.

## 4. What I would **not** do

- No AI that resets a password, closes an incident, changes a type or contacts a vendor by itself.
- No answer from the model's general knowledge about DSP systems, SAP configuration or security.
- No reading of a user's other records. IMS shows the model only the incident text, masked (names, ticket numbers, PAX and mobile numbers removed first), the type list and the playbooks.
- No dependence: if the model is down or the office has no model yet, the guided check (A), the counting (C, E, F) and the old form still work.

## 5. Design rules

1. **Plugs, as in the plan (section 10):** one place that talks to a model, so that a cloud model now and the office's own server later is a setting, not a rewrite. The office AI server (the open model on its own GPU) is the target; Gemini is the cloud stand-in.
2. **Everything the AI suggested is recorded** (what it suggested, what the person did), in a table of its own. That is the learning material and the proof of whether it helps.
3. **A switch for each feature** (the HOD can turn any of them off), and a **pilot with C&IT admins first**.
4. **Speed budget:** a suggestion appears within about two seconds of the user stopping to type, and the form never waits for it.
5. **Cost budget:** cache repeated questions, use the small model for classification, run the heavy model only for the admin guide.
6. **Test before trust:** a test set from past incidents, a score for every change, and a written record of the scores (as ESS keeps for its omnibar).

## 6. How the pieces fit the plan

| Piece | When | Needs |
|---|---|---|
| Keep the **original type and priority** the user chose | **Done on 2 Dec 2026** (`sql/01_original_choice.sql`, two columns; no "Created" audit line was added) | Nothing else |
| The **guided check (A)**, rule-based, with the "solved without an incident" button | I suggest **pulling it forward into phase 5** (it works with no AI, and it is the largest saving) | Your playbooks for the top types |
| The **counting** features: outage grouping (C), waiting-time watch (E), recurring problems (F) | Phase 5 or 6 | Server-side queries from phase 5 |
| **AI suggestion** of type and priority (B) | Phase 6 | The model plug, the test set |
| **Admin first-response guide** (D), shift notes, HOD summary | Phase 6, after B has proved itself | A search over past resolutions, the model plug |

Phases 0 to 5 are not delayed by any of this. The one change I propose is to do the guided check early, because it pays back the soonest.

## 7. What I need from you (in this order)

1. **A read-only count from the database**, so that the plan rests on facts: incidents per month and per type; how many had their type or priority changed by an admin, and into which type; time from "New" to "Resolved" by type and priority; how many are reopened; how many are NETWORK or INTERNET. I can write the script (counts only, no names or text); you run it, because I cannot reach the IMS database.
2. **Your troubleshooting sequences** for the ten most common types, even as rough notes (what you would ask, what you would check first, in what order). These become the playbooks.
3. **How many admins and shifts, and the usual number of incidents a day**, so I can size the cost.
4. **Whether the network has any monitoring** (ping or switch status, DHCP logs) that IMS could be told about. With it, idea C can see an outage *before* anyone raises an incident.
5. **The target times** you hold yourself to (by priority), for the waiting-time watch.
6. **When the office's own AI server is expected**, and whether incident text may go to a cloud model in the meantime (after masking) or must wait.

## 8. How I would show it worked

Before: the numbers of step 1 above. After a pilot month: incidents per week, the share solved by the guided check, the share of types corrected by admins, the time to first response, the time to resolve. If a feature does not move a number, it is switched off.

## 9. Limits of this document

It is written from the code, not from the incidents. It does not know how often users choose wrongly, how many incidents a restart would have removed, or which types hurt most. Those are exactly what step 1 of section 7 measures, and the order of section 3 may change when the numbers arrive.
