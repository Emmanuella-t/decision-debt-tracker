import Link from "next/link";
import { activeBlockers } from "../../lib/data/decisions";
import type { DecisionComputed } from "../../lib/data/decisions";
import { blockerGuide } from "../../lib/blockers";
import { formatDisplayDate } from "../../lib/dates";
import type { Decision } from "../../lib/types";
import { cn } from "../../lib/cn";
import { Flag, Hourglass } from "lucide-react";
import { HeatBar, heatColor } from "../ui/Heat";
import type { CSSProperties } from "react";
import { Hint } from "../ui/Hint";
import { Late } from "../ui/Late";

/** What it's waiting on, in plain words: the linked decision's title when there is one. */
export function waitingOn(decision: Decision, all: Decision[]): string | null {
  const blockers = activeBlockers(decision);
  if (blockers.length === 0) return null;
  const linked = blockers.find((blocker) => blocker.dependsOnDecisionId);
  if (linked) {
    const upstream = all.find((item) => item.id === linked.dependsOnDecisionId);
    if (upstream) return `“${upstream.title}”`;
  }
  const first = blockers[0];
  const label = first.description.trim() || blockerGuide(first.type).label;
  return blockers.length > 1
    ? `${label} (+${blockers.length - 1} more)`
    : label;
}

export function DecisionCard({
  decision,
  all,
  className,
}: {
  decision: DecisionComputed;
  all: Decision[];
  className?: string;
}) {
  const waiting = waitingOn(decision, all);
  return (
    <Link
      href={`/decisions/${decision.id}`}
      style={{ "--card-heat": heatColor(decision.debt) } as CSSProperties}
      className={cn(
        "press lift group block rounded-card border border-line bg-surface p-4 transition-[transform,box-shadow,border-color] duration-200",
        className,
      )}
    >
      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:underline">
        {decision.title}
      </span>
      <HeatBar
        className="mt-3"
        score={decision.debt}
        scored={decision.scored}
      />
      {decision.overdueDays > 0 || decision.dueDate ? (
        <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          {decision.overdueDays > 0 ? (
            <Late days={decision.overdueDays} />
          ) : decision.dueDate ? (
            <Hint tip="Target date">
              <Flag size={14} aria-hidden="true" />
              <span className="whitespace-nowrap">
                Target {formatDisplayDate(decision.dueDate)}
              </span>
            </Hint>
          ) : null}
        </span>
      ) : null}
      {waiting ? (
        <span className="mt-2 flex items-start gap-1.5 text-sm text-ink">
          <Hint
            tip="What it's waiting on"
            className="mt-[3px] shrink-0 text-muted"
          >
            <Hourglass size={14} aria-hidden="true" />
          </Hint>
          <span className="min-w-0">
            <span
              className={
                waiting.startsWith("\u201c") ? "text-muted" : "sr-only"
              }
            >
              Waiting on{" "}
            </span>
            {waiting}
          </span>
        </span>
      ) : null}
    </Link>
  );
}
