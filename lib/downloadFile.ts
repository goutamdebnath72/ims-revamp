// lib/downloadFile.ts
//
// Finds a file in public/downloads by the START of its file name and sends it (so "SAPLIFELINE" matches SAPLIFELINE.exe or SAPLIFELINE_v2.zip and the version can change without a code change).
// One helper for every "press the button to download" in the raise page (the SAPLIFELINE patch, Google Chrome); each route is a few lines: app/api/downloads/<name>/route.ts.
// The helper does NOT check who is asking: every route that calls it must itself check the session first (lib/api-guard.test.mjs fails otherwise).
// If the file has not been placed yet it answers 404 with a plain sentence the button shows to the person.
// NOTE: public/ is also served as-is by Next, so anyone who knows the exact file address can fetch it without signing in; fine for Google's public installer, to be revisited for anything private.

import { NextResponse } from "next/server";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const DOWNLOADS_DIR = join(process.cwd(), "public", "downloads");

export async function serveDownloadByPrefix(prefix: string, notYetMessage: string): Promise<NextResponse> {
  try {
    const files = await readdir(DOWNLOADS_DIR);
    const match = files.find((name) => name.toLowerCase().startsWith(prefix.toLowerCase()));
    if (!match) return NextResponse.json({ error: notYetMessage }, { status: 404 });

    const buffer = await readFile(join(DOWNLOADS_DIR, match));
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${match}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: notYetMessage }, { status: 404 });
  }
}
