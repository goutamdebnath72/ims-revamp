"use client";

// components/raise/shared/lazyModal.tsx
//
// A POP-UP WINDOW THAT IS DOWNLOADED ONLY WHEN IT IS FIRST OPENED (my rule, 2026-12-21: the Raise page code was heavy, and most people never open a guide). One factory for every guide window, so each is made the same way:
//   export const ChromeHistoryGuideModal = lazyModal<{ open: boolean; onOpenChange: (o: boolean) => void }>(() => import("./ChromeHistoryGuideModal").then((m) => m.ChromeHistoryGuideModal));
// The result takes exactly the props of the real window and is used the same way (<ChromeHistoryGuideModal open={…} onOpenChange={…} />). Until the first time `open` is true it draws nothing and loads nothing; after that it stays mounted, so closing and opening again is as quick as before.
// `.preload()` fetches the code ahead (a check calls it when the browser is idle, so the first press is also quick).

import * as React from "react";
import dynamic from "next/dynamic";

export interface LazyModalProps {
  open: boolean;
}

export function lazyModal<P extends LazyModalProps>(load: () => Promise<React.ComponentType<P>>) {
  const Inner = dynamic(load as () => Promise<React.ComponentType<Record<string, unknown>>>, { ssr: false });
  function LazyModal(props: P) {
    const [wasOpened, setWasOpened] = React.useState(props.open);
    if (props.open && !wasOpened) setWasOpened(true);
    if (!wasOpened) return null;
    return <Inner {...(props as unknown as Record<string, unknown>)} />;
  }
  LazyModal.preload = () => void load().catch(() => {});
  return LazyModal;
}
