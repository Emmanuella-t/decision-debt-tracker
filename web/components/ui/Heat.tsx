import { cn } from "../../lib/cn";

/**
 * Score 0-100 to a fill colour: Cool Start to amber (mixed in OKLab, so it never
 * swings through purple or green), then amber to Ember (mixed in OKLCH).
 */
export function heatColor(score: number): string {
  const s = Math.max(0, Math.min(100, score));
  if (s <= 50) return `color-mix(in oklab, #E5A23A ${Math.round(s * 2)}%, #3E64D8)`;
  return `color-mix(in oklch, #D9482B ${Math.round((s - 50) * 2)}%, #E5A23A)`;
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
