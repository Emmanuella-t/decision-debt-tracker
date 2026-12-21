/**
 * The closing ring: an open ring that warms from blue to amber to ember as it
 * goes round, closed at the top by a dot. `closed` draws the gap shut: a made decision.
 */
export function Mark({
  size = 32,
  tone = "light",
  closed = false,
  className,
}: {
  size?: number;
  tone?: "light" | "dark";
  closed?: boolean;
  className?: string;
}) {
  const dot = tone === "dark" ? "#F2F4F8" : "#1B2238";
  const blue = tone === "dark" ? "#6F8FF0" : "#3E64D8";
  return (
    <svg width={size} height={size} viewBox="60 60 80 80" aria-hidden="true" focusable="false" className={className}>
      <g fill="none" strokeWidth="8">
        <path d="M108.8 67.16 A34 34 0 0 1 129.44 117" stroke={blue} />
        <path d="M129.44 117 A34 34 0 0 1 73.95 121.86" stroke="#E5A23A" />
        <path d="M73.95 121.86 A34 34 0 0 1 83 70.56" stroke="#D9482B" />
        {closed ? <path className="mark-gap" pathLength={1} d="M83 70.56 A34 34 0 0 1 108.8 67.16" stroke={dot} /> : null}
      </g>
      {closed ? null : <circle cx="100" cy="66" r="5" fill={dot} />}
    </svg>
  );
}
