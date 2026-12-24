// app/api/admin/pax-check/route.ts
//
// GET /api/admin/pax-check   for the C&IT admin and the system admin only: the places where the PAX numbers people typed disagree with the master directory (lib/pax-anomalies.ts)
//   { available: true, anomalies: [...], intranetUrl, right }   or   { available: false }     right: "yes" | "withdrawn" | "unknown" (lib/paxRights.ts)
//   ?count=1  gives { count, intranetUrl } only, for the number on the sidebar item (&fresh=1: not from the minute-old answer). `available: false` when the directory cannot be read yet (sql/postgres/09_pax_directory_read.sql).
// DELETE /api/admin/pax-check   { departmentCode, location, paxNo }   for the same two roles (my request, 2026-12-24): deletes ONE card for everybody. It only hides the card (lib/pax-dismiss.ts, lib/paxAnomalyRepo.ts dismissPaxCard):
//   neither the sightings (the Raise form and the intranet's omnibar read them) nor the directory is touched.   200 { ok: true } | 404 the card is not there (any more) | 503 sql/postgres/24 not run yet | 500 anything else
// The directory itself is corrected in the intranet's PAX panel (its audit and clash rules live there); this only reports.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { intranetOrigin } from "dsp-shared/gateConfig";
import { authOptions } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { sameOrigin } from "dsp-shared/sameOrigin";
import { createLimiter, retryHeaders } from "dsp-shared/rateLimit";
import { checkPax, checkPaxCached, dismissPaxCard } from "@/lib/paxAnomalyRepo";
import { readDeleteRequest } from "@/lib/pax-dismiss";
import { paxRightOf } from "@/lib/paxRights";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const role = session.user.role;
  if (role !== USER_ROLES.ADMIN && role !== USER_ROLES.SYS_ADMIN) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  // ?count=1: only how many cards wait, for the sidebar (a minute old at most)
  if (new URL(request.url).searchParams.get("count") === "1") {
    // &fresh=1: the intranet has just said it saved, so the minute-old answer is not used. intranetUrl: the page needs it to know whose message to believe (components/pax/paxLive.ts)
    const c = new URL(request.url).searchParams.get("fresh") === "1" ? await checkPax() : await checkPaxCached();
    return NextResponse.json({ count: c.available ? c.anomalies.length : 0, intranetUrl: intranetOrigin() });
  }
  // `right` says whether THIS admin may change the directory (lib/paxRights.ts): the cards show a button to him only if so
  // the check and the right are independent reads: made together
  const [check, right] = await Promise.all([checkPax(), paxRightOf(session.user.ticketNo)]);
  return NextResponse.json({ ...check, intranetUrl: intranetOrigin(), right });
}

// At most 60 deletions in 10 minutes from one person: far above what a clean-up needs, and enough to stop a script or a stuck loop.
const deleteLimit = createLimiter({ max: 60, windowMs: 10 * 60_000 });

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const role = session.user.role;
  if (role !== USER_ROLES.ADMIN && role !== USER_ROLES.SYS_ADMIN) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  if (!sameOrigin(request.headers.get("origin"), request.headers.get("host"))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const turn = deleteLimit.take(String(session.user.ticketNo || session.user.id));
  if (!turn.ok) return NextResponse.json({ error: "Too many cards were deleted in a short time. Please wait a little and try again." }, { status: 429, headers: retryHeaders(turn) });
  const card = readDeleteRequest(await request.json().catch(() => null));
  if (!card) return NextResponse.json({ error: "This card cannot be read." }, { status: 400 });
  const result = await dismissPaxCard(card, { ticketNo: String(session.user.ticketNo ?? ""), name: session.user.name ?? null });
  if (result === "gone") return NextResponse.json({ error: "This card is not there any more." }, { status: 404 });
  if (result === "unavailable") return NextResponse.json({ error: "Deleting cards is not switched on yet: the database owner has to run sql/postgres/24_pax_card_dismissed.sql once." }, { status: 503 });
  if (result === "failed") return NextResponse.json({ error: "The card could not be deleted. Please try again; if it happens again, tell the C&IT developer." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
