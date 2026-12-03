// app/api/incident-types/route.ts
//
// GET /api/incident-types   the list of incident types (the raise form, the search form and the admin's change-type list). Open only to a signed-in person (since 2026-12-02; it used to answer anybody).
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllIncidentTypes } from "@/lib/incident-repo";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const incidentTypes = await getAllIncidentTypes();
    return NextResponse.json(incidentTypes);
  } catch (error) {
    console.error("Failed to fetch incident types:", error);
    return NextResponse.json({ error: "Failed to fetch incident types" }, { status: 500 });
  }
}
