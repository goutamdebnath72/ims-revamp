import test from "node:test";
import assert from "node:assert/strict";
import { NETWORK_PATH_SVG, NETWORK_LIU_SVG } from "./network-path-diagram";
import { dataFlowLayer, pathLength, roundSeconds, speedOf, tracerSeconds, withDataFlow } from "./network-path-flow";

test("picture 1 carries the moving layer; the other pictures stay still", () => {
  assert.match(NETWORK_PATH_SVG, /<animateMotion/);
  assert.doesNotMatch(NETWORK_LIU_SVG, /<animate/);
  assert.equal(NETWORK_PATH_SVG.split('<g class="nf">').length, 2, "one layer, once");
});

test("the picture stays a picture: no script, no link, nothing that runs", () => {
  assert.doesNotMatch(NETWORK_PATH_SVG, /<script|onload=|onclick=|href=|javascript:/i);
});

test("the layer goes inside the diagram group, before the journey text (the still drawing is kept whole)", () => {
  const still = '<svg><g transform="translate(100,0)">A</g>\n<g transform="translate(0,-212)">B</g></svg>';
  const out = withDataFlow(still);
  assert.ok(out.indexOf('<g class="nf">') < out.indexOf('<g transform="translate(0,-212)">'));
  assert.ok(out.startsWith('<svg><g transform="translate(100,0)">A'));
  assert.throws(() => withDataFlow("<svg></svg>"));
});

test("one way at a time: red packets are seen only in the request turn, green ones only in the answer turn, and the turns do not overlap", () => {
  const layer = dataFlowLayer();
  const way = Math.max(...tracerSeconds().map((t) => t.oneWay));
  const round = roundSeconds();
  assert.ok(round > 2 * way, "the round holds both turns, the server's answer and a rest");
  // every gated packet has an opacity animation that starts at 0
  const red = layer.match(/<circle r="5.6" cy="2.8" fill="#e11d48"[^>]*opacity="0"/g) ?? [];
  const green = layer.match(/<circle r="5.6" cy="-2.8" fill="#059669"[^>]*opacity="0"/g) ?? [];
  assert.ok(red.length > 10 && red.length === green.length, "as many packets each way");
  const request = /values="0;0;1;1;0;0" keyTimes="0;0;/;
  assert.match(layer, request);
  // the first red packet's window starts at 0 and ends where the second turn begins: the answer window starts later than the request window ends
  const keys = [...layer.matchAll(/keyTimes="(0;[\d.]+;[\d.]+;[\d.]+;[\d.]+;1)"/g)].map((m) => m[1].split(";").map(Number));
  const requestKeys = keys[0];
  const answerKeys = keys.find((k) => k[1] > requestKeys[4]);
  assert.ok(answerKeys, "an answer window that starts after the request window has ended");
});

test("every cable's packets move at the speed of its medium: a fibre packet crosses the same length faster than a copper one, and the DSL one crawls", () => {
  assert.ok(speedOf("fibre10") > speedOf("fibre1") && speedOf("fibre1") > speedOf("utp") && speedOf("utp") > speedOf("dsl"));
  assert.ok(speedOf("fibre10") >= speedOf("utp") * 3);
});

test("the three roads leave the PC together; the media converter road is first home, the DSL road last", () => {
  const t = Object.fromEntries(tracerSeconds().map((r) => [r.name, r.oneWay]));
  assert.ok(t.converter < t.desk && t.desk < t.dsl);
});

test("the path reader measures straight lines and curves", () => {
  assert.equal(pathLength("M0,0 H100 V50"), 150);
  assert.ok(pathLength("M0,0 C0,50 100,50 100,0") > 100);
});

test("the layer is hidden under reduce-motion and does not stop a person from selecting nothing else", () => {
  assert.match(dataFlowLayer(), /prefers-reduced-motion: reduce\)\{\.nf\{display:none\}/);
});
