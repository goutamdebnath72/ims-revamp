// app/tick-preview/page.tsx
// My look-at-it page (my request, 2026-12-26): the back of the round sign-in card kept on screen without signing in, and the same tick enlarged, so that its shape can be checked closely.
// It exists only while developing: on the live site this address answers "not found".
import { notFound } from "next/navigation";
import TickPreview from "./TickPreview";

export default function TickPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TickPreview />;
}
