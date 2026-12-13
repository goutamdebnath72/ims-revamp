// lib/downloadFile.ts
//
// Finds a file by the START of its file name and sends it (so "SAPLIFELINE" matches SAPLIFELINE.exe or SAPLIFELINE_v2.zip and the version can change without a code change).
// One helper for every "press the button to download" in the raise page (the SAPLIFELINE patch, Google Chrome, the SAP GUI installers and helpers); each route is a few lines: app/api/downloads/<name>/route.ts.
// Where the file is: 1) in downloads/ (the folder at the top of the project, see downloads/README.md): the development PC, streamed from the disk; 2) otherwise in the private GitHub Release of the installers (lib/installers-remote.ts), which is
// how it works on Vercel (no downloads/ folder there, and Vercel cannot send a big file itself): the person is sent on to a temporary address of GitHub, so the big file never passes through this server.
// The helper does NOT check who is asking: every route that calls it must itself check the session first (lib/api-guard.test.mjs fails otherwise).
// "?check=1" asks only whether the file can be had (answer {"ok":true}, or the sentence to show): the download button asks that first, so a missing file is told in words, and then the browser itself goes to the address and shows its own progress bar.
// If the file has not been placed yet it answers 404 with a plain sentence the button shows to the person; if GitHub cannot be reached, 502 with a sentence to try again.
// The folder is NOT public/ (Next serves everything in public/ to anybody who knows the address, with no sign-in) and not in Git (a public repository): the route is the only way to the file, and it checks the session.
// The local file is streamed, not read into memory: the SAP GUI installers are about 500 MB each.

import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { findInstallerAsset, installerDownloadUrl, installersConfig } from "@/lib/installers-remote";

const DOWNLOADS_DIR = join(process.cwd(), "downloads");

const NO_STORE = { "Cache-Control": "no-store" };
const STORE_DOWN = "The file store did not answer. Please try again in a minute.";

async function localFile(prefix: string): Promise<{ name: string; path: string; size: number } | null> {
  try {
    const files = await readdir(DOWNLOADS_DIR);
    const name = files.find((n) => n.toLowerCase().startsWith(prefix.toLowerCase()));
    if (!name) return null;
    const path = join(DOWNLOADS_DIR, name);
    const st = await stat(path);
    return st.isFile() ? { name, path, size: st.size } : null;
  } catch {
    return null; // no downloads/ folder (Vercel): the Release is the source
  }
}

export async function serveDownloadByPrefix(prefix: string, notYetMessage: string, request?: Request): Promise<NextResponse> {
  const check = request ? new URL(request.url).searchParams.get("check") === "1" : false;
  const ready = () => NextResponse.json({ ok: true }, { headers: NO_STORE });
  const notYet = () => NextResponse.json({ error: notYetMessage }, { status: 404, headers: NO_STORE });

  const local = await localFile(prefix);
  if (local) {
    if (check) return ready();
    return new NextResponse(Readable.toWeb(createReadStream(local.path)) as ReadableStream, {
      status: 200,
      headers: { "Content-Type": "application/octet-stream", "Content-Length": String(local.size), "Content-Disposition": `attachment; filename="${local.name}"`, ...NO_STORE },
    });
  }

  const cfg = installersConfig();
  if (!cfg) return notYet();
  try {
    const asset = await findInstallerAsset(prefix, cfg);
    if (!asset) return notYet();
    if (check) return ready();
    return NextResponse.redirect(await installerDownloadUrl(asset, cfg), { status: 302, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: STORE_DOWN }, { status: 502, headers: NO_STORE });
  }
}
