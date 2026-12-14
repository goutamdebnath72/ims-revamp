// app/api/admin/check-password/route.ts
//
// "IS THIS MY PASSWORD?" for the confirm box of a sensitive action (the ESS and SAP resets): the box asks it a moment after the admin stops typing, and the Reset button turns on only when the answer is yes.
// It answers only for the signed-in admin's own password (checked as at sign-in: lib/adminReauth.ts) and never reveals anything but yes or no. Because the box asks while a password is still being typed, wrong answers are counted per admin
// (30 in 15 minutes, more than the sign-in's 6 on purpose) and a locked admin is refused before any password work.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { createFailureLock } from "dsp-shared/rateLimit";
import { LOGIN_WINDOW_MS } from "dsp-shared/loginThrottle";
import { authOptions } from "@/lib/auth";
import { verifyAdminPassword } from "@/lib/adminReauth";

const wrongTries = createFailureLock({ max: 30, windowMs: LOGIN_WINDOW_MS });

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user.role !== "admin" && session.user.role !== "sys_admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const ticketNo = session.user.ticketNo;
  const locked = wrongTries.blocked(ticketNo);
  if (!locked.ok) return NextResponse.json({ error: "Too many wrong tries. Please wait a few minutes." }, { status: 429, headers: { "Retry-After": String(locked.retryAfterSec) } });

  const { adminPassword } = (await request.json().catch(() => ({}))) as { adminPassword?: string };
  const ok = await verifyAdminPassword(ticketNo, adminPassword);
  if (ok) wrongTries.reset(ticketNo); else wrongTries.fail(ticketNo);
  return NextResponse.json({ ok });
}
