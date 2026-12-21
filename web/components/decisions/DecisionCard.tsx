import Link from "next/link";
import { activeBlockers } from "../../lib/data/decisions";
import type { DecisionComputed } from "../../lib/data/decisions";
import { blockerGuide } from "../../lib/blockers";
import { formatDisplayDate } from "../../lib/dates";
import type { Decision } from "../../lib/types";
import { cn } from "../../lib/cn";
import { Clock, Hourglass } from "lucide-react";
import { HeatBar } from "../ui/Heat";

function days(n: number) {
  return n === 1 ? "1 day" : `${n} days`;
}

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
  return blockers.length > 1 ? `${label} (+${blockers.length - 1} more)` : label;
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
      className={cn(
        "press lift group block rounded-card border border-line bg-surface p-4 transition-[transform,box-shadow,border-color] duration-200",
        className,
      )}
    >
      <span className="block text-[15px] font-semibold leading-snug text-ink group-hover:underline">{decision.title}</span>
      <HeatBar className="mt-3" score={decision.debt} scored={decision.scored} />
      <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1">
          <Clock size={14} aria-hidden="true" />
          {decision.daysOpen}d<span className="sr-only"> open ({days(decision.daysOpen)})</span>
        </span>
        {decision.overdueDays > 0 ? (
          <span className="font-semibold text-ember-text">
            {decision.overdueDays}d late<span className="sr-only"> ({days(decision.overdueDays)} past target)</span>
          </span>
        ) : decision.dueDate ? (
          <span>
            <span className="sr-only">Target </span>
            {formatDisplayDate(decision.dueDate)}
          </span>
        ) : null}
      </span>
      {waiting ? (
        <span className="mt-2 flex items-start gap-1.5 text-sm text-ink">
          <Hourglass size={14} className="mt-[3px] shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0">
            <span className="sr-only">Waiting on </span>
            {waiting}
          </span>
        </span>
      ) : null}
      {decision.owner || decision.department ? (
        <span className="mt-2 block text-sm text-muted">{[decision.owner, decision.department].filter(Boolean).join(" · ")}</span>
      ) : null}
    </Link>
  );
}
