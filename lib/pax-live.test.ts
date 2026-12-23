// The PAX cards follow the directory live (my rule, 2026-12-22): a saved number makes its card fade out by itself, without a refresh and without the others jumping about.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mergeQuietly, paxKey, withoutGone, waitingCount, type PaxCheckState, type PaxReady } from "../components/pax/paxCheckState";
import type { PaxAnomaly } from "./pax-anomalies";

const read = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf8");
const card = (paxNo: string, location = "Gate"): PaxAnomaly => ({ departmentCode: 7, location, paxNo, days: 2, lastSeen: "2026-12-20", kind: "new-place", departmentName: "Stores", directoryNumbers: [], listedFor: "" });
const ready = (anomalies: PaxAnomaly[], leaving: string[] = []): PaxReady => ({ phase: "ready", anomalies, intranetUrl: "http://x", right: "yes", leaving });

test("a card whose number is now in the directory is marked leaving, not cut away, and the others keep their place", () => {
  const { next, gone } = mergeQuietly(ready([card("1"), card("2"), card("3")]), { anomalies: [card("1"), card("3")] });
  assert.deepEqual(gone, [paxKey(card("2"))]);
  assert.deepEqual(next.anomalies.map((a) => a.paxNo), ["1", "2", "3"]);
  assert.deepEqual(next.leaving, [paxKey(card("2"))]);
});

test("a new card comes at the end; nothing leaves when nothing changed", () => {
  const same = mergeQuietly(ready([card("1")]), { anomalies: [card("1")] });
  assert.deepEqual(same.gone, []);
  const added = mergeQuietly(ready([card("1")]), { anomalies: [card("1"), card("9")] });
  assert.deepEqual(added.next.anomalies.map((a) => a.paxNo), ["1", "9"]);
  assert.deepEqual(added.next.leaving, []);
});

test("a card that was leaving and is found again stays; a leaving card is not marked a second time", () => {
  const back = mergeQuietly(ready([card("1")], [paxKey(card("1"))]), { anomalies: [card("1")] });
  assert.deepEqual(back.next.leaving, []);
  const twice = mergeQuietly(ready([card("1")], [paxKey(card("1"))]), { anomalies: [] });
  assert.deepEqual(twice.gone, []);
  assert.deepEqual(twice.next.leaving, [paxKey(card("1"))]);
});

test("the intranet's message is accepted only from the intranet's own address and only with its one word", () => {
  const src = read("components", "pax", "paxLive.ts");
  assert.match(src, /e\.origin === intranetOrigin/);
  assert.match(src, /type === PAX_SAVED_SIGNAL/);
  assert.match(src, /PAX_SAVED_SIGNAL = "dsp-pax-directory-changed"/);
});

test("the sidebar hook reads the message once and asks fresh; the page looks quietly when the tab is looked at again and every half minute", () => {
  assert.match(read("components", "pax", "usePaxPending.ts"), /useIntranetSignal\(origin\)/);
  assert.match(read("components", "pax", "usePaxPending.ts"), /fresh=1/);
  const hook = read("components", "pax", "usePaxCheck.ts");
  assert.match(hook, /visibilitychange/);
  assert.match(hook, /QUIET_EVERY_MS = 30_000/);
  assert.match(hook, /onPaxChanged\(onSignal\)/);
});

test("after the fade the gone cards are removed for good, and the count never includes a card that is going", () => {
  const { next, gone } = mergeQuietly(ready([card("1"), card("2")]), { anomalies: [card("1")] });
  assert.equal(waitingCount(next), 1);
  const after = withoutGone(next, gone) as PaxCheckState;
  assert.equal(after.phase === "ready" && after.anomalies.length, 1);
  assert.equal(after.phase === "ready" && after.leaving.length, 0);
  assert.equal(waitingCount({ phase: "loading" }), 0);
});

test("the page opens from the last answer, which the sidebar fetches ahead when the pointer comes to its item", () => {
  const store = read("components", "pax", "paxCheckStore.ts");
  assert.match(store, /export function warmPaxCheck/);
  assert.match(store, /if \(!inFlight\)/); // two askers share one request
  assert.match(read("components", "pax", "usePaxCheck.ts"), /rememberedPax\(\) \?\? \{ phase: "loading" \}/);
  assert.match(read("lib", "nav-warm.ts"), /"\/pax-check": warmPaxCheck/);
  assert.match(read("components", "AppLayout.tsx"), /\.\.\.navIntent\(item\.href\)/);
});

test("the PAX page is only put together from its pieces; the incident page's dialogs and every link to an incident fetch ahead", () => {
  const page = read("app", "(main)", "pax-check", "page.tsx");
  assert.match(page, /<PaxCheckBody /);
  assert.ok(page.split("\n").length < 60, "the page stays small: its states live in components/pax/PaxCheckBody.tsx");
  assert.match(read("components", "incident", "dialogs", "lazyIncidentDialogs.ts"), /lazyModal<IncidentDialogsProps>/);
  assert.match(read("app", "(main)", "incidents", "[id]", "page.tsx"), /dialogs\/lazyIncidentDialogs/);
  for (const f of [["components", "search", "results", "TableView.tsx"], ["components", "search", "results", "TimelineView.tsx"], ["components", "RecentIncidentsCard.tsx"], ["components", "dashboard", "ReferredToMeCard.tsx"]]) {
    assert.match(read(...f), /incidentIntent\(/, f.join("/"));
  }
  assert.match(read("components", "search", "results", "shared.ts"), /warmIncident\(id\)/);
  assert.match(read("components", "incident", "useIncidentPage.ts"), /incidentUrl\(id\)/);
});

test("warmOnce runs a warm-up once per window of time and per key", async () => {
  const { warmOnce } = await import("./warm-on-intent");
  let n = 0;
  assert.equal(warmOnce("k", 1000, () => n++, 1000), true);
  assert.equal(warmOnce("k", 1000, () => n++, 1500), false);
  assert.equal(warmOnce("k", 1000, () => n++, 2100), true);
  assert.equal(warmOnce("other", 1000, () => n++, 2100), true);
  assert.equal(n, 3);
});
