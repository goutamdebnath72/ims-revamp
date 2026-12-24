import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllIncidents, createIncident, findRecentDuplicate } from "@/lib/incident-repo";
import { duplicateSince, submissionKey, type Submission } from "@/lib/duplicate-incident";
import { getShiftTimestamps } from "@/lib/date-helpers";
import { isRestrictedMultiSapId } from "@/lib/sap-id-guard";
import { isExecutiveTicket, validateRaiseSubmission } from "@/lib/raise-rules";
import { areaPaxProblem, areaPaxToKeep } from "@/lib/raise-area-pax";
import { otherPersonNumberProblem } from "@/lib/raise-contact";
import { contactAnswerProblemInDescription } from "@/lib/raise-pax-answers";
import { rememberPlace } from "@/lib/locationMemoryRepo";
import { lockPax } from "@/lib/locationPaxRepo";
import { resolveSubject } from "@/lib/raiseSubjectRepo";
import { cleanPlace } from "@/lib/raise-location";
import { withoutPrivateFields } from "@/lib/public-people";
import { createLimiter, retryHeaders } from "dsp-shared/rateLimit";

export const dynamic = "force-dynamic";

// The GET function that handles all filtering and pagination
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    // Signed out: a clean 401 (this used to crash on session.user and answer 500).
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const filters = Object.fromEntries(searchParams.entries());

    // The filtering logic is now correctly handled inside getAllIncidents based on the user's role.
    const data = await getAllIncidents(filters, session.user);
    return NextResponse.json(withoutPrivateFields(data));
  } catch (error) {
    console.error("Failed in GET /api/incidents:", error);
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 });
  }
}

// At most 20 new incidents in 10 minutes from one person: far above what a real shift needs, and enough to stop a script or a stuck loop from filling the lists (dsp-shared/rateLimit: one server copy's memory).
const raiseLimit = createLimiter({ max: 20, windowMs: 10 * 60_000 });

// Submissions being saved right now, by person + content: a second identical request that arrives while the first is still being saved (two tabs, a browser sending it twice) waits for it and gets the same incident (lib/duplicate-incident.ts). One server copy's memory; the database check below covers the rest.
const inFlight = new Map<string, Promise<{ incident: Awaited<ReturnType<typeof createIncident>>; created: boolean }>>();

