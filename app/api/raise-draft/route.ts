// app/api/raise-draft/route.ts
//
// Authenticated CRUD for server-persisted /raise incident drafts + optional
// single-use 20-minute Restart Pass issuance when a user saves before rebooting their PC.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { DateTime } from "luxon";
import { authOptions } from "@/lib/auth";
import {
  deleteRaiseDraft,
  getActiveRaiseDraft,
  upsertRaiseDraft,
} from "@/lib/raiseDraftRepo";
import {
  generateRestartJti,
  RESTART_PASS_COOKIE,
  RESTART_PASS_SECONDS,
  signRestartPass,
} from "@/lib/restartPass";

export const dynamic = "force-dynamic";

const MAX_DRAFT_BYTES = 32_768;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const draft = await getActiveRaiseDraft(session.user.id);
    if (!draft) {
      return NextResponse.json({ draft: null });
    }
    let snapshot: unknown = null;
    try {
      snapshot = JSON.parse(draft.payloadJson);
    } catch {
      snapshot = null;
    }
    if (!snapshot) {
      return NextResponse.json({ draft: null });
    }
    return NextResponse.json({
      draft: {
        snapshot,
        lastAnchor: draft.lastAnchor,
        updatedAt: draft.updatedAt,
        expiresAt: draft.expiresAt,
        resumable: draft.resumable,
      },
    });
  } catch (err) {
    console.error("Failed to read raise draft:", err);
    return NextResponse.json(
      { error: "Unable to read saved draft." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    snapshot?: unknown;
    lastAnchor?: string | null;
    issueRestartPass?: boolean;
  } | null = null;
  try {
    body = (await request.json()) as {
      snapshot?: unknown;
      lastAnchor?: string | null;
      issueRestartPass?: boolean;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body?.snapshot || typeof body.snapshot !== "object") {
    return NextResponse.json(
      { error: "Draft snapshot object is required." },
      { status: 400 }
    );
  }

  const payloadJson = JSON.stringify(body.snapshot);
  if (Buffer.byteLength(payloadJson, "utf8") > MAX_DRAFT_BYTES) {
    return NextResponse.json(
      { error: "Draft payload exceeds maximum allowed size." },
      { status: 413 }
    );
  }

  const issueRestartPass = body.issueRestartPass === true;
  const restartJti = issueRestartPass ? generateRestartJti() : undefined;
  const restartExpiresAt = issueRestartPass
    ? DateTime.utc().plus({ seconds: RESTART_PASS_SECONDS }).toJSDate()
    : undefined;

  try {
    const saved = await upsertRaiseDraft({
      userId: session.user.id,
      ticketNo: session.user.ticketNo || session.user.id,
      payloadJson,
      lastAnchor:
        typeof body.lastAnchor === "string" ? body.lastAnchor.slice(0, 120) : null,
      restartJti,
      restartExpiresAt,
    });

    const response = NextResponse.json({
      ok: true,
      updatedAt: saved.updatedAt,
      expiresAt: saved.expiresAt,
      restartPassIssued: issueRestartPass,
      resumable: saved.resumable,
    });

    if (issueRestartPass && restartJti) {
      const signed = signRestartPass({
        sub: session.user.id,
        jti: restartJti,
        exp: Date.now() + RESTART_PASS_SECONDS * 1000,
      });
      response.cookies.set(
        RESTART_PASS_COOKIE.name,
        signed,
        RESTART_PASS_COOKIE.options
      );
    }

    return response;
  } catch (err) {
    console.error("Failed to save raise draft:", err);
    return NextResponse.json(
      { error: "Unable to save draft." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await deleteRaiseDraft(session.user.id);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(RESTART_PASS_COOKIE.name, "", {
      ...RESTART_PASS_COOKIE.options,
      maxAge: 0,
    });
    return response;
  } catch (err) {
    console.error("Failed to clear raise draft:", err);
    return NextResponse.json(
      { error: "Unable to clear draft." },
      { status: 500 }
    );
  }
}
