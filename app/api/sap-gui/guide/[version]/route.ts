// app/api/sap-gui/guide/[version]/route.ts
//
// GET /api/sap-gui/guide/730|750|770            the installation guide (PDF) of that SAP GUI version, shown inside the page (inline).
// GET /api/sap-gui/guide/750?download=1         the same file as a download.
// The guides are assets/sap-gui-guides/*.pdf (built by scripts/sap-gui-guides; small, so they are in Git and go to the server with the code). Signed-in people only.

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isSapGuiVersion, sapGuiGuideFileName } from "@/lib/sap-gui";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ version: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { version } = await params;
  if (!isSapGuiVersion(version)) return NextResponse.json({ error: "Guide not found." }, { status: 404 });
  const name = sapGuiGuideFileName(version);
  try {
    const bytes = await readFile(join(process.cwd(), "assets", "sap-gui-guides", name));
    const download = new URL(request.url).searchParams.get("download") === "1";
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.length),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${name}"`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "This guide is not available right now. Please ask the C&IT console (PAX 42046)." }, { status: 404 });
  }
}
