// Run: node --import ./lib/test-alias.mjs --test lib/network-path-knowledge.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NETWORK_FAR_SVG, NETWORK_FORMS_SVG, NETWORK_LIU_SVG, NETWORK_PATH_SVG, NETWORK_PICTURE_SIZE, NETWORK_PICTURE_SVG, NETWORK_SFP_SVG, NETWORK_USER_SVG } from "./network-path-diagram";
import { isNetworkPart, NETWORK_PATH_POINTS, NETWORK_PICTURES } from "./network-path-knowledge";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the first drawing is a whole SVG with the parts and the corrected words", () => {
  assert.match(NETWORK_PATH_SVG, /^<svg [^>]*viewBox="0 0 2400 1320"/);
  assert.equal(NETWORK_PICTURE_SIZE.width, 2400);
  for (const word of ["CORE SWITCH 1", "AREA SWITCH", "EDGE SWITCH", "PATCH PANEL", "I/O BOX", "DSL MODEM", "Long copper cable", "up to 32 in the biggest area", "AREA SWITCHES (18)", "copper (UTP)", "Short forms:", "A FAR PC ON FIBRE: MEDIA CONVERTERS", "Three ways reach a PC"]) assert.ok(NETWORK_PATH_SVG.includes(word), word);
  assert.ok(!NETWORK_PATH_SVG.includes("copper pair"), "the word pair is gone");
  assert.ok(!NETWORK_PATH_SVG.includes("23 area") && !NETWORK_PATH_SVG.includes("up to 20 or 22"), "the old numbers are gone");
  assert.ok(!NETWORK_PATH_SVG.includes("12, 15, 17"), "the owner's own example numbers are not copied onto the drawing");
  assert.ok(NETWORK_PATH_POINTS.length >= 6);
});

test("only what was seen in the switch room (2026-12-19) is stated as the switch model, port count and plugs; the layers are the ones the C&IT owner confirmed (core and area = Layer 3, edge = Layer 2)", () => {
  const all = NETWORK_PATH_SVG + NETWORK_LIU_SVG + NETWORK_SFP_SVG + NETWORK_USER_SVG + NETWORK_FAR_SVG + NETWORK_FORMS_SVG;
  for (const word of ["FastIron SX 800", "AS-01", "two 24-port SFP modules", "SC sockets", "LC plug", "LIU-CS01e", "LIU-ES0101", "Seen"]) assert.ok(all.includes(word), word);
  // my rule, 2026-12-19: the layers come from the owner (core and area = Layer 3, edge = Layer 2), not from the photos
  assert.ok(NETWORK_PATH_SVG.includes("core and area switches are Layer 3. Edge switches are Layer 2."));
  assert.equal((NETWORK_PATH_SVG.match(/Layer 3/g) ?? []).length >= 4, true);
  assert.ok(!all.includes("48-port switch is likely"), "the guess is replaced by what was seen");
  const core2 = NETWORK_PATH_SVG.indexOf("CORE SWITCH 2");
  assert.ok(core2 > 0 && !NETWORK_PATH_SVG.slice(core2, core2 + 250).includes("FastIron"), "core switch 2 was not seen, so no model is stated for it");
});

