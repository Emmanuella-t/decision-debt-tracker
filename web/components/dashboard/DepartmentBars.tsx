import type { DepartmentSegment } from "../../lib/analytics";

/** Open debt by department, as ranked bars. Shares are of debt points, not of decisions. */
export function DepartmentBars({
  totalDebt,
  segments,
}: {
  totalDebt: number;
  segments: DepartmentSegment[];
}) {
  const max = Math.max(...segments.map((segment) => segment.debt), 1);
  return (
    <div>
      <ul className="grid gap-3">
        {segments.map((segment) => (
          <li
            key={segment.department}
            className="grid grid-cols-[110px_minmax(0,1fr)_auto] items-center gap-3 text-[15px]"
          >
            <span className="truncate">{segment.department}</span>
            <span
              className="h-3 overflow-hidden rounded-full bg-canvas"
              aria-hidden="true"
            >
              <span
                className="block h-full rounded-full bg-ink"
                style={{ width: `${(segment.debt / max) * 100}%` }}
              />
            </span>
            <span className="text-right tabular-nums text-muted">
              <span className="num text-lg text-ink">{segment.debt}</span> ·{" "}
              {Math.round(segment.share * 100)}%
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">
        Share of {totalDebt} debt points.
      </p>
    </div>
  );
}
