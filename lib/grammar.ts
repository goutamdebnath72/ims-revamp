// lib/grammar.ts
//
// GRAMMAR AND SPELLING UNDERLINES, like Gmail's, in every comment box (the owner, 2026-12-12: this IMS is audited by the ISO 9001 team, so the words in it should be correct). The checking is done by a LanguageTool server that DSP hosts itself (environment LANGUAGETOOL_URL), so the text never leaves the plant; app/api/grammar/route.ts passes the text to it and sends back only the cleaned issues below.
// This file is the pure part: turn the server's matches into issues (leaving out what is not a mistake in DSP's own language: PAX, SAP, ESS, names, numbers), keep the underlines in place while the person goes on typing, and apply a suggestion.
// The screen: components/ui/Textarea.tsx (with components/ui/grammar/).

export type IssueKind = "spelling" | "grammar";

export interface GrammarIssue {
  offset: number;
  length: number;
  kind: IssueKind;
  message: string;
  /** The suggestions, at most five. */
  replacements: string[];
  /** The text that is underlined. */
  word: string;
}

export const MAX_CHECK_CHARS = 5000;
const MAX_REPLACEMENTS = 5;

/** Words of the plant that a dictionary does not know and that are not mistakes. Compared in lower case. */
export const DSP_WORDS: ReadonlySet<string> = new Set(
  ("dsp sail bams bapl etl telecom iptv cctv dvr nvr ilink ess ims sap erp lan wan vpn pax cug mrs ofc utp rj jagriti srm epms vc amc hod ghz mbps gbps kva ups modem wifi wi-fi gui sms otp url ip dns dhcp pc pcs cpu ram ssd hdd usb hdmi vga cmos bios os ms ie edge chrome firefox whatsapp gmail webmail intranet kolkata durgapur bengal cit")
    .split(" ")
);

const SENTENCE_START = /(^|[.!?\n]\s*)$/;

interface RawMatch {
  offset?: unknown;
  length?: unknown;
  message?: unknown;
  replacements?: unknown;
  rule?: { id?: unknown; issueType?: unknown; category?: { id?: unknown } };
}

const isSpellingRule = (m: RawMatch): boolean => {
  const type = String(m.rule?.issueType ?? "").toLowerCase();
  const category = String(m.rule?.category?.id ?? "").toUpperCase();
  const id = String(m.rule?.id ?? "").toUpperCase();
  return type === "misspelling" || category === "TYPOS" || id.includes("SPELL") || id.includes("MORFOLOGIK") || id.includes("HUNSPELL");
};

/** A word that is not a spelling mistake in this plant: capitals (PAX), a number or code (SW-12, 10.1.2.3), a known word, or a name in the middle of a sentence. */
function isPlantWord(word: string, before: string): boolean {
  const w = word.trim();
  if (!w) return true;
  if (/[0-9_@/\\#:]/.test(w)) return true;
  if (w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w)) return true;
  if (DSP_WORDS.has(w.toLowerCase())) return true;
  if (/^[A-Z]/.test(w) && !SENTENCE_START.test(before)) return true;
  return false;
}

/** The server's matches as issues for this text: in range, not overlapping, without the plant's own words. */
export function cleanMatches(raw: unknown, text: string): GrammarIssue[] {
  const list: RawMatch[] = Array.isArray(raw) ? (raw as RawMatch[]) : [];
  const issues: GrammarIssue[] = [];
  for (const m of list) {
    const offset = Number(m.offset);
    const length = Number(m.length);
    if (!Number.isInteger(offset) || !Number.isInteger(length) || offset < 0 || length < 1 || offset + length > text.length) continue;
    const kind: IssueKind = isSpellingRule(m) ? "spelling" : "grammar";
    const word = text.slice(offset, offset + length);
    if (kind === "spelling" && isPlantWord(word, text.slice(0, offset))) continue;
    const replacements = (Array.isArray(m.replacements) ? m.replacements : [])
      .map((r) => String((r as { value?: unknown })?.value ?? ""))
      .filter((v) => v !== "" && v !== word)
      .slice(0, MAX_REPLACEMENTS);
    issues.push({ offset, length, kind, message: String(m.message ?? "").slice(0, 200) || (kind === "spelling" ? "Possible spelling mistake" : "Possible grammar mistake"), replacements, word });
  }
  issues.sort((a, b) => a.offset - b.offset);
  // two underlines never overlap
  const out: GrammarIssue[] = [];
  for (const i of issues) if (!out.length || i.offset >= out[out.length - 1].offset + out[out.length - 1].length) out.push(i);
  return out;
}

/** The issues of the old text, moved to fit the new text: an issue before the edit stays, one after it moves by the change in length, one touched by the edit is dropped until the next check. */
export function shiftIssues(issues: readonly GrammarIssue[], oldText: string, newText: string): GrammarIssue[] {
  if (oldText === newText) return [...issues];
  let prefix = 0;
  const max = Math.min(oldText.length, newText.length);
  while (prefix < max && oldText[prefix] === newText[prefix]) prefix++;
  let suffix = 0;
  while (suffix < max - prefix && oldText[oldText.length - 1 - suffix] === newText[newText.length - 1 - suffix]) suffix++;
  const delta = newText.length - oldText.length;
  const oldChangedEnd = oldText.length - suffix;
  const out: GrammarIssue[] = [];
  for (const i of issues) {
    if (i.offset + i.length <= prefix) out.push(i);
    else if (i.offset >= oldChangedEnd) out.push({ ...i, offset: i.offset + delta });
  }
  return out;
}

/** The text with the issue's words replaced. */
export function applyReplacement(text: string, issue: Pick<GrammarIssue, "offset" | "length">, value: string): string {
  return text.slice(0, issue.offset) + value + text.slice(issue.offset + issue.length);
}

/** The pieces of the text for drawing: plain stretches and underlined stretches, in order. */
export function segments(text: string, issues: readonly GrammarIssue[]): Array<{ text: string; issue?: GrammarIssue }> {
  const out: Array<{ text: string; issue?: GrammarIssue }> = [];
  let at = 0;
  for (const i of issues) {
    if (i.offset > at) out.push({ text: text.slice(at, i.offset) });
    out.push({ text: text.slice(i.offset, i.offset + i.length), issue: i });
    at = i.offset + i.length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** The issue the caret is in or touching, or undefined. */
export const issueAt = (issues: readonly GrammarIssue[], caret: number): GrammarIssue | undefined => issues.find((i) => caret >= i.offset && caret <= i.offset + i.length);

/** The key under which "Ignore" is remembered. */
export const ignoreKey = (i: Pick<GrammarIssue, "kind" | "word">): string => `${i.kind}:${i.word.toLowerCase()}`;
