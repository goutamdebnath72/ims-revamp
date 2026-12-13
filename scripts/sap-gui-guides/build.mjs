// scripts/sap-gui-guides/build.mjs
//
// BUILDS THE THREE SAP GUI INSTALLATION GUIDES (7.30, 7.50, 7.70) AS PDF.   Run:  node scripts/sap-gui-guides/build.mjs   (from the project root; needs Google Chrome, no npm packages)
// Words: guides.mjs. Pictures: images/<key>.jpg. Where to click: lib/guide-marks.json (in the picture's own pixels). Output: assets/sap-gui-guides/<guide.pdf>.
// Each guide is written as one HTML file (in the system temp folder) and printed to PDF by headless Chrome, so the text stays text (selectable, searchable) and the fonts are embedded.
// The red marks are the same signature mark as the IMS picture guides (components/raise/guide/GuideMarks.tsx): a red-600 frame, a light red tint, a thin white edge and a mouse pointer.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { GUIDES, HELP_LINE } from "./guides.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const OUT_DIR = join(ROOT, "assets", "sap-gui-guides");
const FONTS = join(ROOT, "public", "fonts");
const IMAGES = join(HERE, "images");
// The marks are in lib/guide-marks.json, the ONE file the pop-ups of the raise page read too (lib/guide-marks.ts).
const MARKS = JSON.parse(readFileSync(join(ROOT, "lib", "guide-marks.json"), "utf8")).pictures;
const CHROME = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// ---------------------------------------------------------------- the look
/** Accent colours of each version (from, to, soft glow). */
const ACCENTS = {
  "730": { a: "#f59e0b", b: "#ea580c", glow: "245 158 11", ink: "#9a3412", soft: "#fff7ed", line: "#fed7aa", name: "amber" },
  "750": { a: "#0ea5e9", b: "#2563eb", glow: "14 165 233", ink: "#1d4ed8", soft: "#eff6ff", line: "#bfdbfe", name: "sky" },
  "770": { a: "#8b5cf6", b: "#10b981", glow: "139 92 246", ink: "#6d28d9", soft: "#f5f3ff", line: "#ddd6fe", name: "violet" },
};
/** Step badge colours: the same cycle as the web guides (cyan-teal, amber-orange, rose-pink, emerald, violet, sky). */
const BADGES = [
  ["#06b6d4", "#0d9488"],
  ["#f59e0b", "#f97316"],
  ["#f43f5e", "#db2777"],
  ["#10b981", "#059669"],
  ["#8b5cf6", "#7c3aed"],
  ["#0ea5e9", "#0284c7"],
];

/** Mark drawing, in screen pixels (96 per inch, 1rem = 16px, like the web guides). */
const REM = 16;
const MARK_BORDER = 0.1 * REM; // thin but crisp (the owner, 2026-12-13): 1.6px frame, a 1.6px white edge
const MARK_EDGE = 0.1 * REM;
const POINTER_W = 1.5 * REM;
const POINTER_H = POINTER_W * (21 / 13);
const POINTER_INSET_SHARE = 0.2;
const POINTER_INSET_MIN = 0.625 * REM;
const POINTER_INSET_MAX = 2.25 * REM;
const POINTER_TOP_MAX = 1.125 * REM;
/** How wide a picture may be shown: the width inside a card, and a ceiling on its height so one card never fills two pages. */
const CARD_INNER_W = 640;
const IMG_MAX_H = 270;
const IMG_MIN_W = 340;
/** Pictures inside a checklist item or a helper step: the column is narrower than a step card. */
const ITEM_IMG_MAX_W = 500;
const ITEM_IMG_MAX_H = 210;
const ITEM_IMG_MIN_W = 200;

/** Pictures that are mostly empty are cropped to the part that matters (picture's own pixels). Marks keep their place. */
const CROPS = {
};

/** Marks (by their place in lib/guide-marks.json) that get no mouse pointer here, because the next mark sits right under them and the two pointers would hide its text: the "Security" folder line above "Security Settings". */
const NO_POINTER = {
  "g750-008-016": [0],
  "g770-006-012": [0],
};

