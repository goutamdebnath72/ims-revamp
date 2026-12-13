// app/api/downloads/sap-gui/route.ts
//
// GET /api/downloads/sap-gui?v=730|750|770   the SAP GUI installer of that version (about 460-540 MB; streamed, never read into memory). The file is found in downloads/ by the start of its name (lib/sap-gui.ts, lib/downloadFile.ts). Signed-in people only.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { serveDownloadByPrefix } from "@/lib/downloadFile";
import { SAP_GUI_VERSIONS, isSapGuiVersion } from "@/lib/sap-gui";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const v = new URL(request.url).searchParams.get("v");
  if (!isSapGuiVersion(v)) return NextResponse.json({ error: "Please choose SAP GUI 7.30, 7.50 or 7.70." }, { status: 400 });
  const info = SAP_GUI_VERSIONS[v];
  return serveDownloadByPrefix(info.filePrefix, `The ${info.label} file (${info.fileName}) has not been placed on the server yet. Please ask the C&IT console (PAX 42046).`, request);
}
