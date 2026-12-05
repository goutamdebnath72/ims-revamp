import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAllIncidents, createIncident } from "@/lib/incident-repo";
import { getShiftTimestamps } from "@/lib/date-helpers";
import { isRestrictedMultiSapId } from "@/lib/sap-id-guard";
import { validateRaiseSubmission } from "@/lib/raise-rules";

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
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed in GET /api/incidents:", error);
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 });
  }
}

// The POST function for creating new incidents
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = (await request.json()) as {
      incidentType: string;
      affectedTicketNo?: string | null;
      jobTitle: string;
      description: string;
      priority: string;
      location?: string | null;
      jobFrom?: string | null;
      affectedUserId?: string | null;
      sapUserMode?: string | null;
      sapMultiUserId?: string | null;
      sapMultiLockStatus?: string | null;
      sapMultiAction?: string | null;
    };
    const user = session.user;

    // --- Server-Side Validation ---
    // The form's own rules (lib/raise-rules.ts), enforced here too: a direct call to this route must not be able to skip them.
    const invalid = validateRaiseSubmission(formData, user);
    if (invalid) {
      return NextResponse.json({ error: invalid }, { status: 400 });
    }

    if (
      formData.incidentType?.toLowerCase().includes("sap password") &&
      formData.sapUserMode === "multi"
    ) {
      const multiId = String(formData.sapMultiUserId ?? "").trim();
      if (!multiId) {
        return NextResponse.json(
          { error: "Validation failed: Multi-User SAP ID is required." },
          { status: 400 }
        );
      }
      if (await isRestrictedMultiSapId(multiId)) {
        return NextResponse.json(
          {
            error:
              "Validation failed: Multi-User SAP ID cannot match a SAIL Personal Number.",
          },
          { status: 400 }
        );
      }
      if (formData.sapMultiLockStatus !== "locked") {
        return NextResponse.json(
          {
            error:
              "Validation failed: SAP Multi-User ID must show locked in red on the SAP login screen before raising this incident.",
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

    const { sapUserMode: _sapMode, sapMultiUserId: _sapId, ...incidentFields } = formData;

    const newIncidentData = {
      id: `${idTimestamp}-${randomHex}`,
      reportedOn: reportedOnObject,
      shiftDate: shiftDateObject,
      ...incidentFields,
      requestorId: user.id,
      ipAddress: ip,
    };

    const createdIncident = await createIncident(newIncidentData, user);
    return NextResponse.json(createdIncident, { status: 201 });
  } catch (error) {
    console.error("Failed to create incident:", error);
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 });
  }
}
