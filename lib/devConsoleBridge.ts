// lib/devConsoleBridge.ts
//
// THE BROWSER'S CONSOLE, IN A FILE (IMS). While IMS runs in DEVELOPMENT, everything the page writes to the browser's console (log, info, warn, error, debug), every uncaught error, every unhandled promise rejection and every picture
// or script that fails to load is sent to the server, which appends it to `.browser-console.log` in IMS's project folder, so my AI helper can read the browser's side the same way as the terminal's (the intranet and ESS do the same).
// Nothing of this exists in production: the layout does not add the script, and the route answers 404.
// Exports: CONSOLE_BRIDGE_URL, CONSOLE_BRIDGE_SCRIPT (goes into <head>), cleanEntries, formatEntries and the size limits. Read by app/layout.tsx and app/api/dev/console/route.ts.
// Ported from the ESS copy (src/lib/dev/consoleBridge.ts); only the names changed and Date replaces Luxon (IMS does not have Luxon).

export type ConsoleLevel = "log" | "info" | "warn" | "error" | "debug";

export interface ConsoleBridgeEntry {
  t: number;
  l: ConsoleLevel;
  p: string;
  m: string;
}

export const CONSOLE_BRIDGE_URL = "/api/dev/console";

export const CONSOLE_BRIDGE_SCRIPT = `(function(){
  if (window.__imsConsoleBridge) return; window.__imsConsoleBridge = true;
  var URL_ = ${JSON.stringify(CONSOLE_BRIDGE_URL)}, MAX_MSG = 4000, BATCH_CHARS = 30000;
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  var queue = [], timer = null;
  function one(v, depth) {
    try {
      if (typeof v === "string") return v;
      if (v === undefined) return "undefined";
      if (typeof v === "function") return "[Function " + (v.name || "anonymous") + "]";
      if (v instanceof Error) return v.stack || (v.name + ": " + v.message);
      if (v && typeof v === "object" && typeof v.nodeType === "number" && v.nodeName) return "[" + v.nodeName + (v.id ? "#" + v.id : "") + "]";
      if (v && typeof v === "object") {
        var seen = [];
        return JSON.stringify(v, function (k, x) {
          if (typeof x === "function") return "[Function]";
          if (x instanceof Error) return x.stack || x.message;
          if (x && typeof x === "object") { if (seen.indexOf(x) >= 0) return "[Circular]"; seen.push(x); }
          return x;
        });
      }
      return String(v);
    } catch (e) { try { return String(v); } catch (e2) { return "[unprintable]"; } }
  }
  function format(args) {
    var a = Array.prototype.slice.call(args), out = "", i = 1;
    if (typeof a[0] === "string" && /%[sdifoOjc]/.test(a[0])) {
      out = a[0].replace(/%([sdifoOjc%])/g, function (m, c) {
        if (c === "%") return "%";
        if (i >= a.length) return m;
        var x = a[i++];
        if (c === "c") return "";
        if (c === "d" || c === "i") return String(parseInt(x, 10));
        if (c === "f") return String(parseFloat(x));
        return one(x);
      });
    } else { out = a.length ? one(a[0]) : ""; }
    for (; i < a.length; i++) out += " " + one(a[i]);
    return out;
  }
  function flush() {
    timer = null;
    if (!queue.length || !nativeFetch) { queue = []; return; }
    var batch = [], size = 0;
    while (queue.length && size < BATCH_CHARS) { var e = queue.shift(); size += e.m.length + 60; batch.push(e); }
    try { nativeFetch(URL_, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries: batch }), keepalive: true }).catch(function () {}); } catch (e2) {}
    if (queue.length) timer = setTimeout(flush, 50);
  }
  function push(level, message) {
    try {
      if (/^\\[(Fast Refresh|HMR)\\]/.test(message)) return; // the framework's own reload chatter: nothing to diagnose, and it buries the rest
      if (queue.length > 500) queue.shift();
      queue.push({ t: Date.now(), l: level, p: location.pathname, m: String(message).slice(0, MAX_MSG) });
      if (!timer) timer = setTimeout(flush, 300);
    } catch (e) {}
  }
  ["log", "info", "warn", "error", "debug"].forEach(function (level) {
    var native = console[level];
    console[level] = function () { push(level, format(arguments)); return native.apply(console, arguments); };
  });
  window.addEventListener("error", function (ev) {
    var t = ev && ev.target;
    if (t && t !== window && t.nodeName) { push("error", "Failed to load <" + String(t.nodeName).toLowerCase() + "> " + (t.src || t.href || "")); return; }
    push("error", "Uncaught " + ((ev.error && (ev.error.stack || ev.error.message)) || ev.message) + (ev.filename ? " (" + ev.filename + ":" + ev.lineno + ")" : ""));
  }, true);
  window.addEventListener("unhandledrejection", function (ev) { push("error", "Unhandled promise rejection: " + one(ev.reason)); });
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var reqUrl = typeof input === "string" ? input : ((input && (input.url || input.href)) || String(input || ""));
      var isSelf = reqUrl === URL_ || reqUrl.indexOf(URL_ + "?") === 0 || reqUrl.endsWith(URL_);
      var method = (init && init.method) || (input && typeof input === "object" && input.method) || "GET";
      return nativeFetch(input, init).then(function (res) {
        if (!isSelf && res && !res.ok) {
          push(res.status >= 500 ? "error" : "warn", "fetch " + res.status + " " + String(method).toUpperCase() + " " + reqUrl);
        }
        return res;
      }, function (err) {
        if (!isSelf) {
          push("error", "fetch failed " + String(method).toUpperCase() + " " + reqUrl + ": " + one(err));
        }
        throw err;
      });
    };
  }
  window.addEventListener("pagehide", function () { if (timer) clearTimeout(timer); flush(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { if (timer) clearTimeout(timer); flush(); } });
})();`;

