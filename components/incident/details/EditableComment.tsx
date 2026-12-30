"use client";

// components/incident/details/EditableComment.tsx
// THE WORDS OF ONE AUDIT ENTRY, and the pencil that edits them. An entry may hold a system part (for example the tasks of a referral), a line, and the person's own part; only the person's part is edited (lib/incident-update.ts splits and joins them). Who may edit, and when, is lib/incident-view-rules.ts (commentEditRule). Comments are drawn as Markdown with NO raw HTML: they are typed by employees and read by admins (raw HTML would run in the admin's session).
import * as React from "react";
import { useSession } from "next-auth/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Pencil, Save, X } from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { Badge, Button, Textarea, Tooltip } from "@/components/ui";
import { commentEditRule } from "@/lib/incident-view-rules";
import { joinComment, splitComment } from "@/lib/incident-update";
import type { AuditEntryDTO } from "@/lib/types";

const Lines = ({ text }: { text: string }) => (
  <>
    {text.split("\n").map((line, i) => (
      <ReactMarkdown key={i} remarkPlugins={[remarkGfm]}>{line}</ReactMarkdown>
    ))}
  </>
);

export function EditableComment({ entry, incidentStatus, onSave }: { entry: AuditEntryDTO; incidentStatus: string; onSave: (newComment: string) => unknown }) {
  const { data: session } = useSession();
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const [editing, setEditing] = React.useState(false);
  const [text, setText] = React.useState("");
  const rule = commentEditRule(entry, session?.user?.name, incidentStatus);
  const { system, user } = splitComment(entry.comment);

  if (editing) {
    const unchanged = !text.trim() || text.trim() === user.trim();
    return (
      <div className="mt-2 space-y-2.5">
        <Textarea label="Edit your comment" rows={4} value={text} onChange={(e) => setText(e.target.value)} autoFocus spellCheck={isSpellcheckEnabled} />
        <div className="flex flex-wrap gap-2">
          <Button once size="sm" onClick={() => { const work = onSave(joinComment(entry.comment, text)); setEditing(false); return work; }} disabled={unchanged}><Save className="size-4" aria-hidden />Save</Button>
          <Button size="sm" variant="outline" onClick={() => setEditing(false)}><X className="size-4" aria-hidden />Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="group/comment flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1 text-sm leading-relaxed text-ink-soft [&_a]:text-primary-700 [&_a]:underline dark:[&_a]:text-primary-300 [&_li]:ml-5 [&_li]:list-disc [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:break-words">
        {system && <Lines text={system} />}
        {system && user && <hr className="my-2 border-t border-dashed border-line" />}
        {user && <Lines text={user} />}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {entry.isEdited && <Badge tone="neutral">Edited</Badge>}
        <Tooltip content={rule.why}>
          <span>
            <button
              type="button"
              disabled={!rule.allowed}
              onClick={() => { setText(user); setEditing(true); }}
              aria-label={rule.why}
              className="dsp-tap grid size-8 cursor-pointer place-items-center rounded-lg text-ink-soft opacity-30 transition hover:bg-primary-500/10 hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary-500 enabled:opacity-100 enabled:@2xl:opacity-0 enabled:@2xl:group-hover/comment:opacity-100 enabled:@2xl:focus-visible:opacity-100 disabled:cursor-not-allowed"
            >
              <Pencil className="size-4" aria-hidden />
            </button>
          </span>
        </Tooltip>
      </div>
    </div>
  );
}
