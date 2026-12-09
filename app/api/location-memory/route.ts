// app/api/location-memory/route.ts
//
// GET /api/location-memory            the places the signed-in person used before (only those of their current department, newest first), for the Location box of the Raise form: { places: string[] }.
// GET /api/location-memory?ticket=N   the same for the affected person, when the incident is raised on their behalf (their ticket and department, never those of the person raising it; lib/raise-subject.ts).
// Rules: lib/raise-location.ts. Without the table (sql/postgres/07_location_memory.sql) the answer is simply an empty list.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { askedDepartment } from "@/lib/raiseSubjectRepo";
import { recentPlaces } from "@/lib/locationMemoryRepo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const who = await askedDepartment(session.user, new URL(request.url).searchParams.get("ticket"));
  return NextResponse.json({ places: who ? await recentPlaces(who.ticketNo, who.departmentCode) : [] });
}
