// lib/network-path-flow.ts
//
// THE DATA MOVING INSIDE PICTURE 1 ITSELF (my request, 2026-12-24: "on the picture itself, not in a separate diagram, and also in the full view"). This adds a layer of small moving packets on top of the drawing "How a user PC is connected to the server" (lib/network-path-diagram.ts): the layer is part of the SVG text of that picture, so it plays wherever the picture is shown: in the knowledge window and in the enlarged view.
// WHAT MOVES, ONE WAY AT A TIME (my rule, 2026-12-24: "first from the PC to the server, then from the server to the PC, not both at a time, one after another, endlessly"). On EVERY cable of the drawing small packets stream: first all of them red and towards the servers (the request), then the server answers, then all of them green and towards the PC (the answer), then again, for ever.
// Each cable has its medium (lib/network-flow.ts) and the packets move at the speed of that medium: fast on the fibre between the big switches, slower on the fibre to the edge switch, slower on the copper cords, and crawling on the DSL line.
// The three ways to a PC are drawn side by side in the picture, so the three roads are seen at once. On each of them one bright packet makes the whole round trip (PC to servers and back), all three leaving the PC together: the media converter road arrives first, the DSL road last.
// A small card in the empty lower left of the "Server rooms" box says what the colours and the speeds are.
// HOW. SVG's own animation (SMIL), no script: it runs inside a picture shown by an <img> tag, which allows no script. The picture's own rules still hold: no script, served only to an admin or sup-admin. Under "reduce motion" the layer is hidden and the still drawing remains.
// The packets' paths are the cables as they are drawn in picture 1 (the numbers below are the picture's own coordinates, inside its translate(100,0) group). If the drawing is drawn again, check the paths here. The speeds are lib/network-flow.ts; the screen speed is NOT real time.
import { MEDIA, type MediumId } from "./network-flow";

type Pt = readonly [number, number];
const REQUEST = "#e11d48";
const ANSWER = "#059669";
/** drawing units a second on a medium that takes one second to cross a link (lib/network-flow.ts `seconds` is the screen time of one link: the smaller, the faster) */
const PICTURE_SPEED = 340;
const SERVE_SECONDS = 0.9;
const REST_SECONDS = 1.6;

export const speedOf = (medium: MediumId): number => PICTURE_SPEED / MEDIA[medium].seconds;

// ---- a very small reader for the paths used here: absolute M, L, H, V and C --------------------------------------------------------
type Seg = { kind: "L"; to: Pt } | { kind: "C"; c1: Pt; c2: Pt; to: Pt };
function parse(d: string): { start: Pt; segs: Seg[] } {
  const tokens = d.match(/[MLHVC]|-?\d+(?:\.\d+)?/g) ?? [];
  let i = 0;
  let cur: Pt = [0, 0];
  let start: Pt | null = null;
  const segs: Seg[] = [];
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M") { cur = [num(), num()]; start = cur; }
    else if (cmd === "L") { const to: Pt = [num(), num()]; segs.push({ kind: "L", to }); cur = to; }
    else if (cmd === "H") { const to: Pt = [num(), cur[1]]; segs.push({ kind: "L", to }); cur = to; }
    else if (cmd === "V") { const to: Pt = [cur[0], num()]; segs.push({ kind: "L", to }); cur = to; }
    else if (cmd === "C") { const c1: Pt = [num(), num()]; const c2: Pt = [num(), num()]; const to: Pt = [num(), num()]; segs.push({ kind: "C", c1, c2, to }); cur = to; }
    else throw new Error(`network-path-flow: cannot read path "${d}"`);
    // a number straight after H, V or L repeats the command (H365 V420 H380 written as one line is fine; "H a b" is not used)
  }
  if (!start) throw new Error(`network-path-flow: path without a start "${d}"`);
  return { start, segs };
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segLength(from: Pt, s: Seg): number {
  if (s.kind === "L") return dist(from, s.to);
  let len = 0;
  let prev = from;
  for (let k = 1; k <= 32; k++) {
    const t = k / 32, u = 1 - t;
    const p: Pt = [u * u * u * from[0] + 3 * u * u * t * s.c1[0] + 3 * u * t * t * s.c2[0] + t * t * t * s.to[0], u * u * u * from[1] + 3 * u * u * t * s.c1[1] + 3 * u * t * t * s.c2[1] + t * t * t * s.to[1]];
    len += dist(prev, p);
    prev = p;
  }
  return len;
}
export function pathLength(d: string): number {
  const { start, segs } = parse(d);
  let from = start;
  let total = 0;
  for (const s of segs) { total += segLength(from, s); from = s.to; }
  return total;
}
const fmt = (n: number) => String(Math.round(n * 100) / 100);

