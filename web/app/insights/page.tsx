"use client";

import { useMemo } from "react";
import { categoryDebt, debtByDepartment, summarize, trendReady } from "../../lib/analytics";
import { useAppState } from "../../components/providers/AppState";
import { TrendChart } from "../../components/dashboard/TrendChart";
import { DepartmentBars } from "../../components/dashboard/DepartmentBars";

const panel = "rounded-card border border-line bg-surface p-5 sm:p-6";

export default function InsightsPage() {
  const { ready, decisions, snapshots } = useAppState();
  const summary = useMemo(() => summarize(decisions, new Date()), [decisions]);
  const categories = useMemo(() => categoryDebt(summary.open), [summary.open]);
  const departments = useMemo(() => debtByDepartment(summary.open), [summary.open]);
  const resolved = decisions.filter((decision) => decision.resolvedDate).length;

  if (!ready) return <p className="text-muted">Loading insights…</p>;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl font-bold uppercase leading-none">Insights</h1>
        <p className="mt-2 text-muted">
          These figures use the web scoring curve and only include decisions saved in this browser. Resolved decisions are left out of current debt.
        </p>
      </header>

      <section aria-label="Totals" className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3">
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Decision health</h2>
          <p className="mt-2">
            <span className="num text-5xl leading-none">{summary.healthScore}</span>
            <span className="num ml-0.5 text-lg text-muted">/100</span>
          </p>
          <p className="mt-2 text-sm text-muted">Higher means less open debt. This uses the web formula, which is not the same as the command-line score.</p>
        </div>
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Average open debt</h2>
          <p className="num mt-2 text-5xl leading-none">{summary.averageDebt}</p>
          <p className="mt-2 text-sm text-muted">
            Average score across {summary.openCount} open {summary.openCount === 1 ? "decision" : "decisions"}.
          </p>
        </div>
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Resolved</h2>
          <p className="num mt-2 text-5xl leading-none">{resolved}</p>
          <p className="mt-2 text-sm text-muted">Kept for history. They do not add to current debt.</p>
        </div>
      </section>

      <section className={panel}>
        <h2 className="text-lg font-semibold">Recorded trend</h2>
        <p className="mono-term mt-0.5">total debt, one snapshot a day</p>
        <div className="mt-4">
          {trendReady(snapshots) ? (
            <TrendChart snapshots={snapshots} />
          ) : (
            <p className="rounded-lg bg-canvas px-4 py-8 text-center text-[15px] text-muted">
              Decision debt trends will appear once historical tracking data becomes available.
              <span className="mt-1 block">A snapshot is saved each day you use the app. A trend needs at least two different days.</span>
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="text-lg font-semibold">Debt by department</h2>
          <div className="mt-4">
            {departments.hasDepartmentData ? (
              <DepartmentBars totalDebt={departments.totalDebt} segments={departments.segments} />
            ) : (
              <p className="text-[15px] text-muted">
                {summary.openCount === 0
                  ? "Department shares will appear when you have unresolved decisions with a debt score."
                  : departments.totalDebt === 0
                    ? "Open decisions are here, but their debt scores are still zero, so there is nothing to split by department."
                    : "Add a department to an open decision to see how unresolved debt is split. Department is stored in this browser and is not part of the command-line database yet."}
              </p>
            )}
          </div>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-semibold">Debt by category</h2>
          {categories.length === 0 ? (
            <p className="mt-4 text-[15px] text-muted">Category totals will appear when an open decision has a debt score.</p>
          ) : (
            <table className="mt-4 w-full text-left text-[15px]">
              <caption className="sr-only">Unresolved debt and decision counts by category</caption>
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 text-right font-medium">Open decisions</th>
                  <th className="py-2 text-right font-medium">Debt points</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((row) => (
                  <tr key={row.category} className="border-b border-line last:border-0">
                    <td className="py-3">{row.category}</td>
                    <td className="py-3 text-right tabular-nums">{row.count}</td>
                    <td className="py-3 text-right tabular-nums">{row.debt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
