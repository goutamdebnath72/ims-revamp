// app/api/incidents/[id]/images/[imageId]/route.ts
//
// GET /api/incidents/<id>/images/<imageId>   the picture itself (a JPEG), for the administrator, the super administrator and the person the incident concerns (lib/incident-access.ts canViewImages); anybody else gets "not found".
// Like every picture of the apps it is answered to a page that shows it, not to a browser asked to open it on its own (dsp-shared pictureGuard: no address typed, no "Open image in new tab"), and no cache keeps it.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { pictureRouteAllowed, refusePicture } from "dsp-shared/pictureGuard";
import { authOptions } from "@/lib/auth";
import { getIncidentOwners } from "@/lib/incident-repo";
import { canViewImages } from "@/lib/incident-access";
import { getImage } from "@/lib/incidentImageRepo";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; imageId: string }> }) {
  const { id, imageId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!pictureRouteAllowed(request.headers)) return refusePicture();
  try {
    const seen = canViewImages(session.user, await getIncidentOwners(id));
    if (!seen.ok) return NextResponse.json({ message: seen.message }, { status: seen.status });
    const picture = await getImage(id, imageId);
    if (!picture) return NextResponse.json({ message: "Picture not found" }, { status: 404 });
    return new Response(new Uint8Array(picture.bytes), {
      headers: { "Content-Type": picture.mimeType, "Content-Length": String(picture.bytes.length), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
    });
  } catch (error) {
    console.error(`Failed to read picture ${imageId} of incident ${id}:`, error);
    return NextResponse.json({ message: "Failed to fetch the picture" }, { status: 500 });
  }
}
