import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAdminDashboardIncidents } from "@/lib/incident-repo";
import { USER_ROLES } from "@/lib/constants";
import { withoutPrivateFields } from "@/lib/public-people";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (
    !session ||
    (session.user.role !== USER_ROLES.ADMIN &&
      session.user.role !== USER_ROLES.SYS_ADMIN)
  ) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filters = Object.fromEntries(searchParams.entries());

  try {
    const incidents = await getAdminDashboardIncidents(filters, session.user);
    return NextResponse.json(withoutPrivateFields(incidents));
  } catch (error) {
    console.error("Failed to fetch admin dashboard incidents:", error);
    return NextResponse.json(
      { message: "Error fetching incidents", error: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