// The POST function for creating new incidents
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const turn = raiseLimit.take(String(session.user.ticketNo || session.user.id));
  if (!turn.ok) return NextResponse.json({ error: "Too many incidents were raised in a short time. Please wait a little and try again." }, { status: 429, headers: retryHeaders(turn) });

  try {
    const formData = (await request.json()) as {
      incidentType: string;
      affectedTicketNo?: string | null;
      jobTitle: string;
      description: string;
      priority: string;
      location?: string | null;
      contactNumber?: string | null;
      areaPax?: string | null;
      areaPaxConfirmed?: boolean | null;
      paxListed?: boolean | null;
      jobFrom?: string | null;
      affectedUserId?: string | null;
      callerName?: string | null;
      callerOrg?: string | null;
      sapUserMode?: string | null;
      sapMultiUserId?: string | null;
      sapMultiLockStatus?: string | null;
      sapMultiAction?: string | null;
    };
    const user = session.user;

    // --- Server-Side Validation ---
    // The form's own rules (lib/raise-rules.ts), enforced here too: a direct call to this route must not be able to skip them.
    // Who the incident is about (lib/raise-subject.ts): the contact-number rule and the remembered location are THEIRS when it is raised on behalf of somebody else.
    const subject = await resolveSubject(user, formData);
    if (!subject) return NextResponse.json({ error: "Validation failed: the affected employee could not be found." }, { status: 400 });
    const invalid = validateRaiseSubmission(formData, user, subject.ticketNo);
    if (invalid) {
      return NextResponse.json({ error: invalid }, { status: 400 });
    }
    // The contact number is the right person's, and the person is at it (lib/raise-contact.ts, lib/raise-pax-answers.ts; owner, 2026-12-23, zero compromise): raised for somebody else, a non-executive's number must be their PAX; a non-executive must say his PAX works and he will be available at the number; raised for somebody else, the raiser says so for the person it is about (a caller who is not a DSP employee is the administrator's to ask by voice).
    const byCaller = Boolean(subject.callerLabel);
    const subjectIsExecutive = isExecutiveTicket(subject.ticketNo);
    const numberProblem = byCaller ? "" : otherPersonNumberProblem(subjectIsExecutive, subject.other, formData.contactNumber);
    if (numberProblem) return NextResponse.json({ error: `Validation failed: ${numberProblem}` }, { status: 400 });
    const notThere = byCaller ? "" : contactAnswerProblemInDescription(subjectIsExecutive, formData.contactNumber, formData.description, Boolean(subject.other));
    if (notThere) return NextResponse.json({ error: `Validation failed: ${notThere}` }, { status: 400 });
    // An executive's optional PAX of the affected area: refused unless it is a PAX and confirmed working (lib/raise-area-pax.ts); nobody else's is kept.
    const areaProblem = areaPaxProblem(subjectIsExecutive, formData.areaPax, formData.areaPaxConfirmed);
    if (areaProblem) return NextResponse.json({ error: `Validation failed: ${areaProblem}` }, { status: 400 });
    const areaPax = areaPaxToKeep(subjectIsExecutive, formData.areaPax, formData.areaPaxConfirmed);

    if (
      formData.incidentType?.toLowerCase().includes("sap password") &&
      formData.sapUserMode === "multi"
    ) {
      const multiId = String(formData.sapMultiUserId ?? "").trim();
      if (!multiId) {
        return NextResponse.json(
          { error: "Validation failed: Group User SAP ID is required." },
          { status: 400 }
        );
      }
      if (await isRestrictedMultiSapId(multiId)) {
        return NextResponse.json(
          {
            error:
              "Validation failed: Group User SAP ID cannot match a SAIL Personal Number.",
          },
          { status: 400 }
        );
      }
      if (formData.sapMultiLockStatus !== "locked") {
        return NextResponse.json(
          {
            error:
              "Validation failed: SAP Group User ID must show locked in red on the SAP sign-in screen before raising this incident.",
          },
          { status: 400 }
        );
      }
      if (
        formData.sapMultiAction !== "unlock_only" &&
        formData.sapMultiAction !== "reset_and_unlock"
      ) {
        return NextResponse.json(
          {
            error:
              "Validation failed: Please select whether to just unlock the SAP ID or reset password and unlock.",
          },
          { status: 400 }
        );
      }
    }

    const { idTimestamp, reportedOnObject, shiftDateObject } = getShiftTimestamps();
    const randomHex = Math.floor(Math.random() * 0xffff)
      .toString(16)
      .toUpperCase()
      .padStart(4, "0");
    let ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    if (ip.includes(",")) ip = ip.split(",")[0].trim();
    if (ip === "::1") ip = "127.0.0.1";

    const { sapUserMode: _sapMode, sapMultiUserId: _sapId, callerName: _callerName, callerOrg: _callerOrg, contactNumber, areaPax: _areaTyped, areaPaxConfirmed: _areaTicked, paxListed, ...incidentFields } = formData;
    // The Location box shows capitals only; the incident stores exactly that (lib/raise-location.ts), even when called directly.
    incidentFields.location = cleanPlace(incidentFields.location);

    const newIncidentData = {
      id: `${idTimestamp}-${randomHex}`,
      reportedOn: reportedOnObject,
      shiftDate: shiftDateObject,
      ...incidentFields,
      contactNo: String(contactNumber ?? "").trim() || null,
      areaPax,
      requestorId: user.id,
      ipAddress: ip,
      // Raised on somebody's behalf: the affected person is recorded HERE, from the server's own lookup (never from what the browser claims), so the incident shows in their sign-in too (lib/on-behalf.ts).
      affectedUserId: subject.other ? subject.userId : null,
      affectedTicketNo: subject.other && subject.ticketNo ? subject.ticketNo : null,
      // A caller who is not a DSP employee (CISF, a contractor) has no ticket, so I keep "NAME (ORGANISATION)" as the incident's "Job from" (lib/outside-caller.ts). I always build it here from the two parts and never take it from the browser.
      jobFrom: subject.callerLabel || null,
    };

    // The same person sending the very same incident again within 2 minutes gets the FIRST one back (the second lock after the Submit button; lib/duplicate-incident.ts). Nothing new is created, remembered or locked.
    const submission: Submission = {
      incidentType: formData.incidentType,
      jobTitle: formData.jobTitle,
      description: formData.description,
      location: newIncidentData.location,
      contactNo: newIncidentData.contactNo,
      priority: formData.priority,
      affectedTicketNo: newIncidentData.affectedTicketNo,
      jobFrom: newIncidentData.jobFrom,
    };
    const flightKey = `${user.id}\u241F${submissionKey(submission)}`;
    const running = inFlight.get(flightKey);
    if (running) {
      const same = await running;
      return NextResponse.json(withoutPrivateFields(same.incident), { status: 200 });
    }
    const job = (async () => {
      const earlier = await findRecentDuplicate(user.id, duplicateSince(new Date()), submission);
      if (earlier) return { incident: earlier, created: false };
      return { incident: await createIncident(newIncidentData, user), created: true };
    })();
    inFlight.set(flightKey, job);
    let outcome: Awaited<typeof job>;
    try {
      outcome = await job;
    } finally {
      inFlight.delete(flightKey);
    }
    if (!outcome.created) return NextResponse.json(withoutPrivateFields(outcome.incident), { status: 200 });
    const createdIncident = outcome.incident;
    // The place is remembered, under the person the incident is about, for the next time the Location box opens (never fails the incident: lib/locationMemoryRepo.ts).
    await rememberPlace(subject.ticketNo, subject.departmentCode, formData.location);
    // A department PAX given for a location is locked into the PAX directory (department + location + PAX, never a person; lib/raise-pax.ts), when the person said the PAX is active (or it was already on offer there and he left it ticked) (lib/raise-pax-answers.ts); an unticked typing stays with its incident only.
    // An executive's confirmed-working area PAX is locked in the same way: it is what the PAX there really is.
    if (paxListed === true) await lockPax(subject.departmentCode, formData.location, formData.contactNumber);
    if (areaPax) await lockPax(subject.departmentCode, formData.location, areaPax);
    return NextResponse.json(withoutPrivateFields(createdIncident), { status: 201 });
  } catch (error) {
    console.error("Failed to create incident:", error);
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 });
  }
}
