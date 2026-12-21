// components/raise/guide/lazyGuides.ts
//
// EVERY GUIDE WINDOW OF THE RAISE PAGE, as a window that is downloaded only when first opened (components/raise/shared/lazyModal.tsx). The checks import their guides from HERE, never from the window's own file, so no check carries the code of a guide
// that its user may never open. To add a guide: add a line here and use it like the real window.
import { lazyModal } from "@/components/raise/shared/lazyModal";
import type { ProxyGuideTab } from "@/components/raise/connectivity/WindowsProxyGuideModal";
import type * as React from "react";
import type { SapGuiVersion, SapPrereqAppId } from "@/lib/sap-gui";
import type { WindowsVersion } from "@/lib/windows-version";

type Basic = { open: boolean; onOpenChange: (open: boolean) => void };

export const WindowsProxyGuideModal = lazyModal<Basic & { initialTab?: ProxyGuideTab }>(() => import("@/components/raise/connectivity/WindowsProxyGuideModal").then((m) => m.WindowsProxyGuideModal));
export const LanLightsKnowledgeModal = lazyModal<React.ComponentProps<typeof import("@/components/raise/connectivity/LanLightsKnowledgeModal").LanLightsKnowledgeModal>>(() => import("@/components/raise/connectivity/LanLightsKnowledgeModal").then((m) => m.LanLightsKnowledgeModal));
export const OtpSpamGuideModal = lazyModal<Basic>(() => import("@/components/raise/biometric/OtpSpamGuideModal").then((m) => m.OtpSpamGuideModal));
export const ChromeHistoryGuideModal = lazyModal<Basic>(() => import("./ChromeHistoryGuideModal").then((m) => m.ChromeHistoryGuideModal));
export const ChromeUninstallGuideModal = lazyModal<Basic>(() => import("./ChromeUninstallGuideModal").then((m) => m.ChromeUninstallGuideModal));
export const SapFolderGuideModal = lazyModal<Basic>(() => import("./SapFolderGuideModal").then((m) => m.SapFolderGuideModal));
export const AppInstalledGuideModal = lazyModal<Basic & { app: SapPrereqAppId }>(() => import("./AppInstalledGuideModal").then((m) => m.AppInstalledGuideModal));
export const SapLogonCheckGuideModal = lazyModal<Basic & { version: SapGuiVersion }>(() => import("./SapLogonCheckGuideModal").then((m) => m.SapLogonCheckGuideModal));
export const SapLogonSettingsGuideModal = lazyModal<Basic & { version: "750" | "770" }>(() => import("./SapLogonSettingsGuideModal").then((m) => m.SapLogonSettingsGuideModal));
export const SapProgramsGuideModal = lazyModal<Basic & { os?: WindowsVersion }>(() => import("./SapProgramsGuideModal").then((m) => m.SapProgramsGuideModal));
export const GuidePdfModal = lazyModal<React.ComponentProps<typeof import("@/components/raise/sapgui/GuidePdfModal").GuidePdfModal>>(() => import("@/components/raise/sapgui/GuidePdfModal").then((m) => m.GuidePdfModal));
