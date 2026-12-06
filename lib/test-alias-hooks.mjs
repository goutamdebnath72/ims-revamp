// lib/test-alias-hooks.mjs
// The resolver behind lib/test-alias.mjs (resolve and load hooks): resolves "@/..." and extensionless relative imports across .ts, .mts, .js, .mjs, and "next/server" (so Node 22 native TypeScript tests work cleanly without a separate bundler).
import { fileURLToPath, pathToFileURL } from "node:url";
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve as pathResolve } from "node:path";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const EXTS = ["", ".ts", ".mts", ".js", ".mjs"];

function resolveCandidate(base) {
  for (const ext of EXTS) {
    const candidate = `${base}${ext}`;
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  for (const idx of ["index.ts", "index.js", "index.mjs"]) {
    const candidate = join(base, idx);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const hit = resolveCandidate(join(ROOT, specifier.slice(2)));
    if (hit) return next(hit, context);
  } else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const parentDir = dirname(fileURLToPath(context.parentURL));
    const hit = resolveCandidate(pathResolve(parentDir, specifier));
    if (hit) return next(hit, context);
  }
  // Next's own subpath has no file extension; Node's ESM resolver needs one (the proxy test imports next/server).
  if (specifier === "next/server") return next("next/server.js", context);
  return next(specifier, context);
}

// Node refuses to strip types from files under node_modules, but dsp-shared is shipped as TypeScript source (the app's own build compiles it). For the tests only, its .ts files are stripped here, so the real shared rules can be imported.
export async function load(url, context, next) {
  if (url.startsWith("file:") && url.endsWith(".ts") && url.includes("/node_modules/dsp-shared/")) {
    const { readFile } = await import("node:fs/promises");
    const { stripTypeScriptTypes } = await import("node:module");
    const source = stripTypeScriptTypes(await readFile(fileURLToPath(url), "utf8"), { mode: "strip" });
    return { format: "module", source, shortCircuit: true };
  }
  return next(url, context);
}
