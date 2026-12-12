"use client";

// components/incident/details/IncidentImages.tsx
//
// THE PICTURES THE PERSON ATTACHED when raising the incident (optional; rules: lib/incident-images.ts), for the administrator, the super administrator and the person it concerns (the route answers nobody else: app/api/incidents/[id]/images).
//   useIncidentImages(id, enabled)  the list (without bytes); empty while loading, when there are none, when the person may not see them, or when the table is not there yet
//   <IncidentImageGrid />           the thumbnails; a click enlarges one in the shared PictureModal, with left / right arrows through the series
// The pictures are guarded like every picture of the apps (dsp-shared ImageGuard: no right-click menu, no drag, not printed; the route answers only a page that shows them).
import * as React from "react";
import useSWR from "swr";
import { PictureModal } from "dsp-shared/PictureModal";
import { jsonFetcher } from "@/lib/fetcher";
import { sizeText } from "@/lib/incident-images";
import type { IncidentImageMeta } from "@/lib/incidentImageRepo";

export type { IncidentImageMeta };

export function useIncidentImages(incidentId: string, enabled: boolean): IncidentImageMeta[] {
  const { data } = useSWR<{ images: IncidentImageMeta[] }>(enabled ? `/api/incidents/${encodeURIComponent(incidentId)}/images` : null, jsonFetcher, { revalidateOnFocus: false, shouldRetryOnError: false });
  return data?.images ?? [];
}

export function IncidentImageGrid({ incidentId, images }: { incidentId: string; images: IncidentImageMeta[] }) {
  const [at, setAt] = React.useState<number | null>(null);
  const src = (i: IncidentImageMeta) => `/api/incidents/${encodeURIComponent(incidentId)}/images/${encodeURIComponent(i.id)}`;
  const open = at === null ? null : images[at];
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
        {images.map((img, n) => (
          <li key={img.id} className="overflow-hidden rounded-xl border border-line bg-white/70 dark:bg-white/[0.04]">
            <button type="button" onClick={() => setAt(n)} aria-label={`Enlarge ${img.fileName}`} data-photo className="block aspect-[4/3] w-full cursor-zoom-in">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(img)} alt={img.fileName} loading="lazy" className="h-full w-full object-cover" />
            </button>
            <p className="truncate px-2 py-1 text-[0.6875rem] font-medium text-ink-soft" title={img.fileName}>{img.fileName} · {sizeText(img.byteSize)}</p>
          </li>
        ))}
      </ul>

      <PictureModal
        open={open !== null}
        onOpenChange={(o) => !o && setAt(null)}
        width={open?.width ?? 4}
        height={open?.height ?? 3}
        title={open?.fileName}
        series={at === null ? undefined : { index: at, count: images.length, onPrev: () => setAt((i) => (i === null ? i : Math.max(0, i - 1))), onNext: () => setAt((i) => (i === null ? i : Math.min(images.length - 1, i + 1))) }}
      >
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src(open)} alt={open.fileName} className="h-full w-full object-contain" />
        )}
      </PictureModal>
    </>
  );
}
