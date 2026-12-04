import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isRestrictedMultiSapId } from "@/lib/sap-id-guard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sapId = String(searchParams.get("sapId") ?? "").trim();

  if (!sapId || sapId.length > 32) {
    return NextResponse.json({ isSailPNo: false });
  }

  try {
    const isSailPNo = await isRestrictedMultiSapId(sapId);
    return NextResponse.json({ isSailPNo });
  } catch (error) {
    console.error("[CHECK-SAP-ID] failed:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Unable to verify SAP ID." },
      { status: 500 }
    );
  }
}
