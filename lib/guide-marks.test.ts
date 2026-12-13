// lib/guide-marks.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/guide-marks.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { guideMarks, guidePicture } from "./guide-marks";
import { SAP_SECURITY_SETTINGS_PICTURES } from "./sap-gui";
import data from "./guide-marks.json" with { type: "json" };

const PICTURES = data.pictures as Record<string, { w: number; h: number; marks: { x: number; y: number; w: number; h: number }[] }>;

test("every mark of the SAP GUI pictures is a real rectangle that lies inside its picture", () => {
  for (const [key, p] of Object.entries(PICTURES)) {
    for (const [i, m] of p.marks.entries()) {
      assert.ok(m.w > 0 && m.h > 0, `${key} #${i} has a size`);
      assert.ok(m.x >= 0 && m.y >= 0 && m.x + m.w <= p.w && m.y + m.h <= p.h, `${key} #${i} lies inside the picture (${p.w}x${p.h})`);
    }
  }
});

test("every picture of the marks file has its image file", () => {
  for (const key of Object.keys(PICTURES)) assert.ok(existsSync(new URL(`../scripts/sap-gui-guides/images/${key}.jpg`, import.meta.url)), `${key}.jpg exists`);
});

test("the pop-ups read the same marks as the PDFs", () => {
  assert.deepEqual(guideMarks("own-sap-folder"), PICTURES["own-sap-folder"].marks);
  assert.equal(guideMarks("own-prereq-730", [1]).length, 1);
  assert.equal(guidePicture("own-prereq-730").w, 763);
  assert.throws(() => guidePicture("nope"), /No marks/);
});

test("the pictures the pop-ups show (public/images/sap-gui-guide) are the very files the PDFs use", () => {
  for (const key of [...Object.keys(PICTURES).filter((k) => k.startsWith("own-")), ...Object.values(SAP_SECURITY_SETTINGS_PICTURES).flat()]) {
    const pdf = readFileSync(new URL(`../scripts/sap-gui-guides/images/${key}.jpg`, import.meta.url));
    const popup = readFileSync(new URL(`../public/images/sap-gui-guide/${key}.jpg`, import.meta.url));
    assert.ok(pdf.equals(popup), `${key}.jpg is the same in the PDF folder and in public/`);
  }
});
