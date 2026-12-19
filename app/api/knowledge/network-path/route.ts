// GET /api/knowledge/network-path?part=path|liu|user|far|sfp|forms
// The six drawings of the network knowledge window (lib/network-path-diagram.ts) for an admin or sup-admin only (my rule, 2026-12-19: a drawing of the plant network is for the support team to learn from, so it is not an open file in public/).
// Anyone else, signed in or not, gets 404, as if there were no such page.
// The picture is also refused when it is OPENED on its own (the address typed, "Open image in new tab", a frame): a page shows it as a picture and nothing else can save it from here. Nothing is kept by the browser (no-store). Screenshots: the window and the enlarged view hide it (dsp-shared captureShield).

import { NextResponse } from "next/server";
import { pictureRouteAllowed, refusePicture } from "dsp-shared/pictureGuard";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { USER_ROLES } from "@/lib/constants";
import { NETWORK_PICTURE_SVG } from "@/lib/network-path-diagram";
import { isNetworkPart } from "@/lib/network-path-knowledge";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!pictureRouteAllowed(request.headers)) return refusePicture();
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;
  if (role !== USER_ROLES.ADMIN && role !== USER_ROLES.SYS_ADMIN) return new NextResponse("Not found", { status: 404 });
  const part = new URL(request.url).searchParams.get("part");
  if (part !== null && !isNetworkPart(part)) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(NETWORK_PICTURE_SVG[part ?? "path"], {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
