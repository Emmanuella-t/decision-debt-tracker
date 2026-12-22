import { cn } from "../../lib/cn";

import { HEAT_FILL, HEAT_TEXT_DARK, HEAT_TEXT_LIGHT } from "./heat-ramp";

const index = (score: number) => Math.round(Math.max(0, Math.min(100, Number.isFinite(score) ? score : 0)));

/** Score 0-100 to a fill colour on ramp A: blue, teal, gold, amber, orange, ember. */
export function heatColor(score: number): string {
  return HEAT_FILL[index(score)];
}

/** The same hue as text: 4.5:1 or more on white ("light") or on ink ("dark"). */
export function heatTextColor(score: number, ground: "light" | "dark" = "light"): string {
  return (ground === "dark" ? HEAT_TEXT_DARK : HEAT_TEXT_LIGHT)[index(score)];
}

/** A bar that fills and warms with the score. The number is always printed with it. */
export function HeatBar({
  score,
  scored = true,
  size = "md",
  showNumber = true,
  className,
}: {
  score: number;
  scored?: boolean;
  size?: "sm" | "md";
  showNumber?: boolean;
  className?: string;
}) {
  if (!scored) {
    return <span className={cn("text-sm text-muted", className)}>Not scored yet</span>;
  }
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn("relative min-w-0 flex-1 overflow-hidden rounded-full bg-line", size === "sm" ? "h-1.5" : "h-2")}
        aria-hidden="true"
      >
        <span
          className="heat-fill absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${Math.max(score, 2)}%`, backgroundColor: heatColor(score) }}
        />
      </span>
      {showNumber ? (
        <span className={cn("num shrink-0 text-ink", size === "sm" ? "text-lg leading-none" : "text-2xl leading-none")}>
          {score}
          <span className="sr-only"> out of 100</span>
        </span>
      ) : null}
    </span>
  );
}
