// app/api/downloads/sap-gui-helper/route.ts
//
// GET /api/downloads/sap-gui-helper?f=landscape|logonini|lifeline   the small helper files of the SAP GUI installation: SAPUILandscape.exe (the DSP systems, 7.50 and 7.70), saplogon.exe (SAP GUI 7.30 only: it puts saplogon.ini in C:\\sap, only if the 4 options are missing) and SAPLIFELINE.exe (the hosts file, only for "Logon balancing error 88"). Found in downloads/ by the start of the name (lib/sap-gui.ts). Signed-in people only.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { serveDownloadByPrefix } from "@/lib/downloadFile";
import { SAP_HELPER_FILES, isSapHelperId } from "@/lib/sap-gui";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const f = new URL(request.url).searchParams.get("f");
  if (!isSapHelperId(f)) return NextResponse.json({ error: "Please choose SAPUILandscape, saplogon.exe or SAPLIFELINE." }, { status: 400 });
  const file = SAP_HELPER_FILES.find((h) => h.id === f)!;
  return serveDownloadByPrefix(file.filePrefix, `${file.fileName} has not been placed on the server yet. Please ask the C&IT console (PAX 42046).`, request);
}
