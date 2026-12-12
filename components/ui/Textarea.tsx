import * as React from "react";
import { cn } from "dsp-shared/cn";
import { applyReplacement, ignoreKey, issueAt } from "@/lib/grammar";
import { useGrammar } from "./grammar/useGrammar";
import { GrammarMirror } from "./grammar/GrammarMirror";
import { GrammarBar } from "./grammar/GrammarBar";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  wrapperClassName?: string;
  /** Grammar and spelling underlines from the plant's LanguageTool server (lib/grammar.ts). On by default; when the server is not set up the box uses the browser's spell check instead. */
  grammar?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      className,
      wrapperClassName,
      required,
      disabled,
      grammar = true,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    const inner = React.useRef<HTMLTextAreaElement | null>(null);
    const setRefs = (el: HTMLTextAreaElement | null) => {
      inner.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    };
    const text = typeof props.value === "string" ? props.value : "";
    const { issues: found, active } = useGrammar(text, grammar && !disabled && typeof props.value === "string");
    const [ignored, setIgnored] = React.useState<ReadonlySet<string>>(new Set());
    const [caret, setCaret] = React.useState(-1);
    const [scrollTop, setScrollTop] = React.useState(0);
    const issues = found.filter((i) => !ignored.has(ignoreKey(i)));
    const here = caret >= 0 ? issueAt(issues, caret) : undefined;
    const apply = (issue: (typeof issues)[number], value: string) => {
      const el = inner.current;
      if (!el) return;
      // set the value the way a person typing would, so the owner's onChange runs
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(el, applyReplacement(el.value, issue, value));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      const end = issue.offset + value.length;
      el.setSelectionRange(end, end);
      setCaret(end);
    };
    const readCaret = (e: React.SyntheticEvent<HTMLTextAreaElement>) => setCaret(e.currentTarget.selectionStart ?? -1);

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
        )}
        <div
          className={cn(
            "field rounded-2xl px-4 py-3",
            error &&
              "border-red-500/60 focus-within:border-red-500 focus-within:shadow-[0_0_0_0.25rem_rgb(239_68_68/0.25)]",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          <div className="relative">
            {active && <GrammarMirror text={text} issues={issues} scrollTop={scrollTop} className={className} />}
            <textarea
              ref={setRefs}
              id={textareaId}
              required={required}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              className={cn(
                "relative block w-full resize-y bg-transparent text-base text-ink outline-none placeholder:text-ink-soft/60 disabled:cursor-not-allowed [scrollbar-gutter:stable]",
                className
              )}
              {...props}
              spellCheck={active ? false : props.spellCheck}
              onScroll={(e) => { setScrollTop(e.currentTarget.scrollTop); props.onScroll?.(e); }}
              onSelect={(e) => { readCaret(e); props.onSelect?.(e); }}
              onKeyUp={(e) => { readCaret(e); props.onKeyUp?.(e); }}
              onClick={(e) => { readCaret(e); props.onClick?.(e); }}
            />
          </div>
        </div>
        {active && <GrammarBar total={issues.length} at={here} onApply={apply} onIgnore={(i) => setIgnored((cur) => new Set(cur).add(ignoreKey(i)))} />}
        {(error || helperText) && (
          <p
            className={cn(
              "mt-1.5 text-xs",
              error
                ? "font-medium text-red-600 dark:text-red-400"
                : "text-ink-soft"
            )}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";
