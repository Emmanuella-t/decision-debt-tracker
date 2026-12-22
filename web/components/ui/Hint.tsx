"use client";

import { useRef, useState } from "react";
import { cn } from "../../lib/cn";

/**
 * Wraps an icon and its short label. Shows `tip` in a small bubble on hover, and on a
 * long press on touch screens. Screen readers already get the full text from the
 * label's sr-only words, so the bubble is hidden from them.
 */
export function Hint({
  tip,
  children,
  className,
  align = "start",
}: {
  tip: string;
  children: React.ReactNode;
  className?: string;
  /** Which edge of the icon the tip lines up with; "end" for icons near the right edge. */
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressed = useRef(false);

  const isTouch = (type: string | undefined) => type === "touch" || type === "pen";
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  return (
    <span
      className={cn("relative inline-flex items-center gap-1 [-webkit-touch-callout:none]", className)}
      onPointerEnter={(event) => !isTouch(event.pointerType) && setOpen(true)}
      onPointerLeave={(event) => {
        if (!isTouch(event.pointerType)) setOpen(false);
        clear();
      }}
      onPointerDown={(event) => {
        if (!isTouch(event.pointerType)) return;
        pressed.current = false;
        clear();
        timer.current = setTimeout(() => {
          pressed.current = true;
          setOpen(true);
        }, 450);
      }}
      onPointerUp={() => {
        clear();
        if (pressed.current) setTimeout(() => setOpen(false), 1600);
      }}
      onPointerCancel={() => {
        clear();
        setOpen(false);
      }}
      onContextMenu={(event) => {
        if (pressed.current) event.preventDefault();
      }}
      onClickCapture={(event) => {
        // A long press shows the tip; it should not also open the link around it.
        if (pressed.current) {
          event.preventDefault();
          event.stopPropagation();
          pressed.current = false;
        }
      }}
    >
      {children}
      {open ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-full z-30 mb-1.5 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-medium text-white shadow-card",
            align === "end" ? "right-0" : "left-0",
          )}
        >
          {tip}
        </span>
      ) : null}
    </span>
  );
}
