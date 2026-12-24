// app/api/avatar/route.ts
//
// THE PICTURE OF THE SIGNED-IN PERSON, the same one the intranet and ESS show (one row of ess.profile_photo; all the work is dsp-shared/profilePictureRoute, written once for the three apps).
// GET: the picture of the signed-in employee, nobody else's: the ticket comes from the session, never from the address. No picture gives 404 (the menu then shows the human icon).
// POST (multipart, one "file") and DELETE: put / replace / remove it. A JPEG, PNG or WebP of at most 200 KB, judged by its first bytes; refused for another site and past ten a minute.
// What is IMS's own here is only WHO is signed in and how to reach the database. A vendor's shared sign-in (network.amc, biometric.amc ...) is not a person: it has no picture.
// The table is read and written by IMS's own database sign-in only after sql/22_ess_profile_photo_shared.sql (in ESS's sql folder) has been run once, by hand; until then the menu simply shows no picture and cannot set one.

import { getServerSession } from "next-auth";
import { isOutsideAccount } from "dsp-shared/outsideAccounts";
import { createPictureRoute } from "dsp-shared/profilePictureRoute";
import { authOptions } from "@/lib/auth";
import { getDataSource } from "@/lib/db";

export const dynamic = "force-dynamic";

const handlers = createPictureRoute({
  whoAmI: async () => {
    const user = (await getServerSession(authOptions))?.user;
    const ticket = typeof user?.ticketNo === "string" ? user.ticketNo.trim() : "";
    if (!user || !ticket || isOutsideAccount({ ticketNo: ticket, role: user.role })) return null;
    return { ticket };
  },
  query: async () => {
    const { dataSource } = await getDataSource();
    return (sql, params) => dataSource.query(sql, params);
  },
});

export const GET = handlers.GET;
export const POST = handlers.POST;
export const DELETE = handlers.DELETE;
