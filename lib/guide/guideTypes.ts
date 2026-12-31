// lib/guide/guideTypes.ts
//
// The shape of the IMS user guide (my request, 2026-12-31: a very good, simplified guide, in the way of the intranet's, for everyone who uses IMS).
// The words are DATA (lib/guide/*.ts), not markup, so that one test can check them all (lib/guide/guide.test.ts) and the window (components/guide/UserGuide.tsx) only draws them.

/** One piece of a section. `strong` words are written between double stars: **like this**. */
export type GuideBlock =
  | { kind: "p"; text: string }
  /** Numbered steps, one after the other. */
  | { kind: "steps"; items: string[] }
  /** A plain list. */
  | { kind: "list"; items: string[] }
  /** A green hint. */
  | { kind: "tip"; text: string }
  /** An amber warning: something that goes wrong if it is not read. */
  | { kind: "warn"; text: string }
  /** A small heading inside a section. */
  | { kind: "h"; text: string }
  /** A word and what it means (statuses, colours, tags). */
  | { kind: "terms"; items: { term: string; means: string }[] };

export type GuideSection = {
  id: string;
  title: string;
  /** One line, shown under the title when the section is shut. */
  summary: string;
  blocks: GuideBlock[];
};

export type GuideTab = {
  id: string;
  label: string;
  /** Who the tab is for, in a few words. */
  audience: string;
  intro: string;
  sections: GuideSection[];
};

/** The plain text of a section (title, summary and every block), which the guide's own search box looks in. */
export function sectionText(s: GuideSection): string {
  const parts: string[] = [s.title, s.summary];
  for (const b of s.blocks) {
    if (b.kind === "p" || b.kind === "tip" || b.kind === "warn" || b.kind === "h") parts.push(b.text);
    else if (b.kind === "steps" || b.kind === "list") parts.push(...b.items);
    else parts.push(...b.items.flatMap((t) => [t.term, t.means]));
  }
  return parts.join(" ").replace(/\*\*/g, "").toLowerCase();
}

/** Every section that holds ALL the words typed (two letters or more in all), in every tab; an empty or one-letter search returns nothing, and the window then shows the tabs as they are. */
export function searchGuide(tabs: GuideTab[], query: string): { tab: GuideTab; section: GuideSection }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.join("").length < 2) return [];
  const hits: { tab: GuideTab; section: GuideSection }[] = [];
  for (const tab of tabs) {
    for (const section of tab.sections) {
      const text = sectionText(section);
      if (words.every((w) => text.includes(w))) hits.push({ tab, section });
    }
  }
  return hits;
}
