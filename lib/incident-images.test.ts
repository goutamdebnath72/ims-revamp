// lib/incident-images.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/incident-images.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { cleanFileName, fitWithin, jpegInfo, MAX_IMAGE_BYTES, MAX_IMAGES, sizeText, uploadProblem, UPLOAD_WINDOW_MINUTES } from "./incident-images";
import { canAddImages, canViewImages } from "./incident-access";

/** A minimal JPEG: start marker, one start-of-frame segment holding the size, padding, end marker. */
function jpeg(width: number, height: number, length = 300): Uint8Array {
  const b = new Uint8Array(length);
  b.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255]);
  b.set([0xff, 0xd9], length - 2);
  return b;
}

test("a JPEG is recognised by its first bytes and its size is read", () => {
  assert.deepEqual(jpegInfo(jpeg(1600, 900)), { width: 1600, height: 900 });
});

test("anything that is not a JPEG, or is too small or too large, is refused whatever it is called", () => {
  const png = new Uint8Array(300);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(jpegInfo(png), null);
  assert.equal(jpegInfo(new TextEncoder().encode("<svg onload=alert(1)></svg>".padEnd(300, " "))), null);
  assert.equal(jpegInfo(jpeg(10, 10, 50)), null);
  assert.equal(jpegInfo(jpeg(10, 10, MAX_IMAGE_BYTES + 1)), null);
  assert.equal(jpegInfo(jpeg(10, 10, MAX_IMAGE_BYTES))?.width, 10);
  assert.equal(jpegInfo(jpeg(0, 0)), null);
});

test("shrinking keeps the shape and never enlarges", () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(0, 5), { width: 0, height: 0 });
});

test("the kept name has no folders, no control characters, a sane length and is never empty", () => {
  assert.equal(cleanFileName("..\\..\\evil/shot%201.jpg"), "shot 1.jpg");
  assert.equal(cleanFileName("a\u0000b\u001f.jpg"), "ab.jpg");
  assert.equal(cleanFileName(""), "picture.jpg");
  assert.equal(cleanFileName(null), "picture.jpg");
  assert.equal(cleanFileName("x".repeat(300)).length, 100);
  assert.equal(cleanFileName("%E0%A4%A"), "%E0%A4%A"); // a bad escape is kept as it came
});

test("a picture is added only by the person who raised it, soon after, and below the limit", () => {
  const ok = { raisedIt: true, kept: 0, ageMs: 1000 };
  assert.equal(uploadProblem(ok), "");
  assert.notEqual(uploadProblem({ ...ok, raisedIt: false }), "");
  assert.notEqual(uploadProblem({ ...ok, kept: MAX_IMAGES }), "");
  assert.equal(uploadProblem({ ...ok, kept: MAX_IMAGES - 1 }), "");
  assert.notEqual(uploadProblem({ ...ok, ageMs: (UPLOAD_WINDOW_MINUTES + 1) * 60_000 }), "");
});

test("sizes are written for people", () => {
  assert.equal(sizeText(340_000), "340 KB");
  assert.equal(sizeText(1_250_000), "1.3 MB");
});

const incident = { id: "i1", status: "New", requestor: { ticketNo: "111" }, incidentType: { name: "NETWORK" } };
const person = (ticketNo: string, role: string) => ({ ticketNo, role }) as never;

test("who sees the pictures: the administrator, the super administrator and the person the incident concerns; nobody else", () => {
  assert.equal(canViewImages(person("999", "admin"), incident).ok, true);
  assert.equal(canViewImages(person("999", "sys_admin"), incident).ok, true);
  assert.equal(canViewImages(person("111", "standard"), incident).ok, true);
  const other = canViewImages(person("222", "standard"), incident);
  assert.equal(other.ok, false);
  assert.equal(canViewImages(person("999", "telecom_user"), { ...incident, assignedTeam: "Telecom", status: "Pending Telecom Action" }).ok, false);
  assert.equal(canViewImages(null, incident).ok, false);
});

test("who adds a picture: only the person who raised the incident, an administrator included only for his own", () => {
  assert.equal(canAddImages(person("111", "standard"), incident).ok, true);
  assert.equal(canAddImages(person("999", "admin"), incident).ok, false);
  assert.equal(canAddImages(person("222", "standard"), incident).ok, false);
});
