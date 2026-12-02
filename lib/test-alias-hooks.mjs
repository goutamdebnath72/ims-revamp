// lib/test-alias-hooks.mjs
// The resolver behind lib/test-alias.mjs: "@/lib/x" means <project root>/lib/x(.js | .mjs | /index.js), as in the application.
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const base = join(ROOT, specifier.slice(2));
    for (const candidate of [base, `${base}.js`, `${base}.mjs`, join(base, "index.js")]) {
      if (existsSync(candidate) && statSync(candidate).isFile()) return next(pathToFileURL(candidate).href, context);
    }
  }
  return next(specifier, context);
}