// ---- the cables of picture 1 (answer direction: from the servers towards the PC) ----------------------------------------------------
interface Cable { d: string; medium: MediumId }
const CABLES: readonly Cable[] = [
  // servers to the Server Farm switches, and the Server Farm switches to the core switches
  { d: "M107,330 V265", medium: "fibre10" },
  { d: "M232,330 V265", medium: "fibre10" },
  { d: "M320,225 H365 V420 H380", medium: "fibre10" },
  { d: "M320,240 H356 V610 H380", medium: "fibre10" },
  { d: "M320,480 H380", medium: "fibre10" },
  { d: "M490,500 V580", medium: "fibre10" },
  // core switches to area switches (the bar at x=668)
  { d: "M630,445 H668 V335 H690", medium: "fibre10" },
  { d: "M630,445 H668 V455 H690", medium: "fibre10" },
  { d: "M630,635 H668 V455 H690", medium: "fibre10" },
  { d: "M630,635 H668 V625 H690", medium: "fibre10" },
  // the highlighted area switch to its three edge switches
  { d: "M900,455 L980,380", medium: "fibre1" },
  { d: "M900,455 L980,460", medium: "fibre1" },
  { d: "M900,455 L980,540", medium: "fibre1" },
  // the three ways to a PC: normal desk (copper all the way), far PC over media converters (fibre), far PC over DSL modems (emergency)
  { d: "M1200,470 C1245,470 1245,462 1285,462", medium: "utp" },
  { d: "M1435,460 H1647", medium: "utp" },
  { d: "M1767,470 C1850,470 1850,530 1930,530", medium: "utp" },
  { d: "M1200,375 H1245 V270 H1280", medium: "utp" },
  { d: "M1450,270 H1630", medium: "converter" },
  { d: "M1800,270 C1860,270 1860,295 1930,295", medium: "utp" },
  { d: "M1200,545 H1245 V700 H1285", medium: "utp" },
  { d: "M1435,700 H1660", medium: "dsl" },
  { d: "M1790,700 C1860,700 1860,735 1930,735", medium: "utp" },
];

/** The bright packet's road to the PC (from the servers), link by link, as in lib/network-flow.ts ROUTES: link i joins box i and box i + 1. Each piece goes on from where the one before ended. */
interface TracerRoute { name: string; pieces: readonly { d: string; medium: MediumId }[] }
const UPPER: { d: string; medium: MediumId }[] = [
  { d: "M232,370 V225", medium: "fibre10" },
  { d: "H365 V420 H392 L505,445", medium: "fibre10" },
  { d: "H668 V455 H800", medium: "fibre10" },
];
const TRACERS: readonly TracerRoute[] = [
  {
    name: "desk",
    pieces: [...UPPER, { d: "H900 L980,460 L1095,465", medium: "fibre1" }, { d: "L1200,470 C1245,470 1245,462 1285,462 L1360,461", medium: "utp" }, { d: "L1435,460 H1625 L1650,470 L1707,470", medium: "utp" }, { d: "L1767,470 C1850,470 1850,530 1930,530 H1953", medium: "utp" }],
  },
  {
    name: "converter",
    pieces: [...UPPER, { d: "H900 L980,380 L1095,380", medium: "fibre1" }, { d: "L1200,375 H1245 V270 H1280 L1365,270", medium: "utp" }, { d: "L1450,270 H1630 L1715,270", medium: "converter" }, { d: "L1800,270 C1860,270 1860,295 1930,295 H1953", medium: "utp" }],
  },
  {
    name: "dsl",
    pieces: [...UPPER, { d: "H900 L980,540 L1095,540", medium: "fibre1" }, { d: "L1200,545 H1245 V700 H1285 L1360,700", medium: "utp" }, { d: "L1435,700 H1660 L1725,700", medium: "dsl" }, { d: "L1790,700 C1860,700 1860,735 1930,735 H1953", medium: "utp" }],
  },
];
// the three roads start from the same top part; the first piece starts with M
const tracerD = (r: TracerRoute): string => `M${r.pieces[0].d.slice(1)} ${r.pieces.slice(1).map((p) => p.d).join(" ")}`;

// ---- the markup ------------------------------------------------------------------------------------------------------------------
/** When a packet is to be seen: from `from` to `to` seconds of the round (which is `cycle` seconds long), with a short fade at both ends. */
interface Window { from: number; to: number; cycle: number }
const FADE = 0.45;
const gate = (w: Window): string => {
  const t = (sec: number) => fmt(Math.min(1, Math.max(0, sec / w.cycle)));
  const keys = [0, w.from, w.from + FADE, w.to - FADE, w.to, w.cycle].map(t).join(";");
  return `<animate attributeName="opacity" dur="${fmt(w.cycle)}s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="${keys}"/>`;
};

