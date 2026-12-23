// components/incident/dialogs/lazyIncidentDialogs.ts
// THE INCIDENT PAGE'S DIALOGS ARE DOWNLOADED WHEN THEY ARE NEEDED (my rule, 2026-12-22: seven dialogs, with the two password-reset ones, the resolution form and the referral lists, are code the page does not need to show the incident). The page draws <IncidentDialogs open={…} />
// exactly as before; this is the same one factory as the Raise page's guides (components/raise/shared/lazyModal.tsx): nothing is drawn or loaded until the first dialog is opened, the code is fetched quietly when the browser is idle, and after the first opening the dialogs stay mounted.
import { lazyModal } from "@/components/raise/shared/lazyModal";
import type { IncidentDialogsProps } from "./IncidentDialogs";

export type { OpenDialog } from "./IncidentDialogs";
export const IncidentDialogs = lazyModal<IncidentDialogsProps>(() => import("./IncidentDialogs").then((m) => m.IncidentDialogs));
