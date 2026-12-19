// lib/network-path-knowledge.ts
//
// THE WORDS AROUND THE SIX NETWORK PICTURES (my rule, 2026-12-19: this is for admin and sup-admin to learn from, and it must never reach a standard user). Pure: no screen.
// The pictures are lib/network-path-diagram.ts; the screen is components/raise/connectivity/NetworkPathKnowledge.tsx; the pictures are served by app/api/knowledge/network-path/route.ts, to an admin or sup-admin only.

export const NETWORK_PATH_TITLE = "How a User PC Is Connected to the Server";
export const NETWORK_PATH_LEAD = "For your knowledge. The cable path from one PC up to the servers, the fibre side (LIU, SFP port), every short form in full, and how a far-away PC is reached: a media converter on fibre, and the emergency DSL modem link.";

/** The six pictures, in the order they are shown. `part` is what the picture route is asked for. */
export const NETWORK_PICTURES = [
  {
    part: "path",
    title: "1. The whole path, from the PC to the servers",
    alt: "A drawing of the path from a user PC through the I/O box, patch panel, edge switch, area switch and core switch to the server farm switch and the servers, with two more paths for a far PC: through two media converters on optical fibre, and, as an emergency link, through two DSL modems.",
  },
  {
    part: "liu",
    title: "2. The fibre links from the servers down to the edge switch, each with a LIU",
    alt: "A drawing of the four kinds of fibre link from the top down, server farm to core, core to core, core to area and area to edge, each with a SFP port, a short fibre cord, a LIU, the long optical fibre cable, a second LIU, a short fibre cord and the SFP port of the other switch.",
  },
  {
    part: "user",
    title: "3. From the edge switch to the user: three ways",
    alt: "A drawing of three ways from an edge switch to a user PC: a normal desk through a copper patch panel, a wall cable and an I/O box, a far PC over two DSL modems on a long copper cable, and a far PC over two media converters on optical fibre.",
  },
  {
    part: "far",
    title: "4. DSL modem or media converter: how to tell them apart",
    alt: "A table that tells a DSL modem on a long copper cable, which is slow, from a media converter on optical fibre, which is fast: the cable, the speed, where it is used, the usual complaint, what to look at first and how to see which one it is.",
  },
  {
    part: "sfp",
    title: "5. What is an SFP port: where, how many, and why two",
    alt: "A drawing of the front of an edge switch with copper RJ-45 ports and two SFP ports, an SFP module being plugged in, and answers to three questions: whether SFP ports are only in edge switches, whether there are always two, and why two.",
  },
  {
    part: "forms",
    title: "6. Short forms in full",
    alt: "A list of every short form used in the pictures, written in full: OFC, LIU, SFP, UTP, RJ-45, RJ-11, DSL, I/O box, LAN and CCTV.",
  },
] as const;

export type NetworkPicturePart = (typeof NETWORK_PICTURES)[number]["part"];
export const isNetworkPart = (v: string | null | undefined): v is NetworkPicturePart => NETWORK_PICTURES.some((p) => p.part === v);

/** The things I want an admin to carry away from the pictures. */
export const NETWORK_PATH_POINTS: readonly { title: string; text: string }[] = [
  { title: "One cable path, one PC", text: "A switch port serves one PC. Many PCs on one cable means a small switch is hidden at the desk." },
  { title: "Where a drop usually hides", text: "The two patch cords, the jack in the I/O box and the switch port. The long cable in the wall is rarely the cause." },
  { title: "The levels above the PC", text: "Edge switch, then area switch, then core switch, then the Server Farm switch. If many PCs of one area drop together, look above the edge switch." },
  { title: "LIU and SFP port", text: "Every fibre link (OFC) ends in a LIU at both ends. A short fibre cord joins the LIU to the SFP port of the switch. The SFP module in that port is where copper turns to light." },
  { title: "SFP ports: not only the edge switch", text: "Every switch with a fibre link has SFP ports. One SFP module takes one pair of fibres (one sends, one receives): one link. An edge switch usually has 2 or 4, so a second link can be a backup, a way on to the next switch, or more speed." },
  { title: "DSL modem: an emergency link only", text: "A DSL modem pair is put in for a short time when the fibre is cut. It runs over an old telephone-type copper cable with joints, so it is slow. A user on this link is slow because of the link, not the PC: ask the Network team whether a fibre is cut." },
  { title: "Far PC on fibre: media converter", text: "A media converter pair runs over optical fibre at full speed. DSP uses single-mode fibre mostly (multimode reaches about 2 km). It works fully or not at all. Check its power adapter, its lights and the fibre plugs." },
  { title: "One area, up to 32 edge switches", text: "One edge switch needs one fibre port on its area switch, so a big area switch needs 34 or more ports (32 edge switches and two links to the cores). A 48-port switch is likely." },
];

/** What is still to be confirmed on site. */
export const NETWORK_PATH_NOTE = "Boxes with a dashed border show what I took as typical and have not yet confirmed on site. Which of the two far-away ways DSP uses at each place is also still to be confirmed.";
