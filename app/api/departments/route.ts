// app/api/departments/route.ts
//
// GET /api/departments   the departments (the intranet's list) for the raise form and the search form. Open only to a signed-in person (since 2026-12-02; it used to answer anybody).
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllDepartments } from "@/lib/incident-repo";

export const dynamic = "force-dynamic";

// This list changes rarely: the browser keeps it for 5 minutes and shows the old one for up to an hour more while it fetches the new one, so the raise page does not wait for it on every visit (my rule, 2026-12-20). `private`: only this person's browser keeps it.
const LIST_CACHE = { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" };

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const departments = await getAllDepartments();
    return NextResponse.json(departments, { headers: LIST_CACHE });
  } catch (error) {
    console.error("Failed to fetch departments:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Failed to fetch departments" }, { status: 500 });
  }
}
