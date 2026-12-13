// app/api/downloads/sap-gui-prereq/route.ts
//
// GET /api/downloads/sap-gui-prereq?f=winrar64|winrar32|jre   the programs the SAP GUI installation needs when they are not on the PC: WinRAR (7.50 and 7.70 are .rar files; a 64-bit and a 32-bit installer) and Java (JRE, for 7.70). Found in downloads/ by the start of the name (lib/sap-gui.ts SAP_PREREQ_FILES). Signed-in people only.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { serveDownloadByPrefix } from "@/lib/downloadFile";
import { SAP_PREREQ_FILES, isSapPrereqId } from "@/lib/sap-gui";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const f = new URL(request.url).searchParams.get("f");
  if (!isSapPrereqId(f)) return NextResponse.json({ error: "Please choose WinRAR (64-bit or 32-bit) or Java." }, { status: 400 });
  const file = SAP_PREREQ_FILES.find((x) => x.id === f)!;
  return serveDownloadByPrefix(file.filePrefix, `The ${file.label} file has not been placed on the server yet. Please ask the C&IT console (PAX 42046).`, request);
}
