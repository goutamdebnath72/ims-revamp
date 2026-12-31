// app/developers/[[...path]]/route.ts
//
// GET /developers and /developers/<file>: the developer reference of IMS (everything under developer-docs/, built by scripts/docs/build-api-docs.mjs, `npm run docs:api`), shown only to a signed-in EMPLOYEE.
// The one implementation (the sign-in check, the path guard, the file types, the off switch) lives in dsp-shared (developerDocsRoute.ts); this file only says how IMS tells who may read it: a signed-in session (getServerSession), and not one of the two vendors' shared sign-ins
// (dsp-shared/outsideAccounts): the reference lists every route and table of IMS and the way each is guarded, which is for the staff and not for a vendor (my rule, 2026-12-31).
import { getServerSession } from "next-auth/next";
import { createDeveloperDocsRoute } from "dsp-shared/developerDocsRoute";
import { isOutsideAccount } from "dsp-shared/outsideAccounts";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = createDeveloperDocsRoute({
  signedIn: async () => {
    const session = await getServerSession(authOptions);
    return !!session?.user && !isOutsideAccount(session.user);
  },
  brand: { badge: "IMS", from: "#34d399", to: "#6ee7b7", ink: "#04201a", backText: "Back to IMS", signInTo: "IMS" },
});
