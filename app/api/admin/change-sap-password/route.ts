import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { findUserBySailPNo, createAuditLog, findIncidentSummaryById } from "@/lib/imsRepoTypeorm";
import { verifyAdminPassword } from "@/lib/adminReauth";
import { parseDescription, parseSapAccount } from "@/lib/raise-journey";
import { askedGroupAction, groupResetComment, singleResetComment } from "@/lib/sap-reset";

export async function POST(request: Request) {
  // 1. Get the current admin's session
  const session = await getServerSession(authOptions);
  if (
    !session?.user ||
    (session.user.role !== "admin" && session.user.role !== "sys_admin")
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const adminUser = session.user;

  try {
    const { adminPassword, targetSailPNo, incidentId } = (await request.json()) as {
      adminPassword?: string;
      targetSailPNo?: string;
      incidentId?: string;
    };

    // 2. Validate input (the person's P/No is needed for a single user only; a group's ID is read from the incident below)
    if (!adminPassword || !incidentId) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // 3. Re-authenticate the admin performing the action (with the intranet password, as at sign-in: lib/adminReauth.ts)
    const passwordMatch = await verifyAdminPassword(adminUser.ticketNo, adminPassword);
    if (!passwordMatch) {
      return NextResponse.json({ error: "Admin authentication failed." }, { status: 403 });
    }

    // 3a. A resolved or closed incident takes no more work: when the person has closed it first, the admin's job is dropped
    const incident = await findIncidentSummaryById(incidentId);
    if (!incident) return NextResponse.json({ error: "Incident not found." }, { status: 404 });
    if (incident.status === "Resolved" || incident.status === "Closed") {
      return NextResponse.json({ error: "Action failed: This incident has already been resolved or closed." }, { status: 409 });
    }

    // 4. What kind of account this is comes from the incident itself (what the person entered when raising), never from the request: a group user's ID is read from the stored line (lib/sap-reset.ts)
    const account = parseSapAccount(parseDescription(incident.description).sapAccount);
    let comment: string;
    let doneFor: string;
    if (account.mode === "group") {
      if (!account.loginId) return NextResponse.json({ error: "This incident has no group SAP ID recorded." }, { status: 422 });
      // what to do is the person's own choice, made when raising: nobody changes it here (a changed mind is a fresh incident)
      comment = groupResetComment({ loginId: account.loginId, action: askedGroupAction(account) });
      doneFor = `the group SAP ID ${account.loginId}`;
    } else {
      if (!targetSailPNo) return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
      // Find the target user by SAIL P/No
      const targetUser = await findUserBySailPNo(targetSailPNo);
      if (!targetUser) {
        return NextResponse.json(
          { error: `Employee with SAIL P/No ${targetSailPNo} not found.` },
          { status: 404 }
        );
      }
      comment = singleResetComment({ name: targetUser.name, sailPNo: targetUser.sailPNo ?? targetSailPNo });
      doneFor = targetUser.name;
    }

    // 5. Create the audit trail entry for this action (SAP is not connected: the admin did the work in SAP, this records it)
    await createAuditLog({
      incidentId,
      author: adminUser.name,
      action: "SAP Password Reset",
      comment,
    });

    // 6. Return success
    return NextResponse.json({
      message: `SAP Password successfully reset for ${doneFor}`,
    });
  } catch (error) {
    console.error("Error in /api/admin/change-sap-password:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}
