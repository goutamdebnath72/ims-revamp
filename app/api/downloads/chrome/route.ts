// GET /api/downloads/chrome?arch=x64|x86
// Google Chrome's installer for PCs that cannot reach the Internet (Windows 7 and 8 get Chrome 109, the last version Google made for them; Google's own site no longer offers it, so this is their only source). Place the installers in public/downloads/ named
// chrome-x64... .exe and chrome-x86... .exe (anything after the first part of the name is free, e.g. chrome-x64-109.0.5414.120.exe). A Windows 7 PC can be 32-bit or 64-bit, so there are two.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { serveDownloadByPrefix } from "@/lib/downloadFile";

export const dynamic = "force-dynamic";

const PREFIX = { x64: "chrome-x64", x86: "chrome-x86" } as const;

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const arch = new URL(request.url).searchParams.get("arch");
  if (arch !== "x64" && arch !== "x86") {
    return NextResponse.json({ error: "Choose the 32-bit or the 64-bit file." }, { status: 400 });
  }
  return serveDownloadByPrefix(
    PREFIX[arch],
    "The Google Chrome installer is not on this server yet. Please ask the C&IT console (PAX 42046)."
  );
}
