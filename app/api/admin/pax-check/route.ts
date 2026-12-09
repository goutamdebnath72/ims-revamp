// app/api/admin/pax-check/route.ts
//
// GET /api/admin/pax-check   for the C&IT admin and the system admin only: the places where the PAX numbers people typed disagree with the master directory (lib/pax-anomalies.ts)
//   { available: true, anomalies: [...], intranetUrl }   or   { available: false } when the directory cannot be read yet (sql/postgres/09_pax_directory_read.sql).
// The directory itself is corrected in the intranet's PAX panel (its audit and clash rules live there); this only reports.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { intranetOrigin } from "dsp-shared/gateConfig";
import { authOptions } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { checkPax } from "@/lib/paxAnomalyRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const role = session.user.role;
  if (role !== USER_ROLES.ADMIN && role !== USER_ROLES.SYS_ADMIN) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  return NextResponse.json({ ...(await checkPax()), intranetUrl: intranetOrigin() });
}
