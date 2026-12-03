// app/api/dev/console/route.ts
//
// POST /api/dev/console   { entries: [{ t, l, p, m }] }   DEVELOPMENT ONLY (404 in production).
// Writes the browser's console to `.browser-console.log` in IMS's project folder (see lib/devConsoleBridge.ts). It starts afresh at the first write of each dev-server process.
// It holds no personal data of its own and answers 404 in production, so nothing here can be reached on the live host.

import { appendFile, stat, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { cleanEntries, formatEntries, MAX_BODY_CHARS, MAX_FILE_BYTES } from "@/lib/devConsoleBridge";

export const dynamic = "force-dynamic";

const FILE = path.join(process.cwd(), ".browser-console.log");
// On globalThis: a hot reload of this file must not empty the log in the middle of a session.
const g = globalThis as typeof globalThis & { __imsBrowserLogStarted?: boolean };

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return new NextResponse(null, { status: 413 });
    const entries = cleanEntries(JSON.parse(text));
    if (!entries.length) return new NextResponse(null, { status: 204 });
    let fresh = !g.__imsBrowserLogStarted;
    if (!fresh) fresh = await stat(FILE).then((s) => s.size > MAX_FILE_BYTES, () => false);
    g.__imsBrowserLogStarted = true;
    const body = formatEntries(entries);
    if (fresh) await writeFile(FILE, body);
    else await appendFile(FILE, body);
    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 400 });
  }
}
