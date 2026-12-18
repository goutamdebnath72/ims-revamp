// app/api/incidents/[id]/route.ts
//
// GET   /api/incidents/<id>   one incident with its audit trail.
// PATCH /api/incidents/<id>   an action on it (comment, status, type, priority, referral, unlock, or the edit of an audit comment).
// Until 2026-12-02 these asked only "is somebody signed in?" (the GET not even that), so any employee who knew an incident number could read or change it. Now both go through lib/incident-access.ts, the rules the screens already follow:
// the people who may see an incident, and the changes each of them may make. A person who may not see an incident gets "not found", as if it did not exist. Guarded by lib/incident-access.test.mjs and lib/api-guard.test.mjs.

import { NextResponse } from "next/server";
import { getIncidentById, updateIncident, editAuditComment, withdrawReport, withDesignations } from "@/lib/incident-repo";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { AUDIT_ACTIONS, TEAMS } from "@/lib/constants";
import { spAdminReferralComment } from "@/lib/sp-admin-referral";
import { normalizeUpdateBody, type UpdateBodyInput } from "@/lib/incident-flow";
import { canViewIncident, canUpdateIncident, canEditAuditEntry, isRequestorOf, type AccessResult } from "@/lib/incident-access";
import { keptFor, withoutPrivateFields } from "@/lib/public-people";
import { updateProblem } from "@/lib/incident-update-rules";
import { remarkProblem } from "@/lib/remark-review";
import { adminRecordComment, tidyFound, type AdminRecord } from "@/lib/troubleshooting";
import { canCorrectReport, filedReportOf, firstReplyProblem, reportAction, reportComment, statusAfterReport, tidy, type ReportInput } from "@/lib/field-report";
import { FirstReplyRefused } from "@/lib/first-reply-race";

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
    return NextResponse.json(withoutPrivateFields(await withDesignations(incident), keptFor(session.user)));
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
      return NextResponse.json(withoutPrivateFields(await withDesignations(await getIncidentById(id)), keptFor(session.user)));
    }

    // The Network / Biometric team takes back the report it filed, once (lib/field-report.ts canCorrectReport): the old report is deleted at once (its words are erased) and the form opens for the new one.
    if (body.correctReport === true) {
      const seen = canViewIncident(user, existing);
      if (!seen.ok) return refuse(seen);
      const filed = filedReportOf(existing.auditTrail, user.name);
      if (!filed || !canCorrectReport(user.role, existing.status, existing.auditTrail, user.name)) {
        return NextResponse.json({ message: "This report cannot be corrected: it can be corrected once, before the incident is resolved." }, { status: 403 });
      }
      await withdrawReport(String(filed.id));
      return NextResponse.json(withoutPrivateFields(await withDesignations(await getIncidentById(id)), keptFor(session.user)));
    }

    const allowed = canUpdateIncident(user, existing, body);
    if (!allowed.ok) return refuse(allowed);

    // One report per round from the Network / Biometric team: once it is filed the form is locked, and only the one correction above opens it again.
    if (body.report && (user.role === "network_amc" || user.role === "biometric_amc") && filedReportOf(existing.auditTrail, user.name)) {
      return NextResponse.json({ message: "You have already filed your report. You can correct it once, with the Correct my report button." }, { status: 409 });
    }

    // What may be written (lib/incident-update-rules.ts): the report, the admin's first reply, "Resolved" only after a report, no bare "solved".
    // Only the person who raised the incident rates it (the stars): an admin's step carries none.
    if (user.role === "admin" || user.role === "sys_admin") delete body.rating;
    // Only an admin's reply can be a first reply, and then it must say what the form asks (the server does not trust the screen).
    const isAdminUser = user.role === "admin" || user.role === "sys_admin";
    if (!isAdminUser) delete body.firstReply;
    if (body.firstReply === true) {
      const bad = firstReplyProblem(typeof body.comment === "string" ? body.comment : "");
      if (bad) return NextResponse.json({ message: bad }, { status: 422 });
    }
    const wording = updateProblem({ role: user.role, status: existing.status, trail: existing.auditTrail, body, asRequestor: isRequestorOf(user, existing), incident: existing });
    if (wording) return NextResponse.json({ message: wording }, { status: 422 });

    // The AI second opinion on the free-text remarks (lib/remark-review.ts): a vague cause, solution, reason or finding is refused with what to add. Off (no key) or unavailable: the plain rules above have decided.
    {
      const type = existing.incidentType?.name;
      const parts: { kind: "cause" | "solution" | "not_solved_reason" | "admin_found"; text: string }[] = [];
      const r = body.report as Partial<ReportInput> | undefined;
      if (r) parts.push({ kind: "cause", text: String(r.issueFound ?? "") }, { kind: r.outcome === "solved" ? "solution" : "not_solved_reason", text: String(r.details ?? "") });
      const t = body.troubleshooting as Partial<AdminRecord> | undefined;
      if (t) parts.push({ kind: "admin_found", text: String(t.found ?? "") });
      const vague = parts.length > 0 ? await remarkProblem(parts, type) : null;
      if (vague) return NextResponse.json({ message: vague }, { status: 422 });
    }

    // The admin's phone troubleshooting and the referral to a vendor are their own audit entries, written by us from the fields (lib/troubleshooting.ts).
    if (body.troubleshooting) {
      const t = body.troubleshooting as AdminRecord;
      const rec: AdminRecord = { contactName: String(t.contactName ?? ""), contactPhone: String(t.contactPhone ?? ""), checks: Array.isArray(t.checks) ? t.checks : [], found: tidyFound(String(t.found ?? "")) };
      const saved = await updateIncident(id, { action: AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING, comment: adminRecordComment(rec, existing.incidentType?.name) }, user);
      return NextResponse.json(withoutPrivateFields(await withDesignations(saved), keptFor(session.user)));
    }
    if (body.referToVendor) {
      const to = body.referToVendor === "biometric_vendor" ? "Biometric Team" : "Network Team";
      const note = typeof body.comment === "string" && body.comment.trim() ? `\n\n---\n${body.comment.trim()}` : "";
      const saved = await updateIncident(id, { action: AUDIT_ACTIONS.REFERRED_TO_VENDOR, comment: `Referred to the ${to}.${note}` }, user);
      return NextResponse.json(withoutPrivateFields(await withDesignations(saved), keptFor(session.user)));
    }

    // The admin hands a general incident to the SP Admin (lib/sp-admin-referral.ts): one audit entry with the reason, and the team becomes "SP Admin"; the status stays Processed.
    if (body.referToSpAdmin) {
      const saved = await updateIncident(id, { action: AUDIT_ACTIONS.REFERRED_TO_SP_ADMIN, assignedTeam: TEAMS.SP_ADMIN, comment: spAdminReferralComment(typeof body.comment === "string" ? body.comment : "") }, user);
      return NextResponse.json(withoutPrivateFields(await withDesignations(saved), keptFor(session.user)));
    }

    // A report is its own audit entry (written by us, from the three fields); Telecom and ETL hand the incident back to C&IT with it. An admin resolving sends his report along with the step: the report is written first, then the resolution.
    if (body.report) {
      const r = body.report as ReportInput;
      const input: ReportInput = { issueFound: tidy(String(r.issueFound ?? "")), outcome: r.outcome, details: tidy(String(r.details ?? "")) };
      let saved = await updateIncident(id, { action: reportAction(input.outcome), comment: reportComment(input), status: statusAfterReport(user.role) }, user);
      if (body.status) {
        const { report: _sent, ...rest } = body;
        void _sent;
        saved = await updateIncident(id, normalizeUpdateBody(saved?.status ?? existing.status, rest), user);
      }
      return NextResponse.json(withoutPrivateFields(await withDesignations(saved), keptFor(session.user)));
    }

    // A referral to Telecom, or the first action on a New incident (lib/incident-flow.ts).
    const normalizedBody = normalizeUpdateBody(existing.status, body);

    const updatedIncident = await updateIncident(id, normalizedBody, user);
    return NextResponse.json(withoutPrivateFields(await withDesignations(updatedIncident), keptFor(session.user)));
  } catch (error) {
    // Somebody more senior (or equal, and earlier) already sent the first reply: not an error of the server (lib/first-reply-race.ts).
    if (error instanceof FirstReplyRefused) return NextResponse.json({ message: error.message }, { status: 409 });
    console.error(`Failed to update incident ${id}:`, error);
    return NextResponse.json({ message: "Failed to update incident" }, { status: 500 });
  }
}
