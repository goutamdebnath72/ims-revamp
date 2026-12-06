// lib/downloadFile.ts
//
// Finds a file in downloads/ (the folder at the top of the project, see downloads/README.md) by the START of its file name and sends it (so "SAPLIFELINE" matches SAPLIFELINE.exe or SAPLIFELINE_v2.zip and the version can change without a code change).
// One helper for every "press the button to download" in the raise page (the SAPLIFELINE patch, Google Chrome); each route is a few lines: app/api/downloads/<name>/route.ts.
// The helper does NOT check who is asking: every route that calls it must itself check the session first (lib/api-guard.test.mjs fails otherwise).
// If the file has not been placed yet it answers 404 with a plain sentence the button shows to the person.
// The folder is NOT public/ (Next serves everything in public/ to anybody who knows the address, with no sign-in) and not in Git (a public repository): the route is the only way to the file, and it checks the session.
// The file is streamed, not read into memory: the Chrome installers are about 85 MB each.

import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

const DOWNLOADS_DIR = join(process.cwd(), "downloads");

export async function serveDownloadByPrefix(prefix: string, notYetMessage: string): Promise<NextResponse> {
  try {
    const files = await readdir(DOWNLOADS_DIR);
    const match = files.find((name) => name.toLowerCase().startsWith(prefix.toLowerCase()));
    if (!match) return NextResponse.json({ error: notYetMessage }, { status: 404 });

    const path = join(DOWNLOADS_DIR, match);
    const { size, isFile } = await stat(path).then((s) => ({ size: s.size, isFile: s.isFile() }));
    if (!isFile) return NextResponse.json({ error: notYetMessage }, { status: 404 });
    return new NextResponse(Readable.toWeb(createReadStream(path)) as ReadableStream, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(size),
        "Content-Disposition": `attachment; filename="${match}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: notYetMessage }, { status: 404 });
  }
}
