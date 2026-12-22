"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  needsAttention,
  percentChange,
  priorSnapshot,
  summarize,
} from "../../lib/analytics";
import { OPEN_STAGES } from "../../lib/blockers";
import type { DecisionComputed } from "../../lib/data/decisions";
import { formatDisplayDate, localTodayISO } from "../../lib/dates";
import type { OpenStage } from "../../lib/types";
import { cn } from "../../lib/cn";
import { useAppState } from "../providers/AppState";
import { DecisionCard } from "../decisions/DecisionCard";
import { QuickStart } from "../decisions/QuickStart";
import { FirstVisit } from "./FirstVisit";
import { Plus } from "lucide-react";
import { Mark } from "../brand/Mark";
import { heatColor } from "../ui/Heat";
import { Why } from "../ui/Why";
import { Late } from "../ui/Late";
import { Button } from "../ui/Button";

/** Scored first, highest score first; unrated at the end. */
function byScore(a: DecisionComputed, b: DecisionComputed) {
  if (a.scored !== b.scored) return a.scored ? -1 : 1;
  return (
    b.debt - a.debt ||
    b.overdueDays - a.overdueDays ||
    a.title.localeCompare(b.title)
  );
}

export function DashboardView() {
  const { ready, decisions, snapshots, sampleIds, loadSample } = useAppState();
  const [held, setHeld] = useState(false);
  const [arrive, setArrive] = useState(false);
  const [adding, setAdding] = useState(false);
  const today = localTodayISO();
  const summary = useMemo(() => summarize(decisions, new Date()), [decisions]);
  const attention = useMemo(
    () => needsAttention(summary.open, 3),
    [summary.open],
  );
  const prior = priorSnapshot(snapshots, today, 30);
  const [stage, setStage] = useState<OpenStage>("new");

  // One first-visit tree from the first paint: before storage loads it shows only in a browser
  // marked fresh by the head script, so the hero painted by the server is never swapped out.
  if (!ready || decisions.length === 0 || held)
    return (
      <>
        <div className={ready ? undefined : "fresh-only"}>
          <FirstVisit
            ready={ready}
            onHold={() => setHeld(true)}
            onDone={() => setHeld(false)}
            onSample={() => {
              setArrive(true);
              loadSample();
            }}
          />
        </div>
        {ready ? null : (
          <p className="returning-only text-muted">Loading your decisions…</p>
        )}
      </>
    );
  const onlySample =
    sampleIds.length > 0 && decisions.length === sampleIds.length;

  const columns = OPEN_STAGES.map((item) => ({
    ...item,
    decisions: summary.open
      .filter((decision) => decision.stage === item.value)
      .sort(byScore),
  }));
  const change = prior
    ? percentChange(summary.totalDebt, prior.totalDebt)
    : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <h1 className="sr-only">Board</h1>

      <section
        aria-label="Summary"
        className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.5fr)]"
      >
        <div className="grid min-w-0 grid-cols-3 gap-px bg-line">
          <Figure
            label="Total debt"
            value={summary.totalDebt}
            term="The sum of every open decision's score."
          >
            {change !== null && prior ? (
              <span className={change > 0 ? "text-ember-text" : "text-success"}>
                {change > 0 ? "+" : ""}
                {change}%{" "}
                <span className="font-normal text-muted">
                  since {formatDisplayDate(prior.date)}
                </span>
              </span>
            ) : null}
          </Figure>
          <Figure
            label="Health"
            value={summary.healthScore}
            suffix="/100"
            term="100 × e^(−total debt / 160). It falls as debt piles up."
          />
          <Figure
            label="Overdue"
            value={summary.overdueCount}
            term="Open decisions past their target date."
          />
        </div>
        <div className="min-w-0 bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Decide first</h2>
            <Why name="Why this order?">
              Days past target, then score, then impact.
            </Why>
          </div>
          {attention.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">
              Rate impact and stress to rank these.
            </p>
          ) : (
            <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1">
              {attention.map((decision, index) => (
                <li key={decision.id}>
                  <Link
                    href={`/decisions/${decision.id}`}
                    className="press flex min-h-11 items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-canvas sm:px-2"
                  >
                    <span className="num w-4 shrink-0 text-lg text-muted">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {decision.title}
                    </span>
                    {decision.overdueDays > 0 ? (
                      <Late
                        days={decision.overdueDays}
                        align="end"
                        className="text-sm max-sm:hidden"
                      />
                    ) : null}
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: heatColor(decision.debt) }}
                        aria-hidden="true"
                      />
                      <span className="num w-8 text-right text-xl leading-none">
                        {decision.debt}
                        <span className="sr-only"> out of 100</span>
                      </span>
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
          {summary.unscorableCount} can&apos;t be scored.{" "}
          <Why name="Why can't they be scored?">
            {summary.unscorableCount} saved decision
            {summary.unscorableCount === 1 ? "" : "s"} could not be scored and{" "}
            {summary.unscorableCount === 1 ? "is" : "are"} excluded from these
            totals.
          </Why>
        </p>
      ) : null}
      {summary.unratedCount > 0 ? (
        <p className="-mt-3 text-sm text-muted" role="status">
          {summary.unratedCount} not rated yet.{" "}
          <Why name="What does not rated mean?">
            {summary.unratedCount === 1 ? "It isn't" : "They aren't"} in the
            debt total until impact and stress are set.
          </Why>
        </p>
      ) : null}

      {summary.openCount === 0 ? (
        <AllDecided />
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
                    "press flex min-h-12 flex-col items-center justify-center rounded-md px-1 text-[13px] font-medium leading-tight",
                    stage === column.value
                      ? "bg-ink text-white"
                      : "text-muted hover:text-ink",
                  )}
                >
                  <span className="whitespace-nowrap">{column.label}</span>
                  <span className="num text-base opacity-80">
                    {column.decisions.length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className={cn("grid gap-5 md:grid-cols-3", arrive && "arrive")}>
            {columns.map((column) => (
              <section
                key={column.value}
                aria-labelledby={`col-${column.value}`}
                className={cn(
                  stage === column.value ? "block" : "hidden",
                  "md:block",
                )}
              >
                <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-line-strong pb-2 max-md:sr-only">
                  <h2
                    id={`col-${column.value}`}
                    className="font-display text-2xl font-bold uppercase leading-none tracking-[0.01em]"
                  >
                    {column.label}
                  </h2>
                  <span className="num text-xl leading-none text-muted">
                    {column.decisions.length}
                    <span className="sr-only">
                      {" "}
                      {column.decisions.length === 1 ? "decision" : "decisions"}
                    </span>
                  </span>
                </div>
                {column.decisions.length === 0 ? (
                  <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                    Nothing here.
                    <span className="sr-only"> {column.hint}</span>
                  </p>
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
      {onlySample ? <div aria-hidden="true" className="h-20" /> : null}
      {onlySample ? (
        <div className="float-in pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-5">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="press pointer-events-auto inline-flex min-h-14 items-center gap-2 rounded-full bg-accent px-7 text-lg font-semibold text-white shadow-lift hover:bg-accent-strong"
          >
            <Plus size={20} aria-hidden="true" /> Add yours
          </button>
        </div>
      ) : null}
      {adding ? <QuickStart onClose={() => setAdding(false)} /> : null}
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
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-w-0 flex-col bg-surface p-3 sm:p-5">
      <h2 className="text-sm font-medium leading-tight text-muted">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="press -mx-1 -my-2 inline-flex min-h-11 items-center rounded-md px-1 text-left underline decoration-dotted underline-offset-4 hover:text-ink"
        >
          {label}
          <span className="sr-only">: how it&apos;s worked out</span>
        </button>
      </h2>
      <p className="mt-auto pt-3">
        <span className="num text-4xl leading-none sm:text-5xl xl:text-6xl">
          {value}
        </span>
        {suffix ? (
          <span className="num ml-0.5 text-base text-muted sm:text-lg">
            {suffix}
          </span>
        ) : null}
      </p>
      {children ? <p className="mt-1 text-xs font-medium">{children}</p> : null}
      {open ? (
        <p className="mt-2 text-xs leading-relaxed text-muted">{term}</p>
      ) : null}
    </div>
  );
}

/** Every decision is made: one picture, one line, one button. */
function AllDecided() {
  const [adding, setAdding] = useState(false);
  return (
    <section className="grid justify-items-center gap-4 rounded-card border border-line bg-surface px-6 py-10 text-center">
      <Mark size={56} closed />
      <p className="text-lg font-semibold">All decided.</p>
      <Button onClick={() => setAdding(true)}>Add decision</Button>
      {adding ? <QuickStart onClose={() => setAdding(false)} /> : null}
    </section>
  );
}
