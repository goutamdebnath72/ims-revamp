// lib/remark-review.ts: reading the model's answer, and the rule that it is only a second opinion.
import test from "node:test";
import assert from "node:assert/strict";
import { parseVerdict, remarkProblem, reviewRemark, userPrompt, verdictMessage } from "./remark-review";

test("the model's answer is read as JSON, even with words around it; anything else is unusable", () => {
  assert.deepEqual(parseVerdict('{"clear": false, "reason": "No faulty part named", "hint": "Say which cable"}'), { clear: false, reason: "No faulty part named", hint: "Say which cable" });
  assert.equal(parseVerdict('Sure! {"clear": true, "reason": "", "hint": ""} done')?.clear, true);
  for (const bad of ["", "clear", '{"clear": "yes"}', "{not json}", null, undefined]) assert.equal(parseVerdict(bad as never), null, String(bad));
});

test("the message shows the reason and the hint", () => {
  assert.equal(verdictMessage({ clear: false, reason: "Too general.", hint: "Name the cable." }), "Too general. Name the cable.");
  assert.match(verdictMessage({ clear: false, reason: "", hint: "" }), /too vague/);
});

test("only the remark, its kind and the incident type go to the model; the remark is marked as data", () => {
  const p = userPrompt("solution", "Replaced the cable", "NETWORK");
  assert.match(p, /<remark>\nReplaced the cable\n<\/remark>/);
  assert.match(p, /Incident type: NETWORK/);
});

test("without a key the review is off: nothing is asked and nothing is refused", async () => {
  const saved = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal(await reviewRemark({ kind: "cause", text: "network issue" }), null);
  assert.equal(await remarkProblem([{ kind: "cause", text: "network issue" }]), null);
  if (saved !== undefined) process.env.ANTHROPIC_API_KEY = saved;
});

test("a vague verdict from the model refuses the remark; a clear one or an outage lets it pass", async () => {
  const realFetch = globalThis.fetch;
  process.env.ANTHROPIC_API_KEY = "test-key";
  const answer = (text: string) => (async () => new Response(JSON.stringify({ content: [{ type: "text", text }] }), { status: 200 })) as typeof fetch;
  try {
    globalThis.fetch = answer('{"clear": false, "reason": "No faulty part named.", "hint": "Say which cable."}');
    assert.match((await remarkProblem([{ kind: "cause", text: "cable problem seen today" }], "NETWORK")) ?? "", /not clear enough: No faulty part named\. Say which cable\./);
    globalThis.fetch = answer('{"clear": true, "reason": "", "hint": ""}');
    assert.equal(await remarkProblem([{ kind: "cause", text: "UTP cord between I/O box and switch was cut" }], "NETWORK"), null);
    globalThis.fetch = (async () => { throw new Error("offline"); }) as typeof fetch;
    assert.equal(await remarkProblem([{ kind: "solution", text: "an outage must not block anybody here" }], "NETWORK"), null);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.ANTHROPIC_API_KEY;
  }
});
