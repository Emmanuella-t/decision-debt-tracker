"use client";

import { useMemo } from "react";
import { categoryDebt, debtByDepartment, summarize, trendReady } from "../../lib/analytics";
import { useAppState } from "../../components/providers/AppState";
import { TrendChart } from "../../components/dashboard/TrendChart";
import { DepartmentBars } from "../../components/dashboard/DepartmentBars";
import { Why } from "../../components/ui/Why";
import { LineChart } from "lucide-react";

const panel = "rounded-card border border-line bg-surface p-5 sm:p-6";

export default function InsightsPage() {
  const { ready, decisions, snapshots } = useAppState();
  const summary = useMemo(() => summarize(decisions, new Date()), [decisions]);
  const categories = useMemo(() => categoryDebt(summary.open), [summary.open]);
  const departments = useMemo(() => debtByDepartment(summary.open), [summary.open]);
  const resolved = decisions.filter((decision) => decision.resolvedDate).length;

  // The heading paints with the server HTML; only the content waits for saved data.
  if (!ready)
    return (
      <div className="grid gap-5">
        <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">Insights</h1>
        <p className="text-muted">Loading insights…</p>
      </div>
    );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <header className="max-w-2xl">
        <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">Insights</h1>
        <Why className="-ml-1.5" name="What do these figures include?" label="What's counted?">
          These figures use the web scoring curve and only include decisions saved in this browser. Resolved decisions are left out of current debt.
        </Why>
      </header>

      <section aria-label="Totals" className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3">
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Health</h2>
          <p className="mt-2">
            <span className="num text-5xl leading-none">{summary.healthScore}</span>
            <span className="num ml-0.5 text-lg text-muted">/100</span>
          </p>
          <p className="mt-2 text-sm text-muted">Higher is better.</p>
          <Why className="-ml-1.5" name="How is decision health worked out?">
            Higher means less open debt. This uses the web formula, which is not the same as the command-line score.
          </Why>
        </div>
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Average debt</h2>
          <p className="num mt-2 text-5xl leading-none">{summary.averageDebt}</p>
          <p className="mt-2 text-sm text-muted">
            Across {summary.openCount} open.
          </p>
        </div>
        <div className="bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">Resolved</h2>
          <p className="num mt-2 text-5xl leading-none">{resolved}</p>
          <p className="mt-2 text-sm text-muted">No longer adds debt.</p>
        </div>
      </section>

      <section className={panel}>
        <h2 className="text-lg font-semibold">Debt over time</h2>
        <div className="mt-4">
          {trendReady(snapshots) ? (
            <TrendChart snapshots={snapshots} />
          ) : (
            <div className="grid justify-items-center gap-2 px-4 py-8 text-center text-[15px] text-muted">
              <LineChart size={28} aria-hidden="true" />
              <p>Come back tomorrow for a trend.</p>
              <Why name="Why is there no trend yet?">A snapshot is saved each day you use the app. A trend needs at least two different days.</Why>
            </div>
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
                  ? "No open, scored decisions yet."
                  : departments.totalDebt === 0
                    ? "Every open score is still zero."
                    : "Add a department to a decision to see this."}
              </p>
            )}
          </div>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-semibold">Debt by category</h2>
          {categories.length === 0 ? (
            <p className="mt-4 text-[15px] text-muted">No open, scored decisions yet.</p>
          ) : (
            <table className="mt-4 w-full text-left text-[15px]">
              <caption className="sr-only">Unresolved debt and decision counts by category</caption>
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 text-right font-medium">Open</th>
                  <th className="py-2 text-right font-medium">Debt</th>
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
