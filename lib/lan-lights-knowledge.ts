// lib/lan-lights-knowledge.ts: what the two small lights on a PC's LAN port tell an admin. Knowledge only: I show it to admin and sup-admin in a modal (components/raise/connectivity/LanLightsKnowledgeModal.tsx), and the words live here once.

/** How one small light looks. */
export type LedState = "off" | "steady" | "blink";

export type LanLightsTone = "rose" | "amber" | "emerald" | "violet";

export interface LanLightsCase {
  id: "both-off" | "link-only" | "both-on" | "blink-only";
  tone: LanLightsTone;
  /** What the person at the PC sees. */
  seen: string;
  /** What the lights are telling me. */
  meaning: string;
  /** The usual reasons, most likely first. */
  causes: string[];
  /** What the admin should do next. */
  next: string;
  /** Top light is the activity light, bottom light is the link light (the usual pair). */
  top: LedState;
  bottom: LedState;
}

export const LAN_LIGHTS_CASES: readonly LanLightsCase[] = [
  {
    id: "both-off",
    tone: "rose",
    seen: "Both lights are off",
    meaning: "There is no link. The PC and the switch cannot see each other. This is a physical fault.",
    causes: [
      "The cable is cut, loose or badly crimped",
      "The patch cord at the switch end is missing, or the wall socket is not patched",
      "The switch port is dead, or the switch has no power",
      "The network card is disabled or faulty",
    ],
    next: "Do not look at settings. Send the cable or switch person.",
    top: "off",
    bottom: "off",
  },
  {
    id: "link-only",
    tone: "amber",
    seen: "Only one light is on, and it stays steady (it never blinks)",
    meaning: "The wire link is good, but no data moves. The cable and the switch port are fine.",
    causes: [
      "The network card driver, or the card is set to disabled in Windows",
      "The switch port setting (VLAN, port security)",
      "No IP address from DHCP",
    ],
    next: "Do not blame the cable. Check the PC's card and settings, or the switch port setting.",
    top: "off",
    bottom: "steady",
  },
  {
    id: "both-on",
    tone: "emerald",
    seen: "Both lights are on: one steady, one blinking",
    meaning: "The wire link is good and data is moving.",
    causes: ["If there is still no network, the fault is higher up: IP address, DNS, the server or the application"],
    next: "The physical side is fine. Go on with the next checks.",
    top: "blink",
    bottom: "steady",
  },
  {
    id: "blink-only",
    tone: "violet",
    seen: "Only the blinking light is on, the steady light is off",
    meaning: "This is rare. The link keeps dropping and coming back.",
    causes: ["A bad cable or a loose connector, almost always"],
    next: "Treat it like \"no link\". Re-seat or change the cable first.",
    top: "blink",
    bottom: "off",
  },
];

export const LAN_LIGHTS_ROLES = {
  steady: { name: "Steady light", also: "link light", says: "It glows when the PC and the switch port can see each other: the cable, both connectors, the wall socket, the patch cord, the switch port and the network card are all fine at the wire level." },
  blink: { name: "Blinking light", also: "activity light", says: "It blinks only when data goes in or out. It can work only when the link light is on." },
} as const;

export const LAN_LIGHTS_RULES: readonly string[] = [
  "Both lights off means a physical fault. Send the cable or switch person.",
  "One steady light means the physical side is fine. Look at the PC's card and settings, or the switch port setting.",
];

export const LAN_LIGHTS_NOTES: readonly string[] = [
  "Many users miss the blink because it can be very fast. Ask the user to watch the lights for 10 seconds.",
  "A PC that is switched off usually has both lights off. Make sure it is on.",
  "Colours differ between PCs. On some cards the colour shows the speed (for example orange for 100 Mbps and green for 1000 Mbps). What always holds: one light is steady and one blinks.",
];
