// lib/guide/guide.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/guide/guide.test.ts   (it also runs with `npm test`)
// The words of the IMS user guide (lib/guide) are checked here (my request, 2026-12-31): the shape, my wording rules, no personal data, the search, and that the button and the window labels the guide tells people to press still exist in the code.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { GUIDE_TABS, GUIDE_UPDATED } from "@/lib/guide/guideContent";
import { searchGuide, sectionText, type GuideBlock } from "@/lib/guide/guideTypes";

const allText = GUIDE_TABS.flatMap((t) => [t.label, t.audience, t.intro, ...t.sections.map(sectionText)]).join("\n");
const rawText = (b: GuideBlock): string[] => (b.kind === "steps" || b.kind === "list" ? b.items : b.kind === "terms" ? b.items.flatMap((i) => [i.term, i.means]) : [b.text]);
const everyString = GUIDE_TABS.flatMap((t) => t.sections.flatMap((s) => [s.title, s.summary, ...s.blocks.flatMap(rawText)]));

test("the guide has six tabs, each with its own id and a few sections with their own ids", () => {
  assert.deepEqual(GUIDE_TABS.map((t) => t.id), ["start", "raise", "checks", "follow", "teams", "help"]);
  const keys = GUIDE_TABS.flatMap((t) => t.sections.map((s) => `${t.id}/${s.id}`));
  assert.equal(new Set(keys).size, keys.length, "a section id is used twice");
  for (const t of GUIDE_TABS) {
    assert.ok(t.label && t.audience && t.intro, `${t.id} lacks a label, an audience or an intro`);
    assert.ok(t.sections.length >= 3, `${t.id} has too few sections`);
    for (const s of t.sections) assert.ok(s.title && s.summary && s.blocks.length > 0, `${t.id}/${s.id} is empty`);
  }
});

test("every ** pair is closed and no block is empty", () => {
  for (const x of everyString) {
    assert.equal((x.match(/\*\*/g) ?? []).length % 2, 0, `unbalanced ** in: ${x.slice(0, 60)}`);
    assert.ok(x.trim().length > 0, "an empty line in the guide");
  }
  for (const t of GUIDE_TABS) for (const s of t.sections) for (const b of s.blocks) if (b.kind === "steps" || b.kind === "list" || b.kind === "terms") assert.ok(b.items.length > 0);
});

test("my wording rules: sign in (never login), sup-admin, C&IT, no names of the assistant", () => {
  assert.doesNotMatch(allText, /\blog ?in\b|\blog ?out\b|\blogged\b/i, "use sign in / sign out");
  assert.doesNotMatch(allText, /super admin|system admin|superadmin/i, "the word is sup-admin");
  assert.doesNotMatch(allText, /\bCIT\b|\bC and IT\b|\bC & IT\b/, "write C&IT");
  assert.doesNotMatch(allText, /claude|anthropic/i);
});

test("the guide holds no personal data: no e-mail address, no 6-digit ticket number, no 10-digit number", () => {
  assert.doesNotMatch(allText, /@[a-z0-9-]+\./i);
  assert.doesNotMatch(allText.replace(/\b\d{14}-[0-9A-F]{4}\b/gi, ""), /\b\d{6}\b/, "a six-digit number can be a ticket number (the words say 6-digit)");
  assert.doesNotMatch(allText.replace(/\b\d{14}-[0-9A-F]{4}\b/gi, ""), /\b\d{10}\b/);
});

test("the sentences are short enough to read: no line of the guide is over 520 characters", () => {
  for (const x of everyString) assert.ok(x.length <= 520, `too long (${x.length}): ${x.slice(0, 70)}`);
});

test("the search finds a part by all the words typed, in any tab, and nothing for one letter", () => {
  assert.deepEqual(searchGuide(GUIDE_TABS, ""), []);
  assert.deepEqual(searchGuide(GUIDE_TABS, "a"), []);
  const hits = searchGuide(GUIDE_TABS, "load shedding");
  assert.ok(hits.some((h) => h.tab.id === "checks" && h.section.id === "outage"));
  assert.ok(hits.some((h) => h.tab.id === "checks" && h.section.id === "cctv"));
  assert.deepEqual(searchGuide(GUIDE_TABS, "zzzzqq"), []);
  assert.ok(searchGuide(GUIDE_TABS, "RESOLVED close").some((h) => h.tab.id === "follow"), "case does not matter and the words may stand anywhere");
});

test("the date of the last check is a real date written day, month, year", () => {
  assert.match(GUIDE_UPDATED, /^\d{1,2} [A-Z][a-z]{2} 20\d\d$/);
});

// The words the guide tells people to press or read must still be in the code, so that a renamed button shows up here.
function sources(dirs: string[]): string {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|mjs)$/.test(n) && !p.startsWith(join("lib", "guide"))) out.push(readFileSync(p, "utf8"));
    }
  };
  dirs.forEach(walk);
  return out.join("\n");
}
test("the buttons and headings the guide names are still on the screens", () => {
  const code = sources(["app", "components", "lib"]).replace(/&amp;/g, "&"); // JSX writes & as &amp;
  const labels = [
    "Submit Incident", "Request Visit Directly", "Skip & Raise Directly", "Start Fresh", "Locate Step", "Readiness Checklist",
    "Done — Clear & Reset Form", "Solution given", "Resolve Incident", "Confirm solution given", "Confirm resolution", "Re-open incident",
    "Yes, it is resolved", "Tell the support team", "Close the incident", "Save troubleshooting record", "File report",
    "Correct my report (only once)", "Submit referral", "Submit Update", "Reset Filters", "Troubleshoot by phone first",
    "Incident Submitted Successfully", "View Incident Details", "Raise Another Incident", "Referred to you by admins", "PAX Directory Check",
    "Pending Telecom Action", "Pending ETL Action", "Reset ESS Password", "Reset SAP Password", "Just Unlock the ID", "Reset Password & Unlock ID",
    "Refer to Telecom", "Refer to ETL", "Network Team", "Biometric Team", "Refer to SP Admin", "Is the caller's problem clear to you?",
    "Provide a detailed update", "Download PDF", "Not a DSP Employee", "Another User", "Show Me How",
  ];
  const missing = labels.filter((l) => !code.includes(l) && !code.includes(l.replace(/'/g, "’")));
  assert.deepEqual(missing, []);
});

test("the header holds the guide button, and the window is built from the shared dialog and the shared sliding row", () => {
  const layout = readFileSync("components/AppLayout.tsx", "utf8");
  assert.match(layout, /<GuideButton \/>/);
  const win = readFileSync("components/guide/UserGuide.tsx", "utf8");
  assert.match(win, /dsp-shared\/SlideTrack/);
  assert.match(win, /DialogContent/);
  assert.doesNotMatch(win, /\d(px)\b/, "rem only");
});
