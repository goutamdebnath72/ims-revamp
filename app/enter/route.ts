// app/enter/route.ts
//
// WHERE THE NEW TAB OF THE INTRANET'S IMS BUTTON LANDS (the same contract as ESS's /enter). The intranet's pop-up opens a tab and posts a form with ONE field, `code` (a one-time code that /api/gate issued after IMS checked the password).
// Here I redeem it (it works once, within 60 seconds), start a normal IMS session (the same cookie NextAuth makes, with the same fields), and go to the home page. Anything else (no code, a used or expired or made-up code) starts no session
// and sends the visitor to IMS's own sign-in page.
//   POST  the code arrives in the form body (so it is in no address, no history and no log).
//   GET   somebody typed the address: to the home page, which sends a visitor with no session on to the sign-in page.
// The identity of the session is the ticket the code was issued for, read from the database row; I read nothing about the person from the request.

import { NextResponse } from "next/server";
import { encode } from "next-auth/jwt";
import { redeemCode } from "dsp-shared/gateCodes";
import { SESSION_COOKIE, SESSION_SECONDS, findImsUser } from "@/lib/auth";
import { FRESH_ENTER_COOKIE } from "@/lib/tabSession";
import { getActiveRaiseDraft, revokeRaiseDraftRestartPass } from "@/lib/raiseDraftRepo";
import { RESTART_PASS_COOKIE } from "@/lib/restartPass";
import { getCurrentShift } from "@/lib/date-helpers";
import { toSessionUser, userToToken } from "@/lib/sessionIdentity";
import { typeormCodeStore } from "@/lib/gate/gateStore";

export const dynamic = "force-dynamic";

/** Redeems the code and opens a session. */
export async function POST(request: Request) {
  const refused = () => {
    const res = NextResponse.redirect(new URL("/login", request.url), 303); // no valid code: IMS's own sign-in page
    res.headers.set("Cache-Control", "no-store");
    return res;
  };

  let code = "";
  try {
    code = String((await request.formData()).get("code") ?? "");
  } catch {
    /* not a form: no code */
  }

  try {
    const ticketNo = code ? await redeemCode(typeormCodeStore(), code) : null;
    if (!ticketNo) return refused();

    const row = await findImsUser(ticketNo);
    const secret = process.env.NEXTAUTH_SECRET;
    if (!row || !secret) return refused();

    // The same signed token NextAuth would make after a password sign-in (lib/auth.ts reads it back into the session).
    const user = toSessionUser(row, getCurrentShift());
    const jwt = await encode({ token: { sub: user.id, ...userToToken(user) }, secret, maxAge: SESSION_SECONDS });
    const activeDraft = await getActiveRaiseDraft(user.id).catch(() => null);
    // The person came back through the intranet and typed the password, so a waiting "skip sign-in" pass (the 20-minute one from the Raise page) has done its work: I cancel it here, in the database and in this browser's cookie, so nobody else can use what is left of the 20 minutes (my rule, 2026-12-21). If this fails the sign-in still goes on: the pass ends by itself at its time.
    await revokeRaiseDraftRestartPass(user.id).catch((e) => console.error("[GATE] could not cancel the waiting restart pass:", e instanceof Error ? e.message : e));
    const targetPath = activeDraft?.resumable ? "/raise?resume=1" : "/";
    const res = NextResponse.redirect(new URL(targetPath, request.url), 303);
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set(SESSION_COOKIE.name, jwt, SESSION_COOKIE.options);
    res.cookies.set(RESTART_PASS_COOKIE.name, "", { ...RESTART_PASS_COOKIE.options, maxAge: 0 });
    res.cookies.set(FRESH_ENTER_COOKIE, "1", {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60,
      secure: SESSION_COOKIE.options.secure,
    });
    return res;
  } catch (e) {
    console.error("[GATE] IMS could not open a session from a code:", e instanceof Error ? e.message : e);
    return refused();
  }
}

/** A typed address goes to the home page. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/", request.url), 307);
}
