import { AlarmClock } from "lucide-react";
import { cn } from "../../lib/cn";

/** Days past the target date: an alarm icon and a number. Screen readers hear the full phrase. */
export function Late({ days, className }: { days: number; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 font-semibold text-ember-text", className)}>
      <AlarmClock size={14} aria-hidden="true" />
      <span className="tabular-nums">{days}d</span>
      <span className="sr-only">
        {" "}
        ({days === 1 ? "1 day" : `${days} days`} past target)
      </span>
    </span>
  );
}

/** Where a decision stands, as three pips. The stage name is for screen readers and the tooltip. */
export function StagePips({ step, label, className }: { step: 0 | 1 | 2; label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} title={label}>
      {[0, 1, 2].map((index) => (
        <span key={index} aria-hidden="true" className={cn("h-1.5 w-4 rounded-full", index <= step ? "bg-ink" : "bg-line-strong")} />
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}