test("the other four drawings explain the fibre links from the top down, the LIU, the SFP port, and tell the DSL modem from the media converter, with every short form written in full", () => {
  const all = NETWORK_LIU_SVG + NETWORK_USER_SVG + NETWORK_SFP_SVG + NETWORK_FAR_SVG + NETWORK_FORMS_SVG;
  for (const word of ["LIU = Light Interface Unit", "SFP = Small Form-factor Pluggable", "Optical Fibre Cable", "Unshielded Twisted Pair", "Digital Subscriber Line", "Registered Jack 45", "Closed-Circuit Television", "CORE SWITCH", "AREA SWITCH", "EDGE SWITCH", "DSL MODEM", "MEDIA CONVERTER", "SLOW", "FAST", "how to tell them apart", "Server Farm to Core", "Core to Core", "Core to Area", "Area to Edge", "PATCH PANEL", "I/O BOX", "Multimode fibre", "Single-mode fibre", "RJ-11 port", "EMERGENCY ONLY", "18 area switches", "punched down inside", "no plug on this cable", "Is an SFP port only in edge switches?", "one module = one fibre pair = one link", "Short forms in full"]) assert.ok(all.includes(word), word);
  assert.ok(!/claude|anthropic/i.test(NETWORK_PATH_SVG + all));
  assert.equal(NETWORK_PICTURES.length, 6);
  assert.deepEqual(NETWORK_PICTURES.map((x) => x.part), ["path", "liu", "user", "far", "sfp", "forms"]);
  assert.ok(NETWORK_LIU_SVG.indexOf("Server Farm to Core") < NETWORK_LIU_SVG.indexOf("Core to Core") && NETWORK_LIU_SVG.indexOf("Core to Core") < NETWORK_LIU_SVG.indexOf("Core to Area") && NETWORK_LIU_SVG.indexOf("Core to Area") < NETWORK_LIU_SVG.indexOf("Area to Edge"), "top down");
  assert.ok(isNetworkPart("liu") && isNetworkPart("sfp") && isNetworkPart("far") && isNetworkPart("user") && isNetworkPart("forms") && isNetworkPart("path") && !isNetworkPart("fibre") && !isNetworkPart("x"));
});

test("all six drawings have the same wide shape and the text of the five new ones is big (my eyes need it)", () => {
  assert.equal(NETWORK_PICTURE_SIZE.height, 1320);
  for (const [part, svg] of Object.entries(NETWORK_PICTURE_SVG)) {
    assert.match(svg, /^<svg [^>]*viewBox="0 0 2400 1320"/, part);
    assert.match(svg, /width="2400" height="1320"/, part);
  }
  for (const svg of [NETWORK_LIU_SVG, NETWORK_USER_SVG, NETWORK_SFP_SVG, NETWORK_FAR_SVG, NETWORK_FORMS_SVG]) {
    const sizes = [...svg.matchAll(/font-size="(\d+)"/g)].map((m) => Number(m[1]));
    assert.ok(sizes.length > 20);
    assert.ok(Math.min(...sizes) >= 22, `smallest text is ${Math.min(...sizes)}`);
  }
});

test("the drawing goes only to an admin or sup-admin, and only an admin sees the button", () => {
  const route = read("../app/api/knowledge/network-path/route.ts");
  assert.match(route, /role !== USER_ROLES\.ADMIN && role !== USER_ROLES\.SYS_ADMIN\) return new NextResponse\("Not found", \{ status: 404 \}\)/);
  assert.match(route, /image\/svg\+xml/);
  assert.match(route, /part !== null && !isNetworkPart\(part\)\) return new NextResponse\("Not found"/);
  assert.ok(!/[0-9]px\b/.test(read("../components/raise/connectivity/NetworkPathKnowledge.tsx")), "rem only");
  assert.match(read("../components/raise/connectivity/NetworkTroubleshooter.tsx"), /\{isAdmin && <NetworkPathKnowledge \/>\}/);
  const screen = read("../components/raise/connectivity/NetworkPathKnowledge.tsx");
  assert.match(screen, /usePictureSeries\(NETWORK_PICTURES\)/);
  assert.match(screen, /series=\{series\.modalSeries\}/);
  assert.match(screen, /onClick=\{\(\) => series\.openAt\(i\)\}/);
});

test("the pictures cannot be saved, opened on their own, kept, or captured (my rule, 2026-12-19)", () => {
  const route = read("../app/api/knowledge/network-path/route.ts");
  assert.match(route, /pictureRouteAllowed\(request\.headers\)\) return refusePicture\(\)/);
  assert.match(route, /"Cache-Control": "private, no-store"/);
  const screen = read("../components/raise/connectivity/NetworkPathKnowledge.tsx");
  assert.match(screen, /useCaptureShield\(open\)/);
  assert.match(screen, /CAPTURE_NOTICE/);
  // the enlarged view is the shared PictureModal, which carries the shield itself (checked in dsp-shared/src/pictureSeries.selftest.tsx)
});
