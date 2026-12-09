// app/api/users/lookup/[ticketNo]/route.ts
//
// GET /api/users/lookup/<ticket>   the id and name of one person, by their 6-digit ticket number.
// Changed on 2026-11-26 for the one-credential IMS, the same two ways as app/api/users/[ticketNo]/route.ts: only a SIGNED-IN IMS user may ask, and a DSP employee who has never opened IMS is found in the intranet and given an IMS record on the spot.

import { isTicketNo } from "dsp-shared/ticketNo";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { isOutsideAccount, isRetiredLogin } from "dsp-shared/outsideAccounts";
import { authOptions, findImsUser } from "@/lib/auth";
import { findIntranetEmployee } from "@/lib/employeeDirectory";
import { syncEmployee } from "@/lib/syncEmployee";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticketNo: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const ticketNo = String((await params).ticketNo ?? "").trim();
  if (!ticketNo || !isTicketNo(ticketNo)) {
    return NextResponse.json({ error: "A valid 6-digit ticket number is required." }, { status: 400 });
  }

  try {
    let user = await findImsUser(ticketNo);
    if (!user && !isOutsideAccount({ ticketNo }) && !isRetiredLogin(ticketNo)) {
      const employee = await findIntranetEmployee(ticketNo);
      if (employee) user = await syncEmployee(employee);
    }
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Only what the lookup needs: never the password hash or the contact details.
    return NextResponse.json({ id: user.id, name: user.name });
  } catch (error) {
    console.error(`[USERS] lookup of ${ticketNo} failed:`, error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Failed to lookup user" }, { status: 500 });
  }
}
