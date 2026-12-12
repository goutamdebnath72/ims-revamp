"use client";

// components/raise/ImageAttachments.tsx
//
// THE OPTIONAL "ADD PICTURES" BOX of the Raise page (the owner, 2026-12-11): a person may attach up to 3 pictures (a photo of the screen, of an error message) for the administrator and the super administrator. Nothing here is required.
// The rules are lib/incident-images.ts; each chosen picture is shrunk to a JPEG here in the browser (prepareImage.ts) and held in memory until the incident is submitted, when the page sends them one by one (app/(main)/raise/page.tsx).
// A picture can be chosen with the button or dropped on the box; a thumbnail opens enlarged (dsp-shared PictureModal) and has a cross to take it away.
import * as React from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { PictureModal } from "dsp-shared/PictureModal";
import { cn } from "dsp-shared/cn";
import { ACCEPT_TYPES, MAX_IMAGES, sizeText } from "@/lib/incident-images";
import { prepareImage } from "./prepareImage";
import type { PreparedImage } from "./types";

export interface ImageAttachmentsProps {
  images: PreparedImage[];
  onChange: (next: PreparedImage[]) => void;
  disabled?: boolean;
}

export function ImageAttachments({ images, onChange, disabled }: ImageAttachmentsProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState("");
  const [dragging, setDragging] = React.useState(false);
  const [open, setOpen] = React.useState<PreparedImage | null>(null);
  const room = MAX_IMAGES - images.length;

  // the latest list, for the code that runs after a slow shrinking
  const latest = React.useRef(images);
  latest.current = images;
  // the thumbnails' object URLs are given back when the box goes
  React.useEffect(() => () => latest.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const add = async (files: File[]) => {
    if (!files.length || busy) return;
    setProblem("");
    const chosen = files.slice(0, room);
    const skipped = files.length - chosen.length;
    setBusy(true);
    const made: PreparedImage[] = [];
    const failed: string[] = [];
    for (const f of chosen) {
      try {
        made.push(await prepareImage(f));
      } catch (e) {
        failed.push(e instanceof Error ? e.message : "A picture could not be prepared.");
      }
    }
    setBusy(false);
    if (made.length) onChange([...latest.current, ...made]);
    const notes = [...failed];
    if (skipped > 0) notes.push(`Only ${MAX_IMAGES} pictures can be attached; ${skipped} not added.`);
    setProblem(notes.join(" "));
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

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_TYPES}
        multiple
        hidden
        disabled={disabled}
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => {
          if (disabled || room <= 0) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && room > 0) void add(Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/")));
        }}
        className={cn(
          "rounded-2xl border border-dashed p-3.5 transition",
          dragging ? "border-primary-500 bg-primary-500/10" : "border-sky-500/35 bg-white/55 dark:border-sky-400/30 dark:bg-white/[0.03]",
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={disabled || busy || room <= 0}
            onClick={() => inputRef.current?.click()}
            className="press inline-flex cursor-pointer items-center gap-2 rounded-xl border border-primary-500/45 bg-primary-500/10 px-3.5 py-2 text-[0.8125rem] font-bold text-ink transition hover:bg-primary-500/18 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <ImagePlus className="size-4 text-primary-600 dark:text-sky-300" aria-hidden />}
            {busy ? "Preparing…" : images.length ? "Add more" : "Add pictures"}
          </button>
          <p className="min-w-0 flex-1 text-[0.75rem] leading-snug text-ink-soft">
            A photo of the screen or the error message helps. Up to {MAX_IMAGES} pictures; only the C&amp;IT administrators can see them.
          </p>
        </div>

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
