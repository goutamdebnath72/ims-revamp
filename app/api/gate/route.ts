// app/api/gate/route.ts
//
// THE DOOR OF THE INTRANET'S IMS BUTTON (the same contract as ESS's /api/gate). The intranet's password pop-up sends the ticket number and password HERE (a cross-site call); IMS checks them with the very same rule as its sign-in page
// (lib/verifyEmployee.ts: the intranet's password) and, only when they are right, answers with a one-time code (60 seconds, works once). The pop-up then opens a new tab that hands the code to /enter. A wrong password gives no code, so no tab opens.
//   POST     { ticketNo, password }  gives { ok: true, code }; 401 { ok: false } wrong password; 403 { ok: false, error: "not-registered" } right password but the person is not an IMS user, or is an outside account (vendor) that may not use the intranet's button; 429 too many tries; 503 could not decide.
//   OPTIONS  the browser's pre-flight question; answered only for the intranet's origin.
// Only the intranet's origin (INTRANET_ORIGIN, dsp-shared/gateConfig) is allowed: any other site's page gets 403 and no CORS headers, so its script cannot read an answer. No cookie is sent or set here.

import { NextResponse } from "next/server";
import { intranetOrigin } from "dsp-shared/gateConfig";
import { issueCode } from "dsp-shared/gateCodes";
import { employeeDeps } from "@/lib/auth";
import { verifyEmployee } from "@/lib/verifyEmployee";
import { typeormCodeStore } from "@/lib/gate/gateStore";
import { clientIp, createLimiter } from "dsp-shared/rateLimit";

export const dynamic = "force-dynamic";

// A person types a password now and then; a script hammering this door is slowed. By address, and by ticket (so one person's account cannot be hammered from many addresses).
const byAddress = createLimiter({ max: 20, windowMs: 60_000 });
const byTicket = createLimiter({ max: 10, windowMs: 15 * 60_000 });

function allowedOrigin(request: Request): string | null {
  const origin = request.headers.get("origin");
  const allowed = intranetOrigin();
  return origin && allowed && origin === allowed ? origin : null;
}

const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Max-Age": "600",
  Vary: "Origin",
  "Cache-Control": "no-store",
});

/** Answers the browser's pre-flight question for the intranet's origin. */
export async function OPTIONS(request: Request) {
  const origin = allowedOrigin(request);
  return origin ? new NextResponse(null, { status: 204, headers: cors(origin) }) : new NextResponse(null, { status: 403 });
}

/** Checks the password and, when it is right, issues a one-time code. */
export async function POST(request: Request) {
  const origin = allowedOrigin(request);
  if (!origin) return new NextResponse(null, { status: 403 });
  const headers = cors(origin);
  const ip = clientIp(request.headers);
  if (!byAddress.take(ip).ok) return NextResponse.json({ ok: false, error: "slow-down" }, { status: 429, headers });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const ticketNo = typeof body?.ticketNo === "string" ? body.ticketNo.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!ticketNo || !password || ticketNo.length > 32 || password.length > 128) return NextResponse.json({ ok: false }, { status: 400, headers });
  if (!byTicket.take(ticketNo).ok) return NextResponse.json({ ok: false, error: "slow-down" }, { status: 429, headers });

  try {
    const result = await verifyEmployee({ ticketNo, password }, employeeDeps);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, ...(result.reason === "not-registered" ? { error: "not-registered" } : {}) },
        { status: result.reason === "not-registered" ? 403 : 401, headers }
      );
    }
    // The intranet's button is for intranet employees only: a vendor's shared sign-in gets no code, however right its password is. It signs in on IMS's own page.
    if (!result.viaIntranet) return NextResponse.json({ ok: false, error: "not-registered" }, { status: 403, headers });
    const code = await issueCode(typeormCodeStore(), result.user.ticketNo, ip);
    return NextResponse.json({ ok: true, code }, { status: 200, headers });
  } catch (e) {
    console.error("[GATE] The IMS gate could not decide:", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503, headers });
  }
}
