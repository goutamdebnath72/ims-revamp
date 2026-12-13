# SAP GUI installation guides (PDF)

Three guides: SAP GUI 7.30, 7.50 and 7.70. They are built here and the finished PDFs go to `assets/sap-gui-guides/`.

## Rebuild

```
cd /Users/apple/projects/ims-revamp && node /Users/apple/projects/ims-revamp/scripts/sap-gui-guides/build.mjs
```

Needs Google Chrome (set `CHROME_BIN` if it is not in the default place). No npm package is needed.

## Where things live

| What | File |
| --- | --- |
| All words (titles, steps, tips, helper-file page) | `guides.mjs` |
| Pictures (cleaned screenshots, no baked-in boxes) | `images/<key>.jpg` |
| Where to click on each picture | `lib/guide-marks.json` (also read by the pop-ups of the raise page) |
| Look, layout, page build | `build.mjs` |

## Change a mark

Open `lib/guide-marks.json`, find the picture key, and edit its `marks` list. Each mark is the frame around ONE element, centred on it with the same gap on every side (3 px for a button, 9 px for an icon, 4-5 px for words), `{x, y, w, h, pointer}` in the picture's own pixels (width and height of the picture are stored beside it as `w` and `h`). `pointer: true` draws the mouse pointer at the mark's bottom-right corner. Then rebuild.

The mark is the same signature mark as the web guides (`components/raise/guide/GuideMarks.tsx`): red frame, light red tint, thin white edge.

## Other switches in `build.mjs`

- `CROPS`: cut a picture to a smaller area.
- `NO_POINTER`: hide one mark's pointer when two pointers would overlap.
- `IMG_MAX_H`: tallest picture on a page.

## The owner's own pictures (`own-*`, 2026-12-13)

`images/own-*.jpg` are cropped from the owner's screenshots (Desktop folder "sap related"): the programs lists of a 7.30 and a 7.50 PC, the SAP folder in Program Files (x86), the SAP Logon shortcut, window and C:\sap folder. The pop-ups of the raise page show the SAME files from `public/images/sap-gui-guide/` (copy them there after a change; `lib/guide-marks.test.ts` fails if the two differ).
