// lib/lockFingerprint.ts
//
// The fingerprint behind the "locked page" tests (lib/login.lock.test.ts; ESS has the same file, src/lib/lockFingerprint.ts, for its own locked pages).
// Exports: fingerprintOf(tsxFiles, cssFiles). It reads every className and every style object of the named page files, and the named stylesheets whole (comments left out), and returns a short SHA-256 of them,
// so that any change of a size, a spacing or a class is noticed, while a changed comment or a reworded text is not.
// Read by: the lock tests only.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/** Gives a 16-character fingerprint of the classes and styles in these files and, whole (comments left out), of these stylesheets. Paths are from the project root. */
export function fingerprintOf(tsxFiles: string[], cssFiles: string[] = []): string {
  const parts: string[] = [];
  for (const f of tsxFiles) {
    const src = readFileSync(f, "utf8");
    for (const m of src.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) parts.push(`${f} class ${(m[1] ?? m[2]).replace(/\s+/g, " ").trim()}`);
    for (const m of src.matchAll(/className=\{cx\(([\s\S]*?)\)\}/g)) parts.push(`${f} cx ${m[1].replace(/\s+/g, " ").trim()}`);
    for (const m of src.matchAll(/style=\{\{[\s\S]*?\}\}/g)) parts.push(`${f} style ${m[0].replace(/\s+/g, " ")}`);
  }
  for (const f of cssFiles) parts.push(`css-file ${f} ${readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim()}`);
  return createHash("sha256").update(parts.join("\n")).digest("hex").slice(0, 16);
}
