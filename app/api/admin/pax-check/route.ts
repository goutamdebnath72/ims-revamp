// app/api/admin/pax-check/route.ts
//
// GET /api/admin/pax-check   for the C&IT admin and the system admin only: the places where the PAX numbers people typed disagree with the master directory (lib/pax-anomalies.ts)
//   { available: true, anomalies: [...], intranetUrl, right }   or   { available: false }     right: "yes" | "withdrawn" | "unknown" (lib/paxRights.ts)
//   ?count=1  gives { count, intranetUrl } only, for the number on the sidebar item (&fresh=1: not from the minute-old answer). `available: false` when the directory cannot be read yet (sql/postgres/09_pax_directory_read.sql).
// The directory itself is corrected in the intranet's PAX panel (its audit and clash rules live there); this only reports.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { intranetOrigin } from "dsp-shared/gateConfig";
import { authOptions } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { checkPax, checkPaxCached } from "@/lib/paxAnomalyRepo";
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
