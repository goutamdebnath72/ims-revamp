"use client";

// components/raise/TitleDescriptionCard.tsx
//
// CARD 2 OF THE RAISE INCIDENT PAGE: the job title (with its letter counter), the detailed description and the optional pictures. It was part of RaiseIncidentForm; now it is a card of its own that gets what it shows and tells the form what changed.
// The shell (colour, icon, heading, badge) is the shared RaiseCard; the job title limit is JOB_TITLE_MAX (lib/raise-rules.ts), written once.

import { CircleHelp, FileText, LockKeyhole, Sparkles } from "lucide-react";
import InfoTooltip from "@/components/InfoTooltip";
import { Badge, Input, Textarea } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ImageAttachments } from "@/components/raise/ImageAttachments";
import type { FlowStepOptions } from "@/components/raise/shared/useFlowStep";
import { RaiseCard } from "@/components/raise/shared/RaiseCard";
import type { PreparedImage } from "@/components/raise/types";
import { JOB_TITLE_MAX } from "@/lib/raise-rules";

export interface TitleDescriptionCardProps {
  /** Step 1 is complete: the card is open for typing. */
  unlocked: boolean;
  /** Both fields are filled in properly. */
  valid: boolean;
  jobTitle: string;
  description: string;
  errors: Record<string, string>;
  onChange: (name: "jobTitle" | "description", value: string) => void;
  onBlur: (name: "jobTitle" | "description", value: string) => void;
  images: PreparedImage[];
  onImagesChange: (next: PreparedImage[]) => void;
  /** The card's place in the page's flow of glowing parts (components/raise/shared/useFlowStep.ts). */
  flow?: FlowStepOptions;
}

export function TitleDescriptionCard({ unlocked, valid, jobTitle, description, errors, onChange, onBlur, images, onImagesChange, flow }: TitleDescriptionCardProps) {
  return (
    <RaiseCard
      id="raise-anchor-card-2"
      tone="violet"
      icon={FileText}
      step={2}
      title="Title & Description"
      subtitle="Short job title and detailed symptom description"
      locked={!unlocked}
      flow={flow}
      aside={
        <Badge tone={!unlocked ? "neutral" : valid ? "success" : "info"}>
          {!unlocked && <LockKeyhole className="size-3" />}
          {!unlocked ? "Complete Step 1 to Unlock" : valid ? "Complete" : "Step 2 Active"}
        </Badge>
      }
    >
      <fieldset
        disabled={!unlocked}
        className={cn(
          "relative m-0 mt-5 min-w-0 space-y-5 border-0 p-0 transition-opacity duration-200",
          !unlocked && "pointer-events-none select-none opacity-55"
        )}
      >
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="raise-job-title"
                className="text-sm font-semibold text-ink"
              >
                Job Title <span className="text-red-500">*</span>
              </label>
              <InfoTooltip
                title={
                  <div>
                    <p className="font-bold text-ink">Subject Line Tip</p>
                    <p className="mt-1 text-ink-soft">
                      Think of this as the <strong>Subject Line</strong> of
                      an email. Provide a concise, clear summary (max {JOB_TITLE_MAX}
                      characters).
                    </p>
                  </div>
                }
              >
                <button
                  type="button"
                  aria-label="Job Title guidance"
                  className="text-ink-soft transition hover:text-primary-600 dark:hover:text-sky-300"
                >
                  <CircleHelp className="size-4" />
                </button>
              </InfoTooltip>
            </div>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-mono text-[0.6875rem] font-bold",
                jobTitle.length >= JOB_TITLE_MAX - 3
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-sky-500/12 text-ink-soft"
              )}
            >
              {jobTitle.length} / {JOB_TITLE_MAX}
            </span>
          </div>
          <Input
            id="raise-job-title"
            name="jobTitle"
            required
            maxLength={JOB_TITLE_MAX}
            placeholder="Brief headline of the problem"
            value={jobTitle}
            onChange={(e) => onChange("jobTitle", e.target.value)}
            onBlur={(e) => onBlur("jobTitle", e.target.value)}
            error={errors.jobTitle}
            icon={<Sparkles className="size-4" />}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="raise-description"
                className="text-sm font-semibold text-ink"
              >
                Detailed Description{" "}
                <span className="text-red-500">*</span>
              </label>
              <InfoTooltip
                title={
                  <div>
                    <p className="font-bold text-ink">Description Tip</p>
                    <p className="mt-1 text-ink-soft">
                      Think of this as the <strong>Body</strong> of an
                      email. Include error messages, affected system/asset,
                      and any steps already tried.
                    </p>
                  </div>
                }
              >
                <button
                  type="button"
                  aria-label="Detailed Description guidance"
                  className="text-ink-soft transition hover:text-primary-600 dark:hover:text-sky-300"
                >
                  <CircleHelp className="size-4" />
                </button>
              </InfoTooltip>
            </div>
            <span className="text-[0.6875rem] font-medium text-ink-soft">
              {description.trim().length} characters
            </span>
          </div>
          <Textarea
            id="raise-description"
            name="description"
            required
            rows={5}
            placeholder="Describe exact symptoms, error codes, workstation/IP/printer details, or steps already tried..."
            value={description}
            onChange={(e) => onChange("description", e.target.value)}
            onBlur={(e) => onBlur("description", e.target.value)}
            error={errors.description}
          />
        </div>

        <ImageAttachments images={images} onChange={onImagesChange} />
      </fieldset>
    </RaiseCard>
  );
}