const LEVELS = new Set<ConsoleLevel>(["log", "info", "warn", "error", "debug"]);
export const MAX_ENTRIES_PER_REQUEST = 200;
export const MAX_MESSAGE_CHARS = 4000;
export const MAX_BODY_CHARS = 250000;
/** The file is started afresh when it grows past this (about 5 MB). */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** The entries of a request body, checked and cut to size; anything that is not an entry is dropped. */
export function cleanEntries(body: unknown): ConsoleBridgeEntry[] {
  const raw = body && typeof body === "object" ? (body as { entries?: unknown }).entries : null;
  if (!Array.isArray(raw)) return [];
  const out: ConsoleBridgeEntry[] = [];
  for (const e of raw.slice(0, MAX_ENTRIES_PER_REQUEST)) {
    if (!e || typeof e !== "object") continue;
    const { t, l, p, m } = e as Record<string, unknown>;
    if (typeof m !== "string" || typeof l !== "string" || !LEVELS.has(l as ConsoleLevel)) continue;
    out.push({
      t: typeof t === "number" && Number.isFinite(t) ? t : Date.now(),
      l: l as ConsoleLevel,
      p: typeof p === "string" ? p.slice(0, 200) : "",
      m: m.slice(0, MAX_MESSAGE_CHARS),
    });
  }
  return out;
}

/** One line per entry: the time, the level, the page, then the message; a message of several lines keeps its lines, indented. */
export function formatEntries(entries: ConsoleBridgeEntry[]): string {
  return (
    entries
      .map((e) => {
        const lines = e.m.split("\n");
        return `${new Date(e.t).toISOString()} [${e.l}] ${e.p || "/"}  ${lines[0]}${lines.length > 1 ? "\n" + lines.slice(1).map((x) => "    " + x).join("\n") : ""}`;
      })
      .join("\n") + (entries.length ? "\n" : "")
  );
}
