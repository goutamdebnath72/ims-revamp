"use client";

// components/raise/ImageAttachments.tsx
//
// THE OPTIONAL "ADD PICTURES" BOX of the Raise page (the owner, 2026-12-11): a person may attach up to 3 pictures (a photo of the screen, of an error message) for the administrator and the super administrator. Nothing here is required.
// The rules are lib/incident-images.ts; each chosen picture is shrunk to a JPEG here in the browser (prepareImage.ts) and held in memory until the incident is submitted, when the page sends them one by one (app/(main)/raise/page.tsx).
// A picture can be chosen or dropped on the shared upload pill (dsp-shared UploadPill, drawn from the upload animation video, my request 2026-12-28); a thumbnail opens enlarged (dsp-shared PictureModal) and has a cross to take it away.
import * as React from "react";
import { X } from "lucide-react";
import { PictureModal } from "dsp-shared/PictureModal";
import UploadPill from "dsp-shared/UploadPill";
import { ACCEPT_TYPES, MAX_IMAGES, sizeText } from "@/lib/incident-images";
import { prepareImage } from "./prepareImage";
import type { PreparedImage } from "./types";

export interface ImageAttachmentsProps {
  images: PreparedImage[];
  onChange: (next: PreparedImage[]) => void;
  disabled?: boolean;
}

export function ImageAttachments({ images, onChange, disabled }: ImageAttachmentsProps) {
  const busy = React.useRef(false);
  const [problem, setProblem] = React.useState("");
  const [open, setOpen] = React.useState<PreparedImage | null>(null);
  const room = MAX_IMAGES - images.length;

  // the latest list, for the code that runs after a slow shrinking
  const latest = React.useRef(images);
  latest.current = images;
  // the thumbnails' object URLs are given back when the box goes
  React.useEffect(() => () => latest.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  // the pill waits for this: it resolves when at least one picture was made (the tile then finishes the crossing), and throws when none could be, so the pill says so in red; the full reasons stay in the line under the box
  const add = async (files: File[], progress: (fraction: number) => void) => {
    if (busy.current) return;
    setProblem("");
    const pictures = files.filter((f) => f.type.startsWith("image/"));
    if (!pictures.length) {
      setProblem("Only pictures can be attached here.");
      throw new Error("Pictures only");
    }
    const chosen = pictures.slice(0, room);
    const skipped = pictures.length - chosen.length;
    busy.current = true;
    const made: PreparedImage[] = [];
    const failed: string[] = [];
    try {
      for (const [n, f] of chosen.entries()) {
        try {
          made.push(await prepareImage(f));
        } catch (e) {
          failed.push(e instanceof Error ? e.message : "A picture could not be prepared.");
        }
        progress((n + 1) / chosen.length);
      }
    } finally {
      busy.current = false;
    }
    if (made.length) onChange([...latest.current, ...made]);
    const notes = [...failed];
    if (skipped > 0) notes.push(`Only ${MAX_IMAGES} pictures can be attached; ${skipped} not added.`);
    setProblem(notes.join(" "));
    if (!made.length) throw new Error("Not added");
  };

  const remove = (key: string) => {
    const gone = images.find((i) => i.key === key);
    if (gone) URL.revokeObjectURL(gone.url);
    setProblem("");
    onChange(images.filter((i) => i.key !== key));
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          Pictures <span className="text-[0.75rem] font-medium text-ink-soft">(optional)</span>
        </p>
        <span className="text-[0.6875rem] font-medium text-ink-soft">{images.length} of {MAX_IMAGES}</span>
      </div>

      <div className="rounded-2xl border border-line bg-white/55 p-3.5 dark:bg-white/[0.03]">
        <UploadPill
          onFiles={add}
          accept={ACCEPT_TYPES}
          multiple
          disabled={disabled || room <= 0}
          idleLabel="Drop pictures here"
          overLabel="Release to add"
          doneLabel="Added"
          holdMs={1200}
          aria-label="Add pictures: drop them here or press to choose"
        />
        <p className="mt-2.5 text-center text-[0.75rem] leading-snug text-ink-soft">
          A photo of the screen or the error message helps. Up to {MAX_IMAGES} pictures; only the C&amp;IT administrators can see them.
        </p>

        {images.length > 0 && (
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2.5">
            {images.map((img) => (
              <li key={img.key} className="relative overflow-hidden rounded-xl border border-line bg-white/80 dark:bg-white/[0.04]">
                <button type="button" onClick={() => setOpen(img)} aria-label={`Enlarge ${img.name}`} data-photo className="block aspect-[4/3] w-full cursor-zoom-in">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.name} className="h-full w-full object-cover" />
                </button>
                <p className="truncate px-2 py-1 text-[0.6875rem] font-medium text-ink-soft" title={img.name}>{img.name} · {sizeText(img.blob.size)}</p>
                <button
                  type="button"
                  onClick={() => remove(img.key)}
                  aria-label={`Remove ${img.name}`}
                  className="press absolute right-1 top-1 grid size-6 cursor-pointer place-items-center rounded-full bg-slate-900/75 text-white transition hover:bg-rose-600"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {problem && <p role="alert" className="mt-1.5 text-[0.75rem] font-medium text-red-600 dark:text-red-400">{problem}</p>}

      <PictureModal open={open !== null} onOpenChange={(o) => !o && setOpen(null)} width={open?.width ?? 4} height={open?.height ?? 3} title={open?.name}>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={open.url} alt={open.name} className="h-full w-full object-contain" />
        )}
      </PictureModal>
    </div>
  );
}
