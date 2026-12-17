import * as React from "react";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import {
  findImsUser,
  findIncidentSummaryById,
  updateUserPassword,
  createAuditLog,
} from "@/lib/imsRepoTypeorm";
import bcrypt from "bcryptjs";
import { verifyAdminPassword } from "@/lib/adminReauth";
import { firstReplyBeforeReset } from "@/lib/quick-reset-server";
import { Resend } from "resend";
import PasswordResetNotification from "@/emails/PasswordResetNotification";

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
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { adminPassword, targetTicketNo, incidentId } = (await request.json()) as {
      adminPassword?: string;
      targetTicketNo?: string;
      incidentId?: string;
    };

    // 2. Validate input
    if (!adminPassword || !targetTicketNo || !incidentId) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // 3. Re-authenticate the admin performing the action (with the intranet password, as at sign-in: lib/adminReauth.ts)
    const passwordMatch = await verifyAdminPassword(adminUser.ticketNo, adminPassword);

    if (!passwordMatch) {
      return NextResponse.json({ error: "Admin authentication failed." }, { status: 403 });
    }

    // 4. Find the target user whose password will be reset
    const targetUser = await findImsUser(targetTicketNo);
    if (!targetUser) {
      return NextResponse.json(
        { error: `Employee with Ticket No ${targetTicketNo} not found.` },
        { status: 404 }
      );
    }

    // --- START: NEW VALIDATION STEP ---
    // 4a. Fetching the incident to check its status
    const incident = await findIncidentSummaryById(incidentId);

    if (!incident) {
      return NextResponse.json({ error: "Incident not found." }, { status: 404 });
    }

    // 4b. Checking if the incident is already resolved or closed
    if (incident.status === "Resolved" || incident.status === "Closed") {
      return NextResponse.json(
        {
          error: "Action failed: This incident has already been resolved or closed.",
        },
        { status: 409 } // 409 Conflict status
      );
    }
    // --- END: NEW VALIDATION STEP ---

    // 4c. A New incident: this reset is the admin's first reply too (lib/quick-reset.ts); a more senior admin's reply that is already there stops it
    const before = await firstReplyBeforeReset({ incidentId, kind: "ess", personName: targetUser.name, admin: adminUser });
    if (!before.ok) return NextResponse.json({ error: before.error }, { status: before.status });

    // 5. Hash the new default password and update the target user
    const newDefaultPassword = "dsp123";
    const hashedNewPassword = await bcrypt.hash(newDefaultPassword, 10);
    await updateUserPassword(targetUser.id, hashedNewPassword);

    const spacing = "&nbsp;&nbsp;&nbsp;";
    const comment = `ESS Password for user ${targetUser.name} (${targetUser.ticketNo}) was reset to the default value.\n**ID : ${targetUser.ticketNo} ;${spacing}Password : ${newDefaultPassword}**`;

    // 6. Create the audit trail entry for this action
    await createAuditLog({
      incidentId,
      author: adminUser.name,
      action: "Password Reset",
      comment,
    });

    // 7. Sends security notification email
    try {
      let recipientEmail: string | null = null;

      // Case 1: User is an Executive (Ticket No starts with '4')
      if (targetUser.ticketNo.startsWith("4")) {
        if (targetUser.emailIdNic && targetUser.emailIdNic.includes("@")) {
          recipientEmail = targetUser.emailIdNic;
        }
      }
      // Case 2: User is a Non-Executive
      else {
        if (targetUser.emailId && targetUser.emailId.includes("@")) {
          recipientEmail = targetUser.emailId;
        }
      }

      // Case 3: Only send the email if a valid recipient address was found
      if (recipientEmail && process.env.SENDER_EMAIL) {
        const { error } = await resend.emails.send({
          from: process.env.SENDER_EMAIL,
          to: recipientEmail,
          subject: `Security Alert: Your ESS Password Has Been Reset (Incident: ${incidentId})`,
          react: React.createElement(PasswordResetNotification, {
            userName: targetUser.name,
            incidentId,
            adminName: adminUser.name,
            contactPerson: process.env.SECURITY_CONTACT_NAME,
            contactMobile: process.env.SECURITY_CONTACT_MOBILE,
          }),
        });

        if (error) {
          throw new Error(error.message);
        }
      } else {
        console.log(
          `No valid email found for user ${targetUser.ticketNo}. Skipping notification.`
        );
      }
    } catch (emailError) {
      console.error("Failed to send notification email:", emailError);
    }

    // 8. Return success
    return NextResponse.json({
      message: `Password successfully changed for ${targetUser.name}`,
    });
  } catch (error) {
    console.error("Error in /api/admin/change-ess-password:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}
