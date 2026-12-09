// app/api/location-pax/route.ts
//
// GET /api/location-pax?location=TEXT            the PAX numbers to offer for the signed-in person's department at that location: { pax: string[] }. First the MASTER directory (kept by the HOD of C&IT and the people they delegate; lib/paxDirectoryRepo.ts),
//                                                 then the numbers people have used there on enough different days (lib/raise-pax.ts), without repeating one.
// GET /api/location-pax?location=TEXT&ticket=N   the same for the affected person's department, when the incident is raised on their behalf (lib/raise-subject.ts).
// Without the tables (sql/postgres/08_location_pax.sql, 09_pax_directory_read.sql) the answer is simply an empty list.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { askedDepartment } from "@/lib/raiseSubjectRepo";
import { paxAt } from "@/lib/locationPaxRepo";
import { directoryPaxFor } from "@/lib/paxDirectoryRepo";
import { mergePax } from "@/lib/raise-pax";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const who = await askedDepartment(session.user, params.get("ticket"));
  if (!who) return NextResponse.json({ pax: [] });
  const location = params.get("location");
  const [master, seen] = await Promise.all([directoryPaxFor(who.departmentCode, location), paxAt(who.departmentCode, location)]);
  return NextResponse.json({ pax: mergePax(master, seen) });
}
