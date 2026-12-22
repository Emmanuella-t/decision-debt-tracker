"use client";

import type { CSSProperties } from "react";
import { Mark } from "../brand/Mark";
import { heatColor } from "../ui/Heat";

/**
 * Plays once, right after a decision is resolved: the heat drains and cools from its
 * colour to calm blue, the score drops away, and the ring closes. Reduced motion
 * shows the end state straight away (the global override shortens every animation).
 */
export function ResolveMoment({ from }: { from: number }) {
  const style = { "--from-w": `${Math.max(from, 2)}%`, "--from-c": heatColor(from) } as CSSProperties;
  return (
    <div className="resolve-moment grid gap-2" style={style}>
      <p className="relative h-14" aria-hidden="true">
        <span className="resolve-score num absolute left-0 top-0 text-6xl leading-none">{from}</span>
        <span className="resolve-made absolute left-0 top-0 flex items-center gap-2">
          <Mark size={48} closed />
          <span className="font-display text-3xl text-ink">Decided</span>
        </span>
      </p>
      <span className="relative block h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <span className="resolve-heat absolute inset-y-0 left-0 rounded-full" />
      </span>
      <p className="text-sm text-muted">No longer adds debt.</p>
      <span className="sr-only" role="status">
        Decided. The score of {from} no longer adds debt.
      </span>
    </div>
  );
}
