// app/api/remark-check/route.ts
//
// POST /api/remark-check   { kind, text, incidentType? }  ->  { enabled, clear, reason, hint }
// The live check of a remark while it is typed (the cause of an issue, the solution, why none could be provided, what the admin found on the phone): lib/remark-review.ts says what is asked of the model and why it is only a second opinion.
//   Not set up (no AI key in the environment), or the model is unreachable: I answer { enabled: false } and the screen goes by its plain rules alone.
// Only the people who write such remarks (admins, super-admins, Telecom, ETL and the two vendors), from this site's own pages, at most 60 times a minute each. Nothing is kept or logged here.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { sameOrigin } from "dsp-shared/sameOrigin";
import { createLimiter, retryHeaders } from "dsp-shared/rateLimit";
import { authOptions } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { REMARK_KINDS, reviewRemark, verdictMessage, type RemarkKind } from "@/lib/remark-review";

export const dynamic = "force-dynamic";

const limit = createLimiter({ max: 60, windowMs: 60_000 });
const none = { "Cache-Control": "private, no-store" };
const WRITERS: string[] = [USER_ROLES.ADMIN, USER_ROLES.SYS_ADMIN, USER_ROLES.TELECOM_USER, USER_ROLES.ETL, USER_ROLES.NETWORK_AMC, USER_ROLES.BIOMETRIC_AMC];

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!WRITERS.includes(String(session.user.role))) return NextResponse.json({ message: "Not allowed." }, { status: 403 });
  if (!sameOrigin(request.headers.get("origin"), request.headers.get("host"))) return NextResponse.json({ message: "Not allowed." }, { status: 403 });
  if (!(process.env.ANTHROPIC_API_KEY ?? "").trim()) return NextResponse.json({ enabled: false }, { headers: none });

  const turn = limit.take(String(session.user.ticketNo || session.user.id || session.user.name));
  if (!turn.ok) return NextResponse.json({ message: "Too many checks in a short time." }, { status: 429, headers: retryHeaders(turn) });

  const body = (await request.json().catch(() => null)) as { kind?: unknown; text?: unknown; incidentType?: unknown } | null;
  const kind = body?.kind as RemarkKind;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!REMARK_KINDS.includes(kind) || !text || text.length > 2000) return NextResponse.json({ message: "A remark of 1 to 2,000 characters and its kind are required." }, { status: 400 });

  const verdict = await reviewRemark({ kind, text, incidentType: typeof body?.incidentType === "string" ? body.incidentType : null });
  if (!verdict) return NextResponse.json({ enabled: false }, { headers: none });
  return NextResponse.json({ enabled: true, clear: verdict.clear, reason: verdict.reason, hint: verdict.clear ? "" : verdict.hint, message: verdict.clear ? "" : verdictMessage(verdict) }, { headers: none });
}