const packet = (d: string, len: number, medium: MediumId, towardsServers: boolean, index: number, count: number, window?: Window, plain?: string): string => {
  const period = len / speedOf(medium);
  const begin = -(period * index) / count;
  const colour = plain ?? (towardsServers ? REQUEST : ANSWER);
  const lane = plain ? 0 : towardsServers ? 2.8 : -2.8;
  const motion = towardsServers
    ? `<animateMotion dur="${fmt(period)}s" begin="${fmt(begin)}s" repeatCount="indefinite" path="${d}" keyPoints="1;0" keyTimes="0;1" calcMode="linear"/>`
    : `<animateMotion dur="${fmt(period)}s" begin="${fmt(begin)}s" repeatCount="indefinite" path="${d}"/>`;
  return `<circle r="5.6" cy="${lane}" fill="${colour}" stroke="#fff" stroke-width="1.6"${window ? ' opacity="0"' : ""}>${motion}${window ? gate(window) : ""}</circle>`;
};

/** the packets of one cable: the red ones are seen only while the request goes to the servers, the green ones only while the answer comes back */
function stream(c: Cable, request: Window, answer: Window): string {
  const len = pathLength(c.d);
  const spacing = Math.max(96, MEDIA[c.medium].gap * 2); // a faster road is packed closer
  const count = Math.max(1, Math.round(len / spacing));
  const out: string[] = [];
  for (let k = 0; k < count; k++) { out.push(packet(c.d, len, c.medium, true, k, count, request)); out.push(packet(c.d, len, c.medium, false, k, count, answer)); }
  return out.join("");
}

function tracer(r: TracerRoute, cycle: number): string {
  const d = tracerD(r);
  // where each piece ends, as a share of the whole road, and how long it takes at its medium's speed
  const lengths: number[] = [];
  let at: Pt | null = null;
  r.pieces.forEach((p, i) => {
    const text = i === 0 ? p.d : `M${fmt(at![0])},${fmt(at![1])} ${p.d}`;
    const parsed = parse(text);
    let from = parsed.start;
    let sum = 0;
    for (const s of parsed.segs) { sum += segLength(from, s); from = s.to; }
    lengths.push(sum);
    at = from;
  });
  const total = lengths.reduce((a, b) => a + b, 0);
  const cumulative = lengths.reduce<number[]>((acc, l) => [...acc, acc[acc.length - 1] + l], [0]);
  const seconds = lengths.map((l, i) => l / speedOf(r.pieces[i].medium));
  const elapsed = seconds.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s], [0]);
  const oneWay = elapsed[elapsed.length - 1];
  const share = cumulative.map((c) => c / total);
  // the whole trip: the request goes back along the road (points 1 down to 0), the server answers, the answer comes forward (0 up to 1), then it waits for the next round
  const times: number[] = [];
  const points: number[] = [];
  for (let j = share.length - 1; j >= 0; j--) { times.push(oneWay - elapsed[j]); points.push(share[j]); }
  for (let j = 0; j < share.length; j++) { times.push(oneWay + SERVE_SECONDS + elapsed[j]); points.push(share[j]); }
  times.push(cycle); points.push(1);
  const keyTimes = times.map((t) => fmt(t / cycle)).join(";");
  const keyPoints = points.map((p) => fmt(p)).join(";");
  const end = (2 * oneWay + SERVE_SECONDS) / cycle;
  const turn = (oneWay + SERVE_SECONDS / 2) / cycle;
  const tail = (k: string) => `dur="${fmt(cycle)}s" repeatCount="indefinite" calcMode="discrete"`.replace("discrete", k);
  return (
    `<g opacity="1"><animate attributeName="opacity" ${tail("discrete")} values="1;0" keyTimes="0;${fmt(end)}"/>` +
    `<circle r="22" fill="${REQUEST}" fill-opacity="0.28"><animate attributeName="fill" ${tail("discrete")} values="${REQUEST};${ANSWER}" keyTimes="0;${fmt(turn)}"/><animateMotion dur="${fmt(cycle)}s" repeatCount="indefinite" path="${d}" keyPoints="${keyPoints}" keyTimes="${keyTimes}" calcMode="linear"/></circle>` +
    `<circle r="10" fill="#fff" stroke="${REQUEST}" stroke-width="4.5"><animate attributeName="stroke" ${tail("discrete")} values="${REQUEST};${ANSWER}" keyTimes="0;${fmt(turn)}"/><animateMotion dur="${fmt(cycle)}s" repeatCount="indefinite" path="${d}" keyPoints="${keyPoints}" keyTimes="${keyTimes}" calcMode="linear"/></circle></g>`
  );
}

