// Sign-in page speed (my rule, 2026-12-23): the page carries only what it draws, the card waits for the ANSWER of the saved-session check and not for the clean-up behind it, and the alert sound is fetched only for people who can hear it.
// These tests read the files, because the speed itself can only be felt in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const root = process.cwd();
const read = (...p: string[]) => readFileSync(join(root, ...p), "utf8");

/** Every first-party file reachable by static imports (not `import()`), starting from the given files. */
function reach(starts: string[]): Set<string> {
  const seen = new Set<string>();
  const stack = starts.map((s) => join(root, s));
  while (stack.length) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gms)) {
      const spec = m[1] ?? m[2];
      if (!spec || !(spec.startsWith("@/") || spec.startsWith("."))) continue;
      const base = spec.startsWith("@/") ? join(root, spec.slice(2)) : normalize(join(dirname(file), spec));
      const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")].find((c) => existsSync(c) && /\.(ts|tsx)$/.test(c));
      if (hit) stack.push(hit);
    }
  }
  return seen;
}

test("the sign-in page does not carry the pickers, popovers, tabs, grammar checker or the raise page's checks", () => {
  const files = [...reach(["app/layout.tsx", "app/login/layout.tsx", "app/login/page.tsx"])].map((f) => f.slice(root.length + 1));
  const forbidden = ["components/ui/index.ts", "components/ui/Select.tsx", "components/ui/DatePicker.tsx", "components/ui/DateRangePicker.tsx", "components/ui/Popover.tsx", "components/ui/Tabs.tsx", "components/ui/Tooltip.tsx", "components/ui/Textarea.tsx", "components/raise/lazyChecks.ts"];
  for (const f of forbidden) assert.equal(files.includes(f), false, `${f} is pulled into the sign-in page again; import the one file you need, not the barrel`);
});

test("the sign-in page is only drawing: its behaviour lives in components/login", () => {
  const page = read("app", "login", "page.tsx");
  assert.match(page, /useLogin\(\)/);
  assert.doesNotMatch(page, /useState|useEffect|signInWithCredentials|verifyTabSession/);
  assert.match(read("components", "login", "useLogin.ts"), /useLoginEntry\(signIn\.busy, clearing\)/);
});

test("the card opens the moment the saved-session check says no; the sign-out runs behind it and the click waits for it", () => {
  const entry = read("components", "login", "useLoginEntry.ts");
  assert.ok(entry.indexOf("setOpen(true);\n      clearing.current = signOut(") > 0, "the card must open before the sign-out starts");
  assert.match(entry, /if \(status !== "authenticated" \|\| busy \|\| checked\.current\) return;/); // once per page load
  assert.match(read("components", "login", "useSignIn.ts"), /await clearing\.current;/);
});

test("the raise page's remembered check is fetched on demand, only for a visitor who has a saved session", () => {
  assert.match(read("components", "login", "useLoginEntry.ts"), /import\("@\/components\/raise\/lazyChecks"\)/);
});

test("the alert sound is downloaded only for the roles that listen", () => {
  assert.match(read("hooks", "useSound.ts"), /if \(!enabled\) return;/);
  assert.match(read("components", "NewIncidentAlert.tsx"), /useSound\("\/notification\.mp3", \{\s*enabled: listens,/);
});

test("the sign-in page's two pop-ups are a separate download, fetched when idle or at the first click", () => {
  assert.doesNotMatch(read("components", "LoginInfoPanel.tsx"), /dsp-shared\/Dialog/);
  assert.match(read("components", "login", "lazyLoginInfoDialog.ts"), /lazyModal<LoginInfoDialogProps>\(\(\) => import\("\.\/LoginInfoDialog"\)/);
});
