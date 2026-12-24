// lib/network-flow.ts
//
// THE SPEED OF THE DATA ON EACH MEDIUM (my request, 2026-12-24: "an animation of data flow from the PC to the server and back, and the speed of the data different on different media: the switch links fast, the UTP cable slower, the DSL modem slowest").
// The moving packets are drawn inside picture 1 by lib/network-path-flow.ts; this file says only what each kind of cable is: its typical speed, its colour, and how long a packet takes to cross it on the screen (the smaller, the faster).
// THE SPEEDS ARE TYPICAL VALUES I TOOK (to be confirmed on site, like the dashed boxes of the pictures): change a number here and the screen follows, nothing else holds a speed. Pure: no screen, no database.

export type MediumId = "fibre10" | "fibre1" | "utp" | "converter" | "dsl";

export interface Medium {
  id: MediumId;
  name: string;
  /** what the people on site call it, short, for a label on the link */
  short: string;
  /** the typical speed, in megabits a second */
  mbit: number;
  /** the speed as it is written on the screen */
  speedLabel: string;
  /** SECONDS A PACKET TAKES TO CROSS ONE LINK ON THE SCREEN. It is a picture of the RATIO between the roads, not real time (a real packet crosses in a thousandth of a second): the faster the road, the smaller the number. */
  seconds: number;
  /** distance between two packets that stream along the link, in drawing units: a faster road is packed closer */
  gap: number;
  /** the colour of the cable on the picture (the same as picture 1: orange is fibre, blue is a copper cord) */
  colour: string;
  /** what it is, in plain words */
  about: string;
  /** what to look at first when a PC on this link is slow or drops */
  lookFirst: string;
}

export const FIBRE_ORANGE = "#fb923c";

export const MEDIA: Record<MediumId, Medium> = {
  fibre10: {
    id: "fibre10", name: "Optical fibre, between the big switches", short: "Fibre", mbit: 10_000, speedLabel: "10 Gbit/s", seconds: 0.45, gap: 52, colour: FIBRE_ORANGE,
    about: "Light in a glass thread. The links between the servers, the Server Farm switch, the core and the area switches are the fastest roads of the plant.",
    lookFirst: "If many PCs of one area drop together, look here, above the edge switch, and not at the PCs.",
  },
  fibre1: {
    id: "fibre1", name: "Optical fibre, area switch to edge switch", short: "Fibre", mbit: 1_000, speedLabel: "1 Gbit/s", seconds: 0.8, gap: 64, colour: FIBRE_ORANGE,
    about: "Fibre again, with a LIU at both ends and an SFP port in the switch. Every edge switch of the area hangs on one of these.",
    lookFirst: "If every PC of one edge switch drops together, the SFP port, the fibre cord and the LIU of this link come first.",
  },
  utp: {
    id: "utp", name: "Copper UTP cable or patch cord", short: "UTP", mbit: 100, speedLabel: "100 Mbit/s", seconds: 1.4, gap: 78, colour: "#38bdf8",
    about: "Copper, up to 90 metres from the switch to the desk. One cable serves one PC, so this is the part that is bent, pulled and unplugged.",
    lookFirst: "The two patch cords, the jack in the I/O box and the switch port. The long cable in the wall is rarely the cause.",
  },
  converter: {
    id: "converter", name: "Optical fibre between two media converters", short: "Fibre", mbit: 1_000, speedLabel: "1 Gbit/s", seconds: 0.8, gap: 64, colour: FIBRE_ORANGE,
    about: "A far PC reached over fibre. It keeps its full speed however far it is. It works fully or not at all.",
    lookFirst: "The converter's power adapter, its lights and the fibre plugs.",
  },
  dsl: {
    id: "dsl", name: "Long copper cable between two DSL modems", short: "DSL", mbit: 4, speedLabel: "4 Mbit/s", seconds: 4, gap: 120, colour: "#fb7185",
    about: "An emergency link, put in for a short time while the fibre is cut. A telephone-type cable with joints: the longer, older and more joined it is, the slower it gets.",
    lookFirst: "The modem's power, a restart, and the joints of the cable. Then ask the Network team whether a fibre is cut.",
  },
};

export const MEDIUM_ORDER: readonly MediumId[] = ["fibre10", "fibre1", "converter", "utp", "dsl"];

/** How many times slower a medium is than another, as a whole number ("2500 times"). */
export const timesSlower = (slow: MediumId, fast: MediumId): number => Math.round(MEDIA[fast].mbit / MEDIA[slow].mbit);