/** The seconds one way of each road: the road that is slowest sets the length of the round, so all three leave the PC together and start again together. */
export function tracerSeconds(): { name: string; oneWay: number }[] {
  return TRACERS.map((r) => {
    let at: Pt | null = null;
    let sum = 0;
    r.pieces.forEach((p, i) => {
      const parsed = parse(i === 0 ? p.d : `M${fmt(at![0])},${fmt(at![1])} ${p.d}`);
      let from = parsed.start;
      let len = 0;
      for (const s of parsed.segs) { len += segLength(from, s); from = s.to; }
      at = from;
      sum += len / speedOf(p.medium);
    });
    return { name: r.name, oneWay: sum };
  });
}
export const roundSeconds = (): number => 2 * Math.max(...tracerSeconds().map((t) => t.oneWay)) + SERVE_SECONDS + REST_SECONDS;

/** One line of the card that says what is going on now: it changes with the round (request, the server answers, answer). */
const status = (x: number, y: number, w: { request: Window; serve: Window; answer: Window }): string => {
  const line = (text: string, colour: string, win: Window) => `<text x="${x}" y="${y}" font-size="15" font-weight="700" fill="${colour}" opacity="0">${text}${gate(win)}</text>`;
  return line("NOW: request, PC to servers", REQUEST, w.request) + line("NOW: the server answers", "#b45309", w.serve) + line("NOW: answer, servers to PC", ANSWER, w.answer);
};

/** The little card in the empty lower left of the "Server rooms" box: what the colours are and how fast each medium is. Its dots move at the same speeds as the cables. */
function legend(win: { request: Window; serve: Window; answer: Window }): string {
  const x = 35, y = 598, w = 270, h = 212;
  const rows: { label: string; speed: string; medium: MediumId; colour: string }[] = [
    { label: "Core fibre", speed: MEDIA.fibre10.speedLabel, medium: "fibre10", colour: "#f97316" },
    { label: "Edge fibre", speed: MEDIA.fibre1.speedLabel, medium: "fibre1", colour: "#f97316" },
    { label: "UTP copper", speed: MEDIA.utp.speedLabel, medium: "utp", colour: "#2563eb" },
    { label: "DSL line", speed: MEDIA.dsl.speedLabel, medium: "dsl", colour: "#7c3aed" },
  ];
  const lane = (cy: number, medium: MediumId, colour: string) => {
    const x1 = x + 16, x2 = x + 82;
    const d = `M${x1},${cy} H${x2}`;
    const len = x2 - x1;
    return `<path d="${d}" stroke="${colour}" stroke-width="6" stroke-linecap="round"/>` + packet(d, len, medium, false, 0, 1, undefined, "#334155");
  };
  return (
    `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>` +
    `<text x="${x + 16}" y="${y + 28}" font-size="17" font-weight="700" fill="#0f172a">THE DATA, MOVING</text>` +
    status(x + 16, y + 58, win) +
    rows.map((r, i) => {
      const cy = y + 100 + i * 27;
      return lane(cy, r.medium, r.colour) + `<text x="${x + 96}" y="${cy + 5}" font-size="14" font-weight="700" fill="#0f172a">${r.speed}</text><text x="${x + 182}" y="${cy + 5}" font-size="14" fill="#334155">${r.label}</text>`;
    }).join("") +
    `<text x="${x + 16}" y="${y + h - 10}" font-size="12.5" fill="#64748b">Typical speeds. Screen time is not real time.</text></g>`
  );
}

/** The layer itself: it goes on top of the drawing, inside its translate(100,0) group. */
export function dataFlowLayer(): string {
  const cycle = roundSeconds();
  const way = Math.max(...tracerSeconds().map((t) => t.oneWay)); // the slowest road sets the length of each turn, so every road finishes its turn before the next begins
  const win = {
    request: { from: 0, to: way, cycle },
    serve: { from: way, to: way + SERVE_SECONDS, cycle },
    answer: { from: way + SERVE_SECONDS, to: 2 * way + SERVE_SECONDS, cycle },
  };
  return (
    `\n<g class="nf"><style>@media (prefers-reduced-motion: reduce){.nf{display:none}}</style>` +
    CABLES.map((c) => stream(c, win.request, win.answer)).join("") +
    TRACERS.map((r) => tracer(r, cycle)).join("") +
    legend(win) +
    `</g>\n`
  );
}

/** Picture 1 with its moving layer: put just before the end of the diagram group (the group that is closed right before the journey text). */
export function withDataFlow(still: string): string {
  const marker = '</g>\n<g transform="translate(0,-212)">';
  const at = still.indexOf(marker);
  if (at < 0 || still.indexOf(marker, at + 1) >= 0) throw new Error("network-path-flow: the place for the moving layer is not found exactly once in picture 1");
  return still.slice(0, at) + dataFlowLayer() + still.slice(at);
}
