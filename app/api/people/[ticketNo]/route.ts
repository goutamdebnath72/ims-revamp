// app/api/people/[ticketNo]/route.ts
//
// GET /api/people/<ticket>   the name, the CURRENT designation and the department of one person, read from the shared people table on every ask (lib/live-designation.ts). For the screens that name a fixed person (the executive who resets EPMS passwords, C&IT's BAMS contact): the person is chosen by ticket number in the code, but the designation is never written there.
// Only a signed-in IMS user may ask. Nothing private leaves: no contact number, no e-mail, no password.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { isTicketNo } from "dsp-shared/ticketNo";
import { authOptions } from "@/lib/auth";
import { livePeopleByTicket } from "@/lib/live-designation";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ ticketNo: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const ticketNo = String((await params).ticketNo ?? "").trim();
  if (!isTicketNo(ticketNo)) return NextResponse.json({ error: "A valid 6-digit ticket number is required." }, { status: 400 });
  const person = (await livePeopleByTicket([ticketNo])).get(ticketNo);
  if (!person) return NextResponse.json({ error: "Person not found." }, { status: 404 });
  return NextResponse.json({ name: person.name, designation: person.designation, department: person.departmentName });
}
