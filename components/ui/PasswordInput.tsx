"use client";

// components/ui/PasswordInput.tsx
// The kit's Input for a password, with an eye button at its end that shows or hides what was typed (the button says what it will do, and is not in the way of the Tab order of the form: it is, so a keyboard user can use it too).
import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, type InputProps } from "./Input";

export const PasswordInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type" | "endAdornment">>((props, ref) => {
  const [shown, setShown] = React.useState(false);
  return (
    <Input
      ref={ref}
      {...props}
      type={shown ? "text" : "password"}
      autoComplete={props.autoComplete ?? "current-password"}
      endAdornment={
        <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? "Hide password" : "Show password"} className="dsp-tap grid size-8 cursor-pointer place-items-center rounded-lg text-ink-soft transition hover:bg-primary-500/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
          {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      }
    />
  );
});
PasswordInput.displayName = "PasswordInput";
