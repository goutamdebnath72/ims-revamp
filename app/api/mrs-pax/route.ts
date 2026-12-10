// app/api/mrs-pax/route.ts
//
// GET /api/mrs-pax   the PAX numbers of the MRS department, from the master PAX directory: { pax: string[] }. The CCTV self-check on the Raise page shows them when the place of the DVR has load shedding (lib/mrs-pax.ts).
// For a signed-in person only. Without the directory (sql/postgres/09_pax_directory_read.sql) the answer is simply an empty list.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { mrsPax } from "@/lib/paxDirectoryRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.json({ pax: await mrsPax() });
}
