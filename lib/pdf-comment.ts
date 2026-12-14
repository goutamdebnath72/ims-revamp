// lib/pdf-comment.ts
//
// A COMMENT OF THE AUDIT TRAIL AS PLAIN TEXT FOR THE PDF. On the page the comments are drawn as Markdown (components/incident/details/EditableComment.tsx), so the system lines can be bold; a PDF cell has no Markdown, so it showed the marks themselves:
// "**ID : D111086 ;&nbsp;&nbsp;&nbsp;New Password : welcome123**". This turns the same text into what the page shows, as plain lines: the bold marks and the "&nbsp;" go, a password reset's ID and password are two lines, a Markdown list item is a "- " line.
// Pure; tested by lib/pdf-comment.test.ts.

export function plainComment(text: string | null | undefined): string {
  return String(text ?? "")
    // the reset line: "ID : X ;&nbsp;&nbsp;&nbsp;New Password : Y" -> two lines
    .replace(/\s*;\s*(?:&nbsp;|\s)*(New Password|Password)\s*:/g, "\n$1 :")
    .replace(/&nbsp;/g, " ")
    .replace(/\*\*(.+?)\*\*/gs, "$1")
    .replace(/__(.+?)__/gs, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s*[*+]\s+/gm, "- ")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}
