// scripts/make-tab-icon.mjs
//
// Makes the round SAIL badge that sits at the left end of the browser tab (the same badge as the top of the sign-in card: the SAIL logo on a white circle).
// One script for all three apps (dsp-intranet, ESS, IMS): run it once per app and each gets the same picture.
//
//   node scripts/make-tab-icon.mjs <app folder> [<logo png>]
//
//   <app folder>  where Next.js finds the icons: IMS "app", ESS and dsp-intranet "src/app".
//                 Writes icon.png (512), apple-icon.png (180) and favicon.ico (16, 32, 48) there.
//   <logo png>    the SAIL logo, default public/sail-logo.png of this app.
//
// Every figure that shapes the badge is named below, so the look is changed in one place.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const LOGO_SHARE = 0.74; // the logo's width as a share of the circle's width (the card uses 0.68; a little larger so it reads at 16 px)
const LOGO_LIFT = 0.04; // the logo is moved up by this share of its own height, as on the card, so the Hindi/English letters sit evenly
const RING_SHARE = 0.025; // the thin grey rim, as a share of the diameter: keeps the white circle visible on a white (light) tab
const RING_COLOUR = "#b6c4d4";
const SIZES = { icon: 512, apple: 180, ico: [16, 32, 48] };

const [appDir, logoArg] = process.argv.slice(2);
if (!appDir) {
  console.error("Usage: node scripts/make-tab-icon.mjs <app folder> [<logo png>]");
  process.exit(1);
}
const logoPath = logoArg ?? "public/sail-logo.png";

/** The badge at one size, as a PNG with a see-through background around the circle. */
async function badge(size) {
  const logoWidth = Math.round(size * LOGO_SHARE);
  const logo = await sharp(logoPath).resize({ width: logoWidth }).toBuffer();
  const { height: logoHeight } = await sharp(logo).metadata();
  const r = size / 2;
  const rim = size * RING_SHARE;
  const circle = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r - rim / 2}" fill="#fff" stroke="${RING_COLOUR}" stroke-width="${rim}"/></svg>`,
  );
  return sharp(circle)
    .composite([
      {
        input: logo,
        left: Math.round((size - logoWidth) / 2),
        top: Math.round((size - logoHeight) / 2 - logoHeight * LOGO_LIFT),
      },
    ])
    .png()
    .toBuffer();
}

/** A .ico file that holds PNG pictures (every current browser reads them). */
function ico(pngs, sizes) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map((png, i) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(sizes[i] % 256, 0); // width
    e.writeUInt8(sizes[i] % 256, 1); // height
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += png.length;
    return e;
  });
  return Buffer.concat([head, ...entries, ...pngs]);
}

await readFile(logoPath); // fails early, with the path in the message, when the logo is missing
await mkdir(appDir, { recursive: true });
await writeFile(path.join(appDir, "icon.png"), await badge(SIZES.icon));
await writeFile(path.join(appDir, "apple-icon.png"), await badge(SIZES.apple));
await writeFile(path.join(appDir, "favicon.ico"), ico(await Promise.all(SIZES.ico.map(badge)), SIZES.ico));
console.log(`Tab icon written to ${appDir}: icon.png, apple-icon.png, favicon.ico`);
