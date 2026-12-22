"use client";

import { useId, useState } from "react";
import { cn } from "../../lib/cn";

/**
 * A small "Why?" (or "Details") toggle. The explanation stays hidden until asked for;
 * screen readers get the button's full name and the panel when it opens.
 */
export function Why({
  children,
  label = "Why?",
  name,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  label?: string;
  /** Full accessible name, e.g. "Why is this first?" */
  name?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className={cn("inline", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={name}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "press inline-flex min-h-11 items-center rounded-md px-1.5 text-sm font-medium underline decoration-dotted underline-offset-4",
          tone === "dark" ? "text-white/85 hover:text-white" : "text-accent hover:text-accent-strong",
        )}
      >
        {label}
      </button>
      {open ? (
        <span id={id} className={cn("mt-1 block max-w-prose text-sm leading-relaxed", tone === "dark" ? "text-white/85" : "text-muted")}>
          {children}
        </span>
      ) : null}
    </span>
  );
}
