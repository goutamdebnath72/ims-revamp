import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getNetworkAMCIncidents } from "@/lib/incident-repo";
import { USER_ROLES } from "@/lib/constants";
import { withoutPrivateFields } from "@/lib/public-people";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== USER_ROLES.NETWORK_AMC) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const filters = Object.fromEntries(searchParams.entries());
    const incidents = await getNetworkAMCIncidents(filters);
    return NextResponse.json(withoutPrivateFields(incidents));
  } catch (error) {
    console.error("Failed in GET /api/incidents/network-amc:", error);
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 });
  }
}
