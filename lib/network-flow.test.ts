import test from "node:test";
import assert from "node:assert/strict";
import { MEDIA, MEDIUM_ORDER, timesSlower } from "./network-flow";

test("the faster the medium, the less time a packet takes on the screen (and the closer the packets are packed)", () => {
  const byDescendingSpeed = MEDIUM_ORDER.map((id) => MEDIA[id]).sort((a, b) => b.mbit - a.mbit);
  for (let i = 1; i < byDescendingSpeed.length; i++) {
    assert.ok(byDescendingSpeed[i].seconds >= byDescendingSpeed[i - 1].seconds, `${byDescendingSpeed[i].id} must not be faster than ${byDescendingSpeed[i - 1].id}`);
    assert.ok(byDescendingSpeed[i].gap >= byDescendingSpeed[i - 1].gap);
  }
  assert.ok(MEDIA.fibre10.seconds < MEDIA.utp.seconds && MEDIA.utp.seconds < MEDIA.dsl.seconds, "switch links > UTP > DSL modem (my request)");
  assert.ok(MEDIA.dsl.seconds >= MEDIA.utp.seconds * 2, "the DSL modem must LOOK slow, not a little slower");
});

test("words for the numbers", () => {
  assert.equal(timesSlower("dsl", "fibre10"), 2500);
});

test("a cable colour is the colour of picture 1: orange is fibre", () => {
  assert.equal(MEDIA.fibre10.colour, MEDIA.fibre1.colour);
  assert.equal(MEDIA.converter.colour, MEDIA.fibre10.colour);
  assert.notEqual(MEDIA.utp.colour, MEDIA.fibre10.colour);
});
