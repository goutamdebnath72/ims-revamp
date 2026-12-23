// lib/nav-warm.ts
// WHAT A SIDEBAR ITEM FETCHES AHEAD when the pointer comes to it (lib/warm-on-intent.ts). Only the pages that start with a request of their own are listed; the others have their code fetched ahead by the sidebar already (components/AppLayout.tsx).
import { warmPaxCheck } from "@/components/pax/paxCheckStore";
import { intentProps } from "./warm-on-intent";

const WARM: Readonly<Record<string, () => void>> = { "/pax-check": warmPaxCheck };

/** Props for the sidebar item that goes to `href`. */
export const navIntent = (href: string) => intentProps(() => WARM[href]?.());
