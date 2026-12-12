// lib/incident-images.ts
//
// THE OPTIONAL PICTURES A PERSON ATTACHES WHEN RAISING AN INCIDENT (a photo of the screen, of the error message, of the fault), for the administrator and the super administrator. Pure: no screen, no database, so the browser and the server use the same rules and it is tested offline.
// Table: ims.incident_images (sql/postgres/12_incident_images.sql); the database side is lib/incidentImageRepo.ts; the routes are app/api/incidents/[id]/images; the pickers and the viewer are components/raise/ImageAttachments.tsx and components/incident/details/IncidentImages.tsx.
// How it works: the browser shrinks every picture to a JPEG of at most MAX_SIDE pixels on its longer side (a phone photo of several MB becomes a few hundred KB, and the shrinking also drops the camera's hidden data such as the GPS place), and sends each one on its own AFTER the
// incident exists (one request each stays far below any server body limit). The server accepts only what is really a JPEG (judged by its first bytes, never by the name or the type the browser claims), at most MAX_IMAGE_BYTES, at most MAX_IMAGES for an incident,
// only from the person who raised it and only in the first UPLOAD_WINDOW_MINUTES after it was raised. Who may SEE them: the administrator, the super administrator and the person it concerns (lib/incident-access.ts).

/** The most pictures one incident may carry. */
export const MAX_IMAGES = 3;
/** The most one stored picture may weigh (after the browser has shrunk it). */
export const MAX_IMAGE_BYTES = 1_500_000;
/** The longer side of a picture after the browser shrinks it, in pixels. */
export const MAX_SIDE = 1600;
/** The JPEG quality the browser shrinks to (0-1). */
export const JPEG_QUALITY = 0.82;
/** A picture can be added only this long after the incident was raised: the form adds them at once, nothing later. */
export const UPLOAD_WINDOW_MINUTES = 30;
/** What the file chooser offers. (A phone's HEIC photo is not read by the browser; the person is told to share it as JPEG.) */
export const ACCEPT_TYPES = "image/jpeg,image/png,image/webp";

export interface JpegInfo {
  width: number;
  height: number;
}

/** The size of a JPEG, or null when these bytes are not a JPEG, are too small to be a picture, or are over the limit. Read from the first start-of-frame marker. */
export function jpegInfo(b: Uint8Array): JpegInfo | null {
  if (b.length < 125 || b.length > MAX_IMAGE_BYTES) return null;
  if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const m = b[i + 1];
    if (m === 0xff) {
      i++;
      continue;
    }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const height = (b[i + 5] << 8) | b[i + 6];
      const width = (b[i + 7] << 8) | b[i + 8];
      return width > 0 && height > 0 ? { width, height } : null;
    }
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return null;
}

/** The size a picture is shrunk to: its longer side becomes `max` pixels (never enlarged), the shape is kept. */
export function fitWithin(width: number, height: number, max: number = MAX_SIDE): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** The name kept with a picture: no folders, no control characters, at most 100 characters, and always a name. */
export function cleanFileName(raw: unknown): string {
  let s = String(raw ?? "");
  try {
    s = decodeURIComponent(s);
  } catch {
    /* keep it as it came */
  }
  s = s.replace(/[\u0000-\u001f\u007f]/g, "").replace(/^.*[\\/]/, "").trim().slice(0, 100);
  return s || "picture.jpg";
}

/** Why a picture cannot be added now, or "" when it can. `ageMs` is how long ago the incident was raised; `kept` how many pictures it already has. */
export function uploadProblem(a: { raisedIt: boolean; kept: number; ageMs: number }): string {
  if (!a.raisedIt) return "Only the person who raised the incident can add pictures to it.";
  if (a.ageMs > UPLOAD_WINDOW_MINUTES * 60_000) return "Pictures can be added only just after the incident is raised.";
  if (a.kept >= MAX_IMAGES) return `An incident can carry at most ${MAX_IMAGES} pictures.`;
  return "";
}

/** "1.2 MB" / "340 KB", for the screens. */
export function sizeText(bytes: number): string {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;
}
