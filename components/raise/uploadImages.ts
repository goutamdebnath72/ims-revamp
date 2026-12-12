// components/raise/uploadImages.ts
//
// Sends the pictures chosen on the Raise page (components/raise/ImageAttachments.tsx) to the incident that was just created, one request each (app/api/incidents/[id]/images). Never throws: it answers how many could not be saved and, for the first failure, the server's own words,
// so the page can say "your incident is raised, but 1 picture could not be attached" instead of failing the incident.
import type { PreparedImage } from "./types";

export async function uploadImages(incidentId: string, images: readonly PreparedImage[]): Promise<{ failed: number; reason: string }> {
  let failed = 0;
  let reason = "";
  for (const img of images) {
    try {
      const res = await fetch(`/api/incidents/${encodeURIComponent(incidentId)}/images`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "image/jpeg", "X-File-Name": encodeURIComponent(img.name) },
        body: img.blob,
      });
      if (!res.ok) {
        failed++;
        if (!reason) reason = ((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? "";
      }
    } catch {
      failed++;
      if (!reason) reason = "The connection failed.";
    }
  }
  return { failed, reason };
}
