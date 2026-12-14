// lib/pdf-comment.ts
//
// A COMMENT OF THE AUDIT TRAIL AS LINES FOR THE PDF. On the page the comments are drawn as Markdown (components/incident/details/EditableComment.tsx), so the system lines are bold; a PDF cell has no Markdown, so it showed the marks themselves:
// "**ID : D111086 ;&nbsp;&nbsp;&nbsp;New Password : welcome123**". `commentLines` gives what the page shows, line by line: the bold marks and the "&nbsp;" are gone, a password reset's ID and password are two lines and both BOLD (a line that was wholly in ** ** is bold), a Markdown list item is a "- " line, and the "---" line is a rule.
// `plainComment` is the same without the bold: the text a PDF cell holds (the PDF draws the bold lines over it). Pure; tested by lib/pdf-comment.test.ts.

export interface CommentLine { text: string; bold: boolean }

/** The rule between a system part and the person's own part. */
export const RULE = "---";

export function commentLines(text: string | null | undefined): CommentLine[] {
  return String(text ?? "")
    // the reset line: "**ID : X ;&nbsp;&nbsp;&nbsp;New Password : Y**" -> two bold lines
    .replace(/\s*;\s*(?:&nbsp;|\s)*(New Password|Password)\s*:/g, "**\n**$1 :")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map((raw) => {
      const line = raw.replace(/^\s*[*+]\s+/, "- ").replace(/[ \t]+$/, "");
      const whole = /^\s*\*\*(.+)\*\*\s*$/s.exec(line);
      const t = (whole ? whole[1] : line).replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/`([^`]+)`/g, "$1").trim();
      return { text: t, bold: Boolean(whole) && !t.includes("**") };
    })
    // blank lines at the start and the end go
    .filter((l, i, all) => l.text !== "" || (i > 0 && i < all.length - 1 && all.slice(0, i).some((x) => x.text) && all.slice(i + 1).some((x) => x.text)));
}

export const plainComment = (text: string | null | undefined): string => commentLines(text).map((l) => l.text).join("\n");
