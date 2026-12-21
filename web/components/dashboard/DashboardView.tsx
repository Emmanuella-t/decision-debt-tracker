"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { needsAttention, percentChange, priorSnapshot, summarize } from "../../lib/analytics";
import { OPEN_STAGES } from "../../lib/blockers";
import type { DecisionComputed } from "../../lib/data/decisions";
import { formatDisplayDate, localTodayISO } from "../../lib/dates";
import type { OpenStage } from "../../lib/types";
import { cn } from "../../lib/cn";
import { useAppState } from "../providers/AppState";
import { DecisionCard } from "../decisions/DecisionCard";
import { QuickStart } from "../decisions/QuickStart";
import { Mark } from "../brand/Mark";
import { heatColor } from "../ui/Heat";

/** Scored first, highest score first; unrated at the end. */
function byScore(a: DecisionComputed, b: DecisionComputed) {
  if (a.scored !== b.scored) return a.scored ? -1 : 1;
  return b.debt - a.debt || b.overdueDays - a.overdueDays || a.title.localeCompare(b.title);
}

export function DashboardView() {
  const { ready, decisions, snapshots } = useAppState();
  const today = localTodayISO();
  const summary = useMemo(() => summarize(decisions, new Date()), [decisions]);
  const attention = useMemo(() => needsAttention(summary.open, 3), [summary.open]);
  const prior = priorSnapshot(snapshots, today, 30);
  const [stage, setStage] = useState<OpenStage>("new");

  if (!ready) return <p className="text-muted">Loading your decisions…</p>;
  if (decisions.length === 0) return <FirstVisit />;

  const columns = OPEN_STAGES.map((item) => ({
    ...item,
    decisions: summary.open.filter((decision) => decision.stage === item.value).sort(byScore),
  }));
  const change = prior ? percentChange(summary.totalDebt, prior.totalDebt) : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <h1 className="sr-only">Board</h1>

      <section aria-label="Summary" className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.5fr)]">
        <div className="grid min-w-0 grid-cols-3 gap-px bg-line">
          <Figure label="Total debt" value={summary.totalDebt} term="sum of open scores">
            {change !== null && prior ? (
              <span className={change > 0 ? "text-ember-text" : "text-success"}>
                {change > 0 ? "+" : ""}
                {change}% since {formatDisplayDate(prior.date)}
              </span>
            ) : null}
          </Figure>
          <Figure label="Decision health" value={summary.healthScore} suffix="/100" term="100 × e^(−total / 160)" />
          <Figure label="Overdue" value={summary.overdueCount} term="past target date" />
        </div>
        <div className="min-w-0 bg-surface p-4 sm:p-5">
          <h2 className="text-[15px] font-semibold text-ink">Needs attention first</h2>
          <p className="mono-term mt-0.5">overdue time, then score, then impact</p>
          {attention.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">Nothing is scored yet. Rate impact and stress on a decision to see it here.</p>
          ) : (
            <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1">
              {attention.map((decision, index) => (
                <li key={decision.id}>
                  <Link
                    href={`/decisions/${decision.id}`}
                    className="press flex min-h-11 items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-canvas sm:px-2"
                  >
                    <span className="num w-4 shrink-0 text-lg text-muted">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{decision.title}</span>
                    {decision.overdueDays > 0 ? (
                      <span className="hidden shrink-0 text-sm font-semibold text-ember-text sm:inline">{decision.overdueDays} days past target</span>
                    ) : null}
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: heatColor(decision.debt) }} aria-hidden="true" />
                      <span className="num w-8 text-right text-xl leading-none">{decision.debt}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {summary.unscorableCount > 0 ? (
        <p className="text-sm text-warning-text" role="status">
          {summary.unscorableCount} saved decision{summary.unscorableCount === 1 ? "" : "s"} could not be scored and {summary.unscorableCount === 1 ? "is" : "are"} excluded from these totals.
        </p>
      ) : null}
      {summary.unratedCount > 0 ? (
        <p className="-mt-3 text-sm text-muted" role="status">
          {summary.unratedCount} open decision{summary.unratedCount === 1 ? " isn't" : "s aren't"} rated yet, so {summary.unratedCount === 1 ? "it's" : "they're"} not in the debt total.
        </p>
      ) : null}

      {summary.openCount === 0 ? (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <p className="text-lg font-semibold">No open decisions.</p>
          <p className="mt-1 text-muted">Everything here is resolved. Add a decision when the next one comes up.</p>
        </div>
      ) : (
        <>
          <div className="md:hidden" role="group" aria-label="Show stage">
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface p-1">
              {columns.map((column) => (
                <button
                  key={column.value}
                  type="button"
                  aria-pressed={stage === column.value}
                  onClick={() => setStage(column.value)}
                  className={cn(
                    "press min-h-11 rounded-md px-2 text-sm font-medium",
                    stage === column.value ? "bg-ink text-white" : "text-muted hover:text-ink",
                  )}
                >
                  {column.label} <span className="tabular-nums opacity-80">{column.decisions.length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {columns.map((column) => (
              <section
                key={column.value}
                aria-labelledby={`col-${column.value}`}
                className={cn(stage === column.value ? "block" : "hidden", "md:block")}
              >
                <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-line-strong pb-2">
                  <h2 id={`col-${column.value}`} className="font-display text-2xl font-bold uppercase leading-none tracking-[0.01em]">
                    {column.label}
                  </h2>
                  <span className="text-sm text-muted">
                    {column.decisions.length} {column.decisions.length === 1 ? "decision" : "decisions"}
                  </span>
                </div>
                {column.decisions.length === 0 ? (
                  <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">{column.hint}</p>
                ) : (
                  <ul className="grid gap-3">
                    {column.decisions.map((decision) => (
                      <li key={decision.id}>
                        <DecisionCard decision={decision} all={decisions} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Figure({
  label,
  value,
  suffix,
  term,
  children,
}: {
  label: string;
  value: number;
  suffix?: string;
  term: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col bg-surface p-3 sm:p-5">
      <h2 className="text-sm font-medium leading-tight text-muted">{label}</h2>
      <p className="mt-auto pt-3">
        <span className="num text-4xl leading-none sm:text-5xl xl:text-6xl">{value}</span>
        {suffix ? <span className="num ml-0.5 text-base text-muted sm:text-lg">{suffix}</span> : null}
      </p>
      <p className="mono-term mt-2 hidden min-h-[2lh] xl:block">{term}</p>
      {children ? <p className="mt-1 text-xs font-medium">{children}</p> : null}
    </div>
  );
}

function FirstVisit() {
  const { loadSample } = useAppState();
  const [adding, setAdding] = useState(false);
  return (
    <section className="mx-auto grid max-w-2xl gap-6 py-10 text-center sm:py-16">
      <Mark size={64} className="mx-auto" />
      <div>
        <h1 className="font-display text-5xl font-bold uppercase leading-[0.95] sm:text-6xl">What decision is waiting on you?</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">Add one decision to start, or look around with a sample team first.</p>
      </div>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="press inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-6 font-semibold text-white hover:bg-accent-strong"
        >
          Add a decision
        </button>
        <button
          type="button"
          onClick={loadSample}
          className="press inline-flex min-h-12 items-center justify-center rounded-lg border border-line-strong bg-surface px-6 font-semibold text-ink hover:bg-canvas"
        >
          Load sample team
        </button>
      </div>
      <p className="text-sm text-muted">Everything stays in this browser. No account, and your decisions are never sent to a server.</p>
      {adding ? <QuickStart onClose={() => setAdding(false)} /> : null}
    </section>
  );
}
