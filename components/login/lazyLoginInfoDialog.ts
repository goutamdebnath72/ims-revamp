// components/login/lazyLoginInfoDialog.ts
//
// The sign-in page's two pop-ups as a lazy window (one factory for every pop-up: components/raise/shared/lazyModal.tsx). `open` is which one is open, or null.
import { lazyModal } from "@/components/raise/shared/lazyModal";

export type LoginTopic = "before" | "terms";

export interface LoginInfoDialogProps {
  open: LoginTopic | null;
  onOpenChange: (open: boolean) => void;
}

export const LoginInfoDialog = lazyModal<LoginInfoDialogProps>(() => import("./LoginInfoDialog").then((m) => m.LoginInfoDialog));
