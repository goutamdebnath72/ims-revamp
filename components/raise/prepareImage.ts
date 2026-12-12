// components/raise/prepareImage.ts
//
// Shrinks a picture the person chose into the JPEG that is kept with the incident (rules and limits: lib/incident-images.ts): its longer side at most MAX_SIDE pixels, drawn on white (a PNG's see-through parts), JPEG quality 0.82, and smaller again if it still weighs more than the limit.
// Drawing it afresh also drops everything hidden in the original (the camera's GPS place, the model, the time). Browser only (needs a canvas). Throws an Error whose message is fit to show the person.
import { fitWithin, JPEG_QUALITY, MAX_IMAGE_BYTES, MAX_SIDE } from "@/lib/incident-images";
import type { PreparedImage } from "./types";

const toBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" is not a picture.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" could not be read. Please choose a JPEG, PNG or WebP picture (a phone's HEIC photo must be shared as JPEG).`);
  }
  try {
    let side = MAX_SIDE;
    let quality = JPEG_QUALITY;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { width, height } = fitWithin(bitmap.width, bitmap.height, side);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("This browser cannot prepare pictures.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      const blob = await toBlob(canvas, quality);
      if (!blob) throw new Error(`"${file.name}" could not be prepared.`);
      if (blob.size <= MAX_IMAGE_BYTES) {
        const name = `${file.name.replace(/\.[^.]*$/, "").slice(0, 90) || "picture"}.jpg`;
        return { key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, blob, url: URL.createObjectURL(blob), width, height };
      }
      side = Math.round(side * 0.75);
      quality = Math.max(0.6, quality - 0.08);
    }
    throw new Error(`"${file.name}" is too large even after shrinking. Please choose a smaller picture.`);
  } finally {
    bitmap.close();
  }
}
