// A guide window is downloaded only when first opened (components/raise/guide/lazyGuides.ts, my rule 2026-12-21: the Raise page code was heavy). This reads the screen files and fails when a check imports a guide window's own file again
// (which would put its code back into the check's download), or when the Raise page's first download imports a check or a guide directly instead of through lazyChecks.ts / lazyGuides.ts.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), "components");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

const GUIDE_FILES = /from "(?:@\/components\/raise\/(?:guide|connectivity|biometric|sapgui)\/|\.\/)(WindowsProxyGuideModal|LanLightsKnowledgeModal|OtpSpamGuideModal|ChromeHistoryGuideModal|ChromeUninstallGuideModal|SapFolderGuideModal|AppInstalledGuideModal|SapLogonCheckGuideModal|SapLogonSettingsGuideModal|SapProgramsGuideModal|GuidePdfModal)"/;

test("no screen imports a guide window's own file (they come from lazyGuides)", () => {
  const files = tsxFiles(join(ROOT, "raise")).filter((f) => !f.endsWith("lazyGuides.ts"));
  const bad = files.filter((f) => {
    const src = readFileSync(f, "utf8");
    // a type-only import costs nothing; a guide window importing a sibling guide window (a window built from another) is allowed inside the guide folder
    const lines = src.split("\n").filter((l) => GUIDE_FILES.test(l) && !/^import type /.test(l));
    return lines.length > 0 && !f.includes(`${join("raise", "guide")}`);
  });
  assert.deepEqual(bad, [], "import the window from @/components/raise/guide/lazyGuides");
});

test("the Raise form takes its checks only from lazyChecks", () => {
  const src = readFileSync(join(ROOT, "raise", "RaiseIncidentForm.tsx"), "utf8");
  assert.doesNotMatch(src, /from "@\/components\/raise\/(connectivity\/NetworkTroubleshooter|biometric\/BiometricTroubleshooter|cctv\/CctvTroubleshooter|need\/NeedCheck|sapgui\/SapGuiInstallTroubleshooter)"/);
});
