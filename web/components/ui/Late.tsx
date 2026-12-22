import { AlarmClock } from "lucide-react";
import { cn } from "../../lib/cn";
import { Hint } from "./Hint";

/** Days past the target date: an alarm icon, the number and "late". Hover or long-press explains it. */
export function Late({ days, className, align }: { days: number; className?: string; align?: "start" | "end" }) {
  return (
    <Hint tip="Days past the target date" align={align} className={cn("shrink-0 font-semibold text-ember-text", className)}>
      <AlarmClock size={14} aria-hidden="true" />
      <span className="whitespace-nowrap">
        <span className="tabular-nums">{days}d</span> late
      </span>
      <span className="sr-only">
        {" "}
        ({days === 1 ? "1 day" : `${days} days`} past target)
      </span>
    </Hint>
  );
}

const SHORT_STAGE = ["New", "Review", "Ready"] as const;

/** Where a decision stands: three pips and a one-word stage. The full stage name is in the tip and for screen readers. */
export function StagePips({ step, label, className }: { step: 0 | 1 | 2; label: string; className?: string }) {
  return (
    <Hint tip={`Stage: ${label}`} className={cn("gap-1.5", className)}>
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span key={index} className={cn("h-1.5 w-4 rounded-full", index <= step ? "bg-ink" : "bg-line-strong")} />
        ))}
      </span>
      <span className="font-medium text-ink" aria-hidden="true">
        {SHORT_STAGE[step]}
      </span>
      <span className="sr-only">{label}</span>
    </Hint>
  );
}
