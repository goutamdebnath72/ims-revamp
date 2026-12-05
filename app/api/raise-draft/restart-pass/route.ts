// app/api/raise-draft/restart-pass/route.ts
//
// Validates and consumes a single-use, 20-minute HttpOnly Restart Pass cookie
// issued ONLY when the user explicitly chose "Save & Prepare for PC Restart" on /raise.

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { consumeRaiseDraftRestartPass, revokeRaiseDraftRestartPass } from "@/lib/raiseDraftRepo";
import { RESTART_PASS_COOKIE, verifyRestartPass } from "@/lib/restartPass";

export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ allowed: false }, { status: 401 });
  }

  const clearPass = (res: NextResponse) => {
    res.cookies.set(RESTART_PASS_COOKIE.name, "", {
      ...RESTART_PASS_COOKIE.options,
      maxAge: 0,
    });
    return res;
  };

  try {
    const cookieStore = await cookies();
    const rawPass = cookieStore.get(RESTART_PASS_COOKIE.name)?.value;
    const verified = verifyRestartPass(rawPass);

    if (!verified || verified.sub !== session.user.id) {
      return clearPass(NextResponse.json({ allowed: false }));
    }

    const consumed = await consumeRaiseDraftRestartPass(
      session.user.id,
      verified.jti
    );
    if (!consumed) {
      return clearPass(NextResponse.json({ allowed: false }));
    }

    return clearPass(
      NextResponse.json({
        allowed: true,
        redirectTo: "/raise?resume=1",
      })
    );
  } catch (err) {
    console.error("Restart pass verification failed:", err);
    return clearPass(NextResponse.json({ allowed: false }));
  }
}

/** Cancels an armed pass (sign-out, "changed my mind"): the cookie goes and the stored pass is burned; the draft itself stays. */
export async function DELETE() {
  const session = await getServerSession(authOptions);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(RESTART_PASS_COOKIE.name, "", { ...RESTART_PASS_COOKIE.options, maxAge: 0 });
  if (!session?.user?.id) return res; // no session: nothing stored can be reached, the cookie is cleared anyway
  try {
    await revokeRaiseDraftRestartPass(session.user.id);
  } catch (err) {
    console.error("Restart pass revoke failed:", err);
  }
  return res;
}
