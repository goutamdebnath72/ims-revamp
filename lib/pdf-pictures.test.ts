// lib/pdf-pictures.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/pdf-pictures.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findPictureRects, type PdfOps } from "./pdf-pictures";

const OPS: PdfOps = { save: 1, restore: 2, transform: 3, paintImageXObject: 4, paintFormXObjectBegin: 5, paintFormXObjectEnd: 6 };

test("a picture is found where the steps put it, from the top of the page", () => {
  // save, move and scale the unit square to 200 x 100 points at (50, 600) from the bottom of an 842-point page, paint a 400 x 200 pixel image, restore
  const r = findPictureRects([1, 3, 4, 2], [null, [200, 0, 0, 100, 50, 600], ["img", 400, 200], null], OPS, 842);
  assert.deepEqual(r, [{ x: 50, y: 842 - 700, w: 200, h: 100, px: 400, py: 200 }]);
});

test("shadows, badges and icons (300 dpi) and tiny images are not pictures", () => {
  const shadow = findPictureRects([3, 4], [[300, 0, 0, 200, 10, 10], ["s", 1250, 833]], OPS, 842); // 4.1667 pixels per point
  assert.deepEqual(shadow, []);
  const icon = findPictureRects([3, 4], [[30, 0, 0, 30, 10, 10], ["i", 40, 40]], OPS, 842);
  assert.deepEqual(icon, []);
});

test("a restore puts the position back, and a form moves the pictures inside it", () => {
  const r = findPictureRects([1, 3, 2, 3, 4], [null, [10, 0, 0, 10, 0, 0], null, [200, 0, 0, 100, 5, 5], ["a", 300, 150]], OPS, 100);
  assert.equal(r.length, 1);
  assert.equal(r[0].w, 200);
  const inForm = findPictureRects([5, 3, 4, 6], [[[2, 0, 0, 2, 0, 0], null], [100, 0, 0, 50, 0, 0], ["a", 150, 75], null], OPS, 842);
  assert.equal(inForm[0].w, 200);
});

test("the three real guides: every page's pictures are found, and none is a shadow or a whole page", async () => {
  const pdfjs = await import("../node_modules/pdfjs-dist/legacy/build/pdf.mjs");
  const ops = pdfjs.OPS as unknown as PdfOps;
  // the pictures the guide itself lists (guides.mjs): steps with img, items and helper steps with imgs
  const { GUIDES } = (await import("../scripts/sap-gui-guides/guides.mjs")) as { GUIDES: { version: string; uninstall?: any[]; install: any[]; settings?: any[]; before: { items: any[] }; helpers: { steps: any[] } }[] };
  const listed = (v: string) => {
    const g = GUIDES.find((x) => x.version === v)!;
    let n = 0;
    for (const list of [g.uninstall, g.install, g.settings, g.before.items, g.helpers.steps]) for (const st of list ?? []) n += (st.img ? 1 : 0) + (st.imgs?.length ?? 0);
    return n;
  };
  for (const v of ["730", "750", "770"] as const) {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(new URL(`../assets/sap-gui-guides/sap-gui-${v}-installation-guide.pdf`, import.meta.url))), verbosity: 0 }).promise;
    let total = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const { width, height } = page.getViewport({ scale: 1 });
      const list = await page.getOperatorList();
      for (const r of findPictureRects(list.fnArray, list.argsArray, ops, height)) {
        total++;
        assert.ok(r.x >= -1 && r.y >= -1 && r.x + r.w <= width + 1 && r.y + r.h <= height + 1, `${v} page ${p}: the picture lies on the page`);
        assert.ok(r.w * r.h < width * height * 0.6, `${v} page ${p}: not a whole-page image`);
      }
    }
    assert.equal(total, listed(v), `${v}: every picture the guide lists is found, and nothing else`);
  }
});
