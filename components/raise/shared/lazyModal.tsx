"use client";

// components/raise/shared/lazyModal.tsx
//
// A POP-UP WINDOW THAT IS DOWNLOADED ONLY WHEN IT IS FIRST OPENED (my rule, 2026-12-21: the Raise page code was heavy, and most people never open a guide). One factory for every guide window, so each is made the same way:
//   export const ChromeHistoryGuideModal = lazyModal<{ open: boolean; onOpenChange: (o: boolean) => void }>(() => import("./ChromeHistoryGuideModal").then((m) => m.ChromeHistoryGuideModal));
// The result takes exactly the props of the real window and is used the same way (<ChromeHistoryGuideModal open={…} onOpenChange={…} />). Until the first time `open` is true it draws nothing and loads nothing; after that it stays mounted, so closing and opening again is as quick as before.
// THE FIRST OPENING IS QUICK TOO (my request, 2026-12-21): while the check shows the (closed) window, the browser fetches the window's code and, when the window has pictures, the pictures (lib/warm-pictures.ts), as soon as it is idle. A guide with pictures says which they are
// with the second argument: lazyModal(load, (props) => import("./X").then((m) => m.xPictures(props))). `.preload()` fetches the code ahead by hand.

import * as React from "react";
import dynamic from "next/dynamic";
import { whenIdle, warmPicturesNow } from "@/lib/warm-pictures";

export interface LazyModalProps {
  /** true/false, or (the incident page's dialogs) "which one is open", empty when none: anything true counts as open */
  open: unknown;
}

export function lazyModal<P extends LazyModalProps>(load: () => Promise<React.ComponentType<P>>, pictures?: (props: P) => Promise<readonly string[]>) {
  const Inner = dynamic(load as () => Promise<React.ComponentType<Record<string, unknown>>>, { ssr: false });
  function LazyModal(props: P) {
    const [wasOpened, setWasOpened] = React.useState(Boolean(props.open));
    if (props.open && !wasOpened) setWasOpened(true);
    // what the pictures depend on (the version, the program) and not the functions, so the effect runs again only when the window shows other pictures
    const picturesKey = pictures ? JSON.stringify(props, (_k, v) => (typeof v === "function" ? undefined : v)) : "";
    const latest = React.useRef(props);
    latest.current = props;
    React.useEffect(() => {
      return whenIdle(() => {
        load().catch(() => {});
        pictures?.(latest.current).then(warmPicturesNow, () => {});
      });
    }, [picturesKey]);
    if (!wasOpened) return null;
    return <Inner {...(props as unknown as Record<string, unknown>)} />;
  }
  LazyModal.preload = () => void load().catch(() => {});
  return LazyModal;
}
