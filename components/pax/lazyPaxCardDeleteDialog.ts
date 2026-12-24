// components/pax/lazyPaxCardDeleteDialog.ts
//
// The delete question as a lazy window (one factory for every pop-up: components/raise/shared/lazyModal.tsx): its code is downloaded when it is first opened, and fetched ahead when the browser is idle.
import { lazyModal } from "@/components/raise/shared/lazyModal";
import type { PaxCardDeleteDialogProps } from "./PaxCardDeleteDialog";

export const PaxCardDeleteDialog = lazyModal<PaxCardDeleteDialogProps>(() => import("./PaxCardDeleteDialog").then((m) => m.PaxCardDeleteDialog));
