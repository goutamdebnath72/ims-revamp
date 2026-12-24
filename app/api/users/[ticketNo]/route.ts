// app/api/users/[ticketNo]/route.ts
//
// GET /api/users/<ticket>   one person's IMS record (without the password hash), for the password-reset window (components/ResetPasswordModal.tsx).
// Changed on 2026-11-26 for the one-credential IMS: (1) only a SIGNED-IN IMS user may ask (it used to answer anybody); (2) a DSP employee who has never opened IMS has no IMS record yet, so when IMS does not know the ticket,
// the intranet is asked and the record is created then (lib/syncEmployee.ts), exactly as at that employee's first sign-in. The vendors' sign-ins and the retired sign-ins are never looked up or created.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { isOutsideAccount, isRetiredLogin } from "dsp-shared/outsideAccounts";
import { authOptions, findImsUser } from "@/lib/auth";
import { findIntranetEmployee } from "@/lib/employeeDirectory";
import { userForViewer } from "@/lib/public-people";
import { syncEmployee } from "@/lib/syncEmployee";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticketNo: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const ticketNo = String((await params).ticketNo ?? "").trim();
  if (!ticketNo || ticketNo.length > 32) return NextResponse.json({ error: "User not found" }, { status: 404 });

  try {
    let user = await findImsUser(ticketNo);
    if (!user && !isOutsideAccount({ ticketNo }) && !isRetiredLogin(ticketNo)) {
      const employee = await findIntranetEmployee(ticketNo);
      if (employee) user = await syncEmployee(employee);
    }
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Never the password hash, the SAIL personal number or the e-mail addresses; the contact number only to an administrator or the person himself (lib/public-people.ts).
    return NextResponse.json(userForViewer(user, session.user));
  } catch (error) {
    console.error("[USERS] lookup failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Failed to fetch user due to a server error." }, { status: 500 });
  }
}
