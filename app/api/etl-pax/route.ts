// app/api/etl-pax/route.ts
//
// GET /api/etl-pax   the PAX numbers of the ETL department, from the master PAX directory: { pax: string[] }. The PC-start question of the Network and CCTV self-checks shows them when the desktop does not appear (lib/pc-start.ts).
// For a signed-in person only. Without the directory (sql/postgres/09_pax_directory_read.sql) the answer is simply an empty list.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { etlPax } from "@/lib/paxDirectoryRepo";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.json({ pax: await etlPax() });
}
