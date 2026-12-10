// app/api/incidents/[id]/route.ts
//
// GET   /api/incidents/<id>   one incident with its audit trail.
// PATCH /api/incidents/<id>   an action on it (comment, status, type, priority, referral, unlock, or the edit of an audit comment).
// Until 2026-12-02 these asked only "is somebody signed in?" (the GET not even that), so any employee who knew an incident number could read or change it. Now both go through lib/incident-access.ts, the rules the screens already follow:
// the people who may see an incident, and the changes each of them may make. A person who may not see an incident gets "not found", as if it did not exist. Guarded by lib/incident-access.test.mjs and lib/api-guard.test.mjs.

import { NextResponse } from "next/server";
import { getIncidentById, updateIncident, editAuditComment } from "@/lib/incident-repo";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { AUDIT_ACTIONS } from "@/lib/constants";
import { normalizeUpdateBody, type UpdateBodyInput } from "@/lib/incident-flow";
import { canViewIncident, canUpdateIncident, canEditAuditEntry, type AccessResult } from "@/lib/incident-access";
import { withoutPrivateFields } from "@/lib/public-people";

export const dynamic = "force-dynamic";

const refuse = (r: Exclude<AccessResult, { ok: true }>) =>
  NextResponse.json({ message: r.message }, { status: r.status });

// GET a single incident by ID
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ message: "Invalid or missing Incident ID." }, { status: 400 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });

  try {
    const incident = await getIncidentById(id);
    const seen = canViewIncident(session.user, incident);
    if (!seen.ok) return refuse(seen);
    return NextResponse.json(withoutPrivateFields(incident));
  } catch (error) {
    console.error(`Failed to fetch incident ${id}:`, error);
    return NextResponse.json({ message: "Failed to fetch incident" }, { status: 500 });
  }
}

// PATCH: update an incident
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ message: "Invalid or missing Incident ID." }, { status: 400 });
  }

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as UpdateBodyInput & Record<string, unknown>;
    const user = session.user;

    const existing = await getIncidentById(id);
    if (!existing) {
      return NextResponse.json({ message: "Incident not found" }, { status: 404 });
    }

    // Editing the wording of an audit comment: only its author, once, while the incident is Processed.
    if (body.action === AUDIT_ACTIONS.EDIT_COMMENT) {
      const entry = existing.auditTrail?.find((e) => e.id === body.entryId);
      const allowed = canEditAuditEntry(user, existing, entry);
      if (!allowed.ok) return refuse(allowed);
      // The new wording must be real text of a sane size (the screen sends the whole comment, system line included).
      if (
        typeof body.entryId !== "string" ||
        typeof body.newComment !== "string" ||
        !body.newComment.trim() ||
        body.newComment.length > 10_000
      ) {
        return NextResponse.json({ message: "A comment of 1 to 10,000 characters is required." }, { status: 400 });
      }
      await editAuditComment(body.entryId, body.newComment);
      return NextResponse.json(withoutPrivateFields(await getIncidentById(id)));
    }

    const allowed = canUpdateIncident(user, existing, body);
    if (!allowed.ok) return refuse(allowed);

    // A referral to Telecom, or the first action on a New incident (lib/incident-flow.ts).
    const normalizedBody = normalizeUpdateBody(existing.status, body);

    const updatedIncident = await updateIncident(id, normalizedBody, user);
    return NextResponse.json(withoutPrivateFields(updatedIncident));
  } catch (error) {
    console.error(`Failed to update incident ${id}:`, error);
    return NextResponse.json({ message: "Failed to update incident" }, { status: 500 });
  }
}
