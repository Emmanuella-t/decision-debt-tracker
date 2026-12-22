"use client";

import Link from "next/link";
import { useState } from "react";
import { STAGE_LABELS } from "../../lib/blockers";
import { activeBlockers, isBlocked, isValidRecord, withDebt } from "../../lib/data/decisions";
import { formatDisplayDate } from "../../lib/dates";
import { useAppState } from "../providers/AppState";
import { QuickStart } from "./QuickStart";
import { Check, OctagonAlert } from "lucide-react";
import { HeatBar } from "../ui/Heat";
import { Late, StagePips } from "../ui/Late";
import { Hint } from "../ui/Hint";

export function DecisionList() {
  const { ready, decisions } = useAppState();
  const [filter, setFilter] = useState<"open" | "resolved" | "all">("open");
  const [query, setQuery] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);

  const rows = decisions
    .filter((decision) => {
      if (filter === "open") return !decision.resolvedDate;
      if (filter === "resolved") return Boolean(decision.resolvedDate);
      return true;
    })
    .filter((decision) => {
      const haystack = [
        decision.title,
        decision.category,
        decision.department ?? "",
        decision.owner,
        ...decision.blockedWork.map((item) => item.title),
        ...activeBlockers(decision).map((blocker) => blocker.description),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    })
    .map((decision) => ({
      decision,
      score: isValidRecord(decision) ? withDebt(decision, new Date()) : null,
    }));

  // The heading paints with the server HTML; only the content waits for saved data.
  if (!ready)
    return (
      <div className="grid gap-5">
        <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">All decisions</h1>
        <p className="text-muted">Loading decisions…</p>
      </div>
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">All decisions</h1>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search titles, owners, blockers, or waiting work</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="min-h-11 w-full rounded-lg border border-control bg-surface px-4 py-2.5 text-[15px] placeholder:text-muted"
          />
        </label>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-surface p-1" role="group" aria-label="Filter decisions">
          {(["open", "resolved", "all"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`press min-h-11 rounded-md px-4 text-sm font-medium capitalize ${filter === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          {decisions.length === 0 ? "No decisions yet." : "No decisions match this view."}
        </p>
      ) : (
        <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line">
          {rows.map(({ decision, score }) => (
            <li key={decision.id}>
              <Link
                href={`/decisions/${decision.id}`}
                className="group grid gap-x-6 gap-y-2 bg-surface px-4 py-4 transition-colors hover:bg-canvas sm:px-5 md:grid-cols-[minmax(0,1fr)_220px]"
              >
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold leading-snug group-hover:underline">{decision.title}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    {decision.resolvedDate ? null : (
                      <StagePips step={decision.stage === "new" ? 0 : decision.stage === "under_review" ? 1 : 2} label={STAGE_LABELS[decision.stage]} />
                    )}
                    {isBlocked(decision) ? (
                      <Hint tip="Open blockers holding it up" className="font-medium text-ember-text">
                        <OctagonAlert size={14} aria-hidden="true" />
                        <span className="whitespace-nowrap">
                          {activeBlockers(decision).length} {activeBlockers(decision).length === 1 ? "blocker" : "blockers"}
                        </span>
                      </Hint>
                    ) : null}
                    {decision.department || decision.category ? <span>{decision.department || decision.category}</span> : null}
                    {decision.resolvedDate ? <span>{formatDisplayDate(decision.resolvedDate)}</span> : null}
                    {score && score.overdueDays > 0 && !decision.resolvedDate ? (
                      <Late days={score.overdueDays} />
                    ) : null}
                  </span>
                </span>
                <span className="self-center">
                  {decision.resolvedDate ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                      <Check size={16} aria-hidden="true" />
                      Made<span className="sr-only">. No longer adds debt.</span>
                    </span>
                  ) : (
                    <HeatBar score={score?.debt ?? 0} scored={Boolean(score && score.scored)} />
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {wizardOpen ? <QuickStart onClose={() => setWizardOpen(false)} /> : null}
    </div>
  );
}
