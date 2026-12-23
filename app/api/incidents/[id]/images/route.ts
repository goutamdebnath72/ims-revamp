// app/api/incidents/[id]/images/route.ts
//
// GET  /api/incidents/<id>/images   the list of the pictures attached to the incident (no bytes): { images: [{ id, fileName, width, height, byteSize, createdAt }] }. Only the administrator, the super administrator and the person the incident concerns (lib/incident-access.ts canViewImages); anybody else gets "not found".
// POST /api/incidents/<id>/images   ONE picture, as the raw body of the request (Content-Type image/jpeg, the name in the X-File-Name header, URL-encoded). The Raise page sends each picture on its own, right after the incident is created.
//   Accepted only when: the signed-in person raised the incident, it was raised in the last 30 minutes, it has fewer than 3 pictures, and the bytes are really a JPEG of at most 1.5 MB (judged by their first bytes: lib/incident-images.ts). The request must come from this site's own pages, and one person may add at most 30 in 10 minutes.
// The picture itself is answered by ./[imageId]/route.ts.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { sameOrigin } from "dsp-shared/sameOrigin";
import { createLimiter, retryHeaders } from "dsp-shared/rateLimit";
import { authOptions } from "@/lib/auth";
import { getIncidentById, getIncidentOwners } from "@/lib/incident-repo";
import { canAddImages, canViewImages } from "@/lib/incident-access";
import { cleanFileName, jpegInfo, MAX_IMAGE_BYTES, uploadProblem } from "@/lib/incident-images";
import { addImage, countImages, listImages } from "@/lib/incidentImageRepo";

export const dynamic = "force-dynamic";

const addLimit = createLimiter({ max: 30, windowMs: 10 * 60_000 });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  try {
    const seen = canViewImages(session.user, await getIncidentOwners(id)); // only who it belongs to: the whole incident is not needed to answer this
    if (!seen.ok) return NextResponse.json({ message: seen.message }, { status: seen.status });
    return NextResponse.json({ images: await listImages(id) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error(`Failed to list the pictures of incident ${id}:`, error);
    return NextResponse.json({ message: "Failed to fetch the pictures" }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!sameOrigin(request.headers.get("origin"), request.headers.get("host"))) return NextResponse.json({ message: "Not allowed." }, { status: 403 });
  const turn = addLimit.take(String(session.user.ticketNo || session.user.id));
  if (!turn.ok) return NextResponse.json({ message: "Too many pictures in a short time. Please wait a little." }, { status: 429, headers: retryHeaders(turn) });

  try {
    const incident = await getIncidentById(id);
    const allowed = canAddImages(session.user, incident);
    if (!allowed.ok) return NextResponse.json({ message: allowed.message }, { status: allowed.status });

    // refuse a body that says it is too big before reading it
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_IMAGE_BYTES) return NextResponse.json({ message: "The picture is too large." }, { status: 413 });
    const bytes = new Uint8Array(await request.arrayBuffer());
    const info = jpegInfo(bytes);
    if (!info) return NextResponse.json({ message: "Only a JPEG picture of at most 1.5 MB can be added." }, { status: 400 });

    const raisedAt = incident ? new Date(incident.reportedOn).getTime() : 0;
    const problem = uploadProblem({ raisedIt: true, kept: await countImages(id), ageMs: Date.now() - raisedAt });
    if (problem) return NextResponse.json({ message: problem }, { status: 409 });

    const imageId = await addImage(id, { fileName: cleanFileName(request.headers.get("x-file-name")), width: info.width, height: info.height, bytes });
    return NextResponse.json({ id: imageId }, { status: 201 });
  } catch (error) {
    console.error(`Failed to add a picture to incident ${id}:`, error);
    return NextResponse.json({ message: "The picture could not be saved." }, { status: 500 });
  }
}