// ---------------------------------------------------------------- icons (24 x 24, stroke; the paths are Lucide's, ISC licence)
const ICONS = {
  monitor: `<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>`,
  trash: `<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`,
  restart: `<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>`,
  folder: `<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>`,
  download: `<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>`,
  shield: `<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>`,
  plug: `<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>`,
  check: `<path d="M20 6 9 17l-5-5"/>`,
  checkCircle: `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>`,
  alert: `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
  info: `<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>`,
  bulb: `<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>`,
  file: `<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>`,
  buoy: `<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24"/>`,
  java: `<path d="M10 2v2M14 2v2M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>`,
  arrow: `<path d="M5 12h14M12 5l7 7-7 7"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  cursor: `<path d="m4 4 7.07 17 2.51-7.39L21 11.07z"/>`,
  image: `<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>`,
};
const icon = (name, size = 20, extra = "") =>
  `<svg class="ic" ${extra} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const WINDOWS_LOGO = (size = 18) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4.5 10.5 3.4v7.4H3zM11.6 3.25 21 2v8.8h-9.4zM3 11.7h7.5v7.4L3 18zM11.6 11.7H21V22l-9.4-1.3z"/></svg>`;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------- pieces
/** A screenshot in its frame, with the signature marks drawn on it (all sizes in pixels, worked out from the picture's own size). */
function picture(key, caption, maxH = IMG_MAX_H, { maxW = CARD_INNER_W, minW = IMG_MIN_W, only } = {}) {
  const m = { ...MARKS[key], marks: only ? only.map((i) => MARKS[key].marks[i]) : MARKS[key]?.marks }; // `only`: draw just these marks of the picture (a picture that serves two checks)
  if (!MARKS[key]) throw new Error(`No marks entry for picture ${key}`);
  const file = join(IMAGES, `${key}.jpg`);
  if (!existsSync(file)) throw new Error(`Missing picture ${file}`);
  const c = CROPS[key] ?? { x: 0, y: 0, w: m.w, h: m.h }; // the part of the picture that is shown (a picture that is mostly empty is cropped)
  const w = Math.max(Math.min(minW, maxW), Math.min(maxW, Math.round((maxH * c.w) / c.h), c.w >= 800 ? maxW : Math.round(c.w * 1.35)));
  const scale = w / c.w;
  const h = Math.round(c.h * scale);
  const marks = m.marks
    .map((k, idx) => {
      const left = (k.x - c.x) * scale;
      const top = (k.y - c.y) * scale;
      const width = k.w * scale;
      const height = k.h * scale;
      const inset = Math.min(Math.max(width * POINTER_INSET_SHARE, POINTER_INSET_MIN), POINTER_INSET_MAX);
      const frame = `<span class="mk" style="left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${width.toFixed(1)}px;height:${height.toFixed(1)}px"></span>`;
      const pointer =
        k.pointer === false || NO_POINTER[key]?.includes(idx)
          ? ""
          : `<svg class="ptr" viewBox="0 0 13 21" style="left:${(left + width - inset).toFixed(1)}px;top:${(top + Math.min(height * 0.5, POINTER_TOP_MAX)).toFixed(1)}px;width:${POINTER_W}px;height:${POINTER_H.toFixed(1)}px"><path d="M0.7 0.7 L0.7 17 L4.6 13.3 L7.2 19.6 L10 18.4 L7.4 12.2 L12.2 12.2 Z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
      return frame + pointer;
    })
    .join("");
  return `<figure class="shot"><div class="frame" style="width:${w}px;height:${h}px"><img src="${pathToFileURL(file).href}" style="left:${(-c.x * scale).toFixed(1)}px;top:${(-c.y * scale).toFixed(1)}px" width="${(m.w * scale).toFixed(1)}" height="${(m.h * scale).toFixed(1)}" alt="">${marks}</div><figcaption>${icon("image", 13)}<span>${esc(caption)}</span></figcaption></figure>`;
}

function callout(kind, html) {
  const map = { tip: ["bulb", "Tip"], note: ["info", "Note"], warn: ["alert", "Important"] };
  const [ic, label] = map[kind];
  return `<div class="callout ${kind}"><div class="co-ic">${icon(ic, 19)}</div><div class="co-tx"><em class="co-l">${label}</em><span>${html}</span></div></div>`;
}

function stepCard(n, step) {
  const [from, to] = BADGES[(n - 1) % BADGES.length];
  const callouts = ["tip", "note", "warn"].filter((k) => step[k]).map((k) => callout(k, step[k])).join("");
  return `<section class="step"><header><span class="badge" style="background:linear-gradient(135deg,${from},${to})">${n}</span><h3>${esc(step.title)}</h3></header><p class="body">${step.html}</p>${step.img ? picture(step.img, step.imgCaption, callouts ? IMG_MAX_H - 32 : IMG_MAX_H) : ""}${callouts}</section>`;
}

const PARTS = {
  before: { n: 1, icon: "check", title: "Before you start", line: "A few quick checks, so that the installation does not fail." },
  install: { n: 2, icon: "download", title: "Install", line: "Install SAP GUI step by step. Every picture shows where to click." },
  settings: { n: 3, icon: "shield", title: "Settings", line: "A few settings in SAP Logon Pad, so that SAP does not keep asking you." },
  helpers: { n: 4, icon: "plug", title: "Helper files", line: "Small files that make SAP work properly at DSP." },
};
/** Guides without the Settings part (7.30) have 3 parts, and the helper part is the third. */
function banner(key, g) {
  const p = { ...PARTS[key] };
  const total = g.settings ? 4 : 3;
  if (key === "helpers" && !g.settings) {
    p.n = 3;
    p.title = g.helpers.title;
    p.line = "Four quick checks. Two small files help only if a check fails.";
  }
  return `<div class="banner"><div class="bn-num">${String(p.n).padStart(2, "0")}</div><div class="bn-tx"><small>Part ${p.n} of ${total}</small><h2>${p.title}</h2><p>${p.line}</p></div><div class="bn-ic">${icon(p.icon, 38)}</div></div>`;
}

/** The pictures of a checklist item or helper step (the owner's real pictures), each in its frame with its marks. They sit in a column narrower than a step card, so they get a smaller ceiling. */
const itemPictures = (imgs = []) => imgs.map((p) => picture(p.img, p.caption, ITEM_IMG_MAX_H, { maxW: ITEM_IMG_MAX_W, minW: ITEM_IMG_MIN_W, only: p.imgMarks })).join("");

function beforePage(g) {
  const items = g.before.items
    .map((it, i) => {
      const [from, to] = BADGES[i % BADGES.length];
      return `<section class="check${it.imgs ? " pic" : ""}"><span class="badge big" style="background:linear-gradient(135deg,${from},${to})">${i + 1}</span><div class="ck-tx"><h3>${esc(it.title)}</h3><p>${it.html}</p>${itemPictures(it.imgs)}</div><span class="tick" aria-hidden="true"></span></section>`;
    })
    .join("");
  return `<div class="part first">${banner("before", g)}<p class="lead">${esc(g.before.intro)}</p>${items}</div>`;
}

function helpersPage(g) {
  const H = g.helpers;
  const cards = H.files
    .map(
      (f, i) =>
        `<section class="helper"><div class="hp-ic" style="background:linear-gradient(135deg,${BADGES[[0, 1, 4][i % 3]][0]},${BADGES[[0, 1, 4][i % 3]][1]})">${icon("file", 30)}</div><div class="hp-tx"><h3><code>${esc(f.name)}</code><span class="hp-tag ${f.tag === "Needed" ? "need" : "opt"}">${esc(f.tag)}</span></h3><p>${esc(f.what)}</p></div></section>`,
    )
    .join("");
  const steps = H.steps
    .map((st, i) => {
      const [from, to] = BADGES[(i + 3) % BADGES.length];
      return `<li${st.imgs ? ' class="pic"' : ""}><span class="badge sm" style="background:linear-gradient(135deg,${from},${to})">${i + 1}</span><div class="hs-tx"><span>${st.html}</span>${itemPictures(st.imgs)}</div></li>`;
    })
    .join("");
  const title = g.settings ? `<h3 class="hp-title">${esc(H.title)}</h3>` : "";
  return `<div class="part">${banner("helpers", g)}${title}<p class="lead">${esc(H.intro)}</p><div class="helpers${H.files.length === 3 ? " three" : ""}">${cards}</div><ol class="hsteps">${steps}</ol></div>`;
}

function donePage(g) {
  const items = [
    `The <b>SAP login page</b> opened when you double-clicked <b>ECC Production</b>. The installation is complete.`,
    ...(g.settings ? [`<b>Default Action</b> is set to <b>Allow</b> in the security settings.`] : []),
    ...(g.helpers.files.some((f) => f.tag === "Needed") ? [`<b>SAPUILandscape.exe</b> has been run as administrator.`] : []),
  ]
    .map((t) => `<li><span class="tick on">${icon("check", 15)}</span><span>${t}</span></li>`)
    .join("");
  return `<section class="done"><div class="dn-head"><div class="dn-ic">${icon("checkCircle", 34)}</div><div><small>Last check</small><h2>You are done</h2></div></div><ul>${items}</ul><div class="help">${icon("buoy", 22)}<span>${esc(HELP_LINE)} ${esc("If you cannot log in because the user id or password is wrong or forgotten, that is a different problem: raise it as SAP PASSWORD / AUTHENTICATION.")}</span></div></section>`;
}

function cover(g, acc) {
  const phases = [
    ["check", "Before you start", `${g.before.items.length} quick checks`],
    ["download", "Install", "step by step"],
    ...(g.settings ? [["shield", "Settings", "Security: Allow"]] : []),
    g.settings ? ["plug", "Helper files", "SAPUILandscape.exe"] : ["plug", "If needed", "2 small files"],
  ]
    .map(([ic, t, s], i) => `<div class="ph"><span class="ph-n">${i + 1}</span><span class="ph-ic">${icon(ic, 24)}</span><b>${t}</b><small>${s}</small></div>`)
    .join(`<span class="ph-arrow">${icon("arrow", 16)}</span>`);
  return `<div class="cover"><div class="cv-rings"></div><div class="cv-dots"></div>
  <div class="cv-top"><div class="cv-mark"><span>C&amp;IT</span></div><div class="cv-org"><b>DSP C&amp;IT</b><small>Durgapur Steel Plant</small></div></div>
  <div class="cv-main">
    <div class="cv-kicker">SAP GUI for Windows</div>
    <svg class="cv-ver" width="560" height="190" viewBox="0 0 560 190"><defs><linearGradient id="vg" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0.05" stop-color="#ffffff"/><stop offset="0.5" stop-color="${acc.a}"/><stop offset="1" stop-color="${acc.b}"/></linearGradient></defs><text x="-6" y="158" font-family="Poppins" font-weight="700" font-size="190" letter-spacing="-8" fill="url(#vg)">${esc(g.short)}</text></svg>
    <h1>${esc(g.title)} <span>Installation Guide</span></h1>
    <div class="cv-chips"><span class="chip">${WINDOWS_LOGO(17)} For ${esc(g.forOs)}</span><span class="chip">${icon("file", 17)} ${esc(g.file)} · about ${esc(g.size)}</span></div>
    <p class="cv-tag">${esc(g.tagline)}</p>
  </div>
  <div class="cv-phases"><div class="cv-ph-title">What you will do</div><div class="phs">${phases}</div></div>
</div>`;
}

// ---------------------------------------------------------------- the page
function css(g, acc) {
  const f = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;src:url("${pathToFileURL(join(FONTS, file)).href}") format("woff2")}`;
  return `
${f("Poppins", 400, "poppins/poppins-v24-latin-regular.woff2")}${f("Poppins", 500, "poppins/poppins-v24-latin-500.woff2")}${f("Poppins", 600, "poppins/poppins-v24-latin-600.woff2")}${f("Poppins", 700, "poppins/poppins-v24-latin-700.woff2")}
${f("Source Sans 3", 400, "source-sans-3/source-sans-3-v19-latin-regular.woff2")}${f("Source Sans 3", 500, "source-sans-3/source-sans-3-v19-latin-500.woff2")}${f("Source Sans 3", 600, "source-sans-3/source-sans-3-v19-latin-600.woff2")}${f("Source Sans 3", 700, "source-sans-3/source-sans-3-v19-latin-700.woff2")}
${f("Fira Code", 500, "fira-code-monospace/fira-code-v27-latin-500.woff2")}${f("Fira Code", 600, "fira-code-monospace/fira-code-v27-latin-600.woff2")}
:root{--a:${acc.a};--b:${acc.b};--glow:${acc.glow};--ink:#0f172a;--soft:#475569;--line:#e2e8f0;--paper:#ffffff}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4;margin:15mm 14mm 21mm;
  @bottom-left{content:"DSP C&IT  ·  ${g.title} installation guide";width:62%;border-top:2.2pt solid ${acc.b};font:600 8.5pt "Source Sans 3",sans-serif;color:#64748b;vertical-align:top;padding-top:3.2mm}
  @bottom-right{content:"Page " counter(page) " of " counter(pages);width:38%;border-top:2.2pt solid ${acc.b};font:700 8.5pt "Source Sans 3",sans-serif;color:${acc.ink};vertical-align:top;padding-top:3.2mm}}
@page :first{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
html{font-family:"Source Sans 3",sans-serif;font-size:16px;color:var(--ink);line-height:1.5}
body{background:#fff}
.ic{flex:none;display:inline-block;vertical-align:middle}
code{font-family:"Fira Code",monospace;font-weight:500;font-size:.86em;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:6px;padding:1px 6px;color:#0f172a}
kbd{font-family:"Fira Code",monospace;font-weight:600;font-size:.8em;display:inline-block;background:linear-gradient(#fff,#f1f5f9);border:1px solid #cbd5e1;border-bottom-width:3px;border-radius:6px;padding:0 7px;color:#0f172a;line-height:1.5}
b,strong{font-weight:700}
h1,h2,h3{font-family:Poppins,sans-serif;font-weight:600}

/* ------------------------------------------------ cover */
.cover{position:relative;z-index:5;width:210mm;height:297mm;overflow:hidden;color:#fff;page-break-after:always;break-after:page;
  background:radial-gradient(120% 70% at 85% 8%,rgb(var(--glow)/.55) 0%,rgb(var(--glow)/0) 60%),radial-gradient(90% 60% at 0% 100%,rgb(var(--glow)/.28) 0%,rgb(var(--glow)/0) 65%),linear-gradient(165deg,#0a1126 0%,#111c40 52%,#0a1126 100%);padding:16mm 15mm}
.cv-rings{position:absolute;right:-70mm;top:-50mm;width:190mm;height:190mm;border-radius:50%;border:2px solid rgb(var(--glow)/.35);box-shadow:0 0 0 14mm rgb(var(--glow)/.07),0 0 0 30mm rgb(var(--glow)/.05),0 0 0 48mm rgb(var(--glow)/.035)}
.cv-dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.16) 1.2px,transparent 1.4px);background-size:7mm 7mm;-webkit-mask-image:linear-gradient(160deg,#000 0%,transparent 55%);mask-image:linear-gradient(160deg,#000 0%,transparent 55%)}
.cv-top{position:relative;display:flex;align-items:center;gap:11px}
.cv-mark{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 6px 22px rgb(var(--glow)/.45);font:700 12.5px Poppins;letter-spacing:.2px}
.cv-org b{display:block;font:600 14.5px Poppins}.cv-org small{display:block;font-size:12px;color:#cbd5e1;letter-spacing:.3px}
.cv-main{position:relative;margin-top:34mm}
.cv-kicker{display:inline-block;font:600 13px Poppins;letter-spacing:.34em;text-transform:uppercase;color:#e2e8f0;border:1px solid rgba(255,255,255,.28);border-radius:99px;padding:6px 16px;background:rgba(255,255,255,.07)}
.cv-ver{display:block;margin:7mm 0 3mm -2mm;overflow:visible}
.cover h1{font:700 34px/1.18 Poppins;letter-spacing:-.01em}
.cover h1 span{display:block;font-weight:500;color:#cbd5e1;font-size:26px}
.cv-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:9mm}
.chip{display:inline-flex;align-items:center;gap:8px;font:600 13.5px "Source Sans 3";background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.24);border-radius:99px;padding:7px 15px;color:#f8fafc}
.cv-tag{margin-top:8mm;max-width:132mm;font-size:17px;line-height:1.5;color:#dbe4f3}
.cv-phases{position:absolute;left:15mm;right:15mm;bottom:15mm}
.cv-ph-title{font:600 11.5px Poppins;letter-spacing:.3em;text-transform:uppercase;color:#94a3b8;margin-bottom:9px}
.phs{display:flex;align-items:stretch;gap:0}
.ph{flex:1;position:relative;display:flex;flex-direction:column;gap:2px;padding:13px 14px 13px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16)}
.ph-n{position:absolute;right:12px;top:8px;font:700 22px Poppins;color:rgba(255,255,255,.22)}
.ph-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,var(--a),var(--b));margin-bottom:7px;color:#fff}
.ph b{font:600 14px Poppins}.ph small{font-size:12.5px;color:#cbd5e1}
.ph-arrow{align-self:center;color:#94a3b8;margin:0 4px}

/* ------------------------------------------------ parts and banners */
.part.first{break-before:avoid}
.part{margin-bottom:10px}
.banner{position:relative;display:flex;align-items:center;gap:18px;padding:16px 22px;border-radius:20px;color:#fff;background:linear-gradient(120deg,var(--a),var(--b));box-shadow:0 10px 26px rgb(var(--glow)/.28);margin-bottom:14px;overflow:hidden;break-after:avoid;break-inside:avoid}
.banner::after{content:"";position:absolute;right:-30px;top:-60px;width:190px;height:190px;border-radius:50%;background:rgba(255,255,255,.13)}
.bn-num{font:700 50px/1 Poppins;color:rgba(255,255,255,.4);min-width:66px}
.bn-tx{flex:1;position:relative;z-index:1}
.bn-tx small{display:block;font:600 11px Poppins;letter-spacing:.22em;text-transform:uppercase;opacity:.85}
.bn-tx h2{font:700 25px/1.15 Poppins}
.bn-tx p{font-size:14px;opacity:.95;margin-top:2px}
.bn-ic{position:relative;z-index:1;width:62px;height:62px;border-radius:18px;display:grid;place-items:center;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.35)}
.lead{font-size:15px;color:var(--soft);margin:2px 4px 16px}
.pbreak{break-before:page}

/* ------------------------------------------------ checklist */
.check{display:flex;align-items:center;gap:18px;padding:18px 22px;margin-bottom:15px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(135deg,#fff,var(--sf,#fafbfd));box-shadow:0 3px 14px rgba(15,23,42,.06);break-inside:avoid}
.check.pic{align-items:flex-start}.check.pic .tick{margin-top:12px}.check.pic .badge{margin-top:2px}.ck-tx{flex:1;min-width:0}.ck-tx .shot{margin-top:9px}.ck-tx .frame{margin:0 auto 0 0}.ck-tx h3{font-size:17px;line-height:1.25;margin-bottom:3px}.ck-tx p{font-size:14.5px;color:#334155}
.badge{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;color:#fff;font:700 18px Poppins;box-shadow:0 4px 12px rgba(15,23,42,.22),inset 0 0 0 2px rgba(255,255,255,.35)}
.badge.big{width:50px;height:50px;font-size:22px}
.badge.sm{width:28px;height:28px;font-size:13.5px;box-shadow:0 2px 6px rgba(15,23,42,.2)}
.tick{flex:none;width:26px;height:26px;border-radius:8px;border:2.5px solid #94a3b8;background:#fff;display:grid;place-items:center;color:#fff}
.tick.on{background:linear-gradient(135deg,#10b981,#059669);border-color:#059669}

/* ------------------------------------------------ steps */
.step{position:relative;border:1px solid var(--line);border-radius:20px;padding:13px 20px 14px;margin-bottom:12px;background:#fff;box-shadow:0 4px 18px rgba(15,23,42,.07);break-inside:avoid}
.step header{display:flex;align-items:center;gap:13px;margin-bottom:4px}
.step h3{font-size:17.5px;line-height:1.25}
.step .body{font-size:14.5px;color:#1e293b;margin:0 0 8px 55px}
.shot{margin:2px 0 0}
.frame{position:relative;margin:0 auto;border-radius:12px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 10px 26px rgba(15,23,42,.18);background:#fff}
.frame img{position:absolute;display:block;max-width:none}
.mk{position:absolute;box-sizing:border-box;border:${MARK_BORDER}px solid #e11d48;border-radius:.5rem;background:rgb(225 29 72/.15);box-shadow:0 0 0 ${MARK_EDGE}px rgba(255,255,255,.92)}
.ptr{position:absolute}
.shot figcaption{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:7px;font-size:12.5px;font-weight:600;color:#64748b}
.callout{display:flex;gap:11px;margin-top:10px;padding:9px 13px;border-radius:14px;border:1px solid;font-size:13.5px;line-height:1.45;break-inside:avoid}
.co-ic{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;color:#fff}
.co-l{display:block;font:600 11px Poppins;font-style:normal;letter-spacing:.16em;text-transform:uppercase;margin-bottom:1px}
.callout.tip{background:#f0f9ff;border-color:#bae6fd;color:#0c4a6e}.callout.tip .co-ic{background:linear-gradient(135deg,#0ea5e9,#0284c7)}
.callout.note{background:#eef2ff;border-color:#c7d2fe;color:#312e81}.callout.note .co-ic{background:linear-gradient(135deg,#6366f1,#4f46e5)}
.callout.warn{background:#fff7ed;border-color:#fdba74;color:#7c2d12}.callout.warn .co-ic{background:linear-gradient(135deg,#f59e0b,#ea580c)}
.subhead{display:flex;align-items:center;gap:10px;margin:6px 4px 12px;font:600 15px Poppins;color:${acc.ink};break-after:avoid}
.subhead::after{content:"";flex:1;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--line),transparent)}

/* ------------------------------------------------ helpers and done */
.hp-title{font:600 18px Poppins;margin:2px 4px 3px}
.helpers{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.helpers.three .helper:first-child{grid-column:1/-1}
.hp-tag{display:table;margin:6px 0 2px;font:700 10.5px "Source Sans 3";letter-spacing:.08em;text-transform:uppercase;padding:2px 9px;border-radius:99px}.hp-tag.need{background:#fee2e2;color:#991b1b}.hp-tag.opt{background:#e0e7ff;color:#3730a3}
.helper{display:flex;gap:14px;padding:16px;border-radius:20px;border:1px solid var(--line);background:linear-gradient(160deg,#fff,#f8fafc);box-shadow:0 5px 18px rgba(15,23,42,.08);break-inside:avoid}
.hp-ic{flex:none;width:54px;height:54px;border-radius:16px;display:grid;place-items:center;color:#fff;box-shadow:0 6px 16px rgba(15,23,42,.2)}
.hp-tx h3{font-size:15px;margin-bottom:3px}.hp-tx code{font-size:13px;font-weight:600;background:#eef2ff;border-color:#c7d2fe;color:#3730a3}
.hp-tx p{font-size:13.5px;color:#334155;margin-bottom:7px}
.hsteps{list-style:none;display:grid;gap:8px;margin-bottom:16px}
.hs-tx{flex:1;min-width:0}.hs-tx .shot{margin-top:9px}.hs-tx .frame{margin:0 auto 0 0}.hsteps li.pic{align-items:flex-start}.hsteps li{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:14px;background:#f8fafc;border:1px solid var(--line);font-size:14px;break-inside:avoid}
.done{margin-top:6px;padding:20px 22px;border-radius:22px;color:#064e3b;background:linear-gradient(135deg,#ecfdf5,#d1fae5);border:1px solid #6ee7b7;box-shadow:0 8px 24px rgba(16,185,129,.18);break-inside:avoid}
.dn-head{display:flex;align-items:center;gap:14px;margin-bottom:10px}
.dn-ic{width:56px;height:56px;border-radius:18px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#10b981,#059669);box-shadow:0 6px 16px rgba(5,150,105,.35)}
.dn-head small{display:block;font:600 11px Poppins;letter-spacing:.22em;text-transform:uppercase;color:#047857}
.dn-head h2{font:700 26px/1.1 Poppins;color:#064e3b}
.done ul{list-style:none;display:grid;gap:7px}
.done li{display:flex;align-items:center;gap:10px;font-size:14.5px;color:#065f46}
.done .tick{width:24px;height:24px;border-radius:7px}
.help{display:flex;align-items:center;gap:11px;margin-top:14px;padding:11px 14px;border-radius:14px;background:#fff;border:1px solid #a7f3d0;font-size:14px;font-weight:600;color:#065f46}
.help .ic{color:#059669}
`;
}

function html(g, acc) {
  let n = 0;
  const steps = (list) => list.map((s) => stepCard(++n, s)).join("");
  const uninstall = g.uninstall ? `<div class="subhead pbreak">${icon("trash", 20)} Pictures: remove the old SAP GUI</div>${steps(g.uninstall)}` : "";
  const install = `<div class="part">${banner("install", g)}${steps(g.install)}</div>`;
  const settings = g.settings ? `<div class="part">${banner("settings", g)}${steps(g.settings)}</div>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(g.title)} Installation Guide - DSP C&amp;IT</title><meta name="author" content="DSP C&amp;IT"><style>${css(g, acc)}</style></head><body>
${cover(g, acc)}
${beforePage(g)}
${uninstall}
${install}
${settings}
<div class="pbreak">${helpersPage(g)}${donePage(g)}</div>
</body></html>`;
}

// ---------------------------------------------------------------- PDF info (author), added by an incremental update so no tool is needed
function stampInfo(file, info) {
  const buf = readFileSync(file);
  const text = buf.toString("latin1");
  const sx = text.lastIndexOf("startxref");
  const prev = parseInt(text.slice(sx + 9).trim().split(/\s+/)[0], 10);
  const trailerIdx = text.lastIndexOf("trailer");
  if (sx < 0 || Number.isNaN(prev) || trailerIdx < 0) return false; // an xref stream: leave the file as Chrome wrote it
  const trailer = text.slice(trailerIdx, sx);
  const size = parseInt(/\/Size\s+(\d+)/.exec(trailer)?.[1] ?? "", 10);
  const root = /\/Root\s+(\d+ \d+ R)/.exec(trailer)?.[1];
  const oldInfo = /\/Info\s+(\d+) \d+ R/.exec(trailer)?.[1];
  if (!size || !root) return false;
  const id = oldInfo ? Number(oldInfo) : size;
  const pdfStr = (s) => "(" + s.replace(/[\\()]/g, "\\$&") + ")";
  const body = `${id} 0 obj\n<< ${Object.entries(info).map(([k, v]) => `/${k} ${pdfStr(v)}`).join(" ")} >>\nendobj\n`;
  const start = buf.length + 1;
  const pad = (n) => String(n).padStart(10, "0");
  const xref = `xref\n${id} 1\n${pad(start)} 00000 n \n`;
  const newSize = Math.max(size, id + 1);
  const tail = `trailer\n<< /Size ${newSize} /Root ${root} /Info ${id} 0 R /Prev ${prev} >>\nstartxref\n${start + body.length}\n%%EOF\n`;
  writeFileSync(file, Buffer.concat([buf, Buffer.from("\n" + body + xref + tail, "latin1")]));
  return true;
}

// ---------------------------------------------------------------- run
mkdirSync(OUT_DIR, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "sapgui-guides-"));
for (const g of GUIDES) {
  const acc = ACCENTS[g.version];
  const page = join(work, `${g.version}.html`);
  writeFileSync(page, html(g, acc));
  const out = join(OUT_DIR, g.pdf);
  execFileSync(
    CHROME,
    ["--headless", "--disable-gpu", "--no-sandbox", `--user-data-dir=${join(work, "profile-" + g.version)}`, "--no-pdf-header-footer", "--run-all-compositor-stages-before-draw", "--virtual-time-budget=15000", `--print-to-pdf=${out}`, pathToFileURL(page).href],
    { stdio: ["ignore", "ignore", "ignore"] },
  );
  const stamped = stampInfo(out, { Title: `${g.title} Installation Guide`, Author: "DSP C&IT", Subject: `Step-by-step installation of ${g.title} (${g.forOs})`, Keywords: "SAP GUI, installation, DSP, C&IT" });
  console.log(`${g.pdf}  ${(statSync(out).size / 1048576).toFixed(2)} MB${stamped ? "" : "  (info not stamped)"}`);
}
console.log("HTML sources kept in", work);
