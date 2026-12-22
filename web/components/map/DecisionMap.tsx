"use client";

import Link from "next/link";
import { CornerDownRight } from "lucide-react";
import { useMemo, useState } from "react";
import { summarize } from "../../lib/analytics";
import { activeBlockers, isValidRecord, withDebt } from "../../lib/data/decisions";
import type { DecisionComputed } from "../../lib/data/decisions";
import type { Decision } from "../../lib/types";
import { cn } from "../../lib/cn";
import { useAppState } from "../providers/AppState";
import { HeatBar } from "../ui/Heat";
import { Why } from "../ui/Why";
import { Mark } from "../brand/Mark";

type Edge = { from: string; to: string };
type Node = { decision: Decision; computed: DecisionComputed | null; depth: number; row: number };

const CARD_W = 248;
const CARD_H = 118;
const GAP_X = 88;
const GAP_Y = 20;

/** Links come only from saved "another decision" blockers that are still active. */
export function dependencyEdges(decisions: Decision[]): Edge[] {
  const ids = new Set(decisions.map((decision) => decision.id));
  const edges: Edge[] = [];
  for (const decision of decisions) {
    if (decision.resolvedDate) continue;
    for (const blocker of activeBlockers(decision)) {
      if (blocker.dependsOnDecisionId && ids.has(blocker.dependsOnDecisionId)) {
        edges.push({ from: blocker.dependsOnDecisionId, to: decision.id });
      }
    }
  }
  return edges;
}

function layout(decisions: Decision[], edges: Edge[], today: Date): Node[] {
  const involved = new Set(edges.flatMap((edge) => [edge.from, edge.to]));
  const byId = new Map(decisions.map((decision) => [decision.id, decision]));
  const depth = new Map<string, number>();
  const visit = (id: string, seen: Set<string>): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const parents = edges.filter((edge) => edge.to === id).map((edge) => edge.from);
    const value = parents.length === 0 ? 0 : Math.max(...parents.map((parent) => visit(parent, seen) + 1));
    depth.set(id, value);
    return value;
  };
  const nodes: Node[] = [];
  const rows = new Map<number, number>();
  [...involved]
    .map((id) => byId.get(id)!)
    .map((decision) => ({ decision, depth: visit(decision.id, new Set()) }))
    .sort((a, b) => a.depth - b.depth || a.decision.title.localeCompare(b.decision.title))
    .forEach(({ decision, depth: d }) => {
      const row = rows.get(d) ?? 0;
      rows.set(d, row + 1);
      const computed = !decision.resolvedDate && isValidRecord(decision) ? withDebt(decision, today) : null;
      nodes.push({ decision, computed, depth: d, row });
    });
  return nodes;
}

export function DecisionMap() {
  const { ready, decisions } = useAppState();
  const [view, setView] = useState<"map" | "list">("map");
  const today = useMemo(() => new Date(), []);
  const edges = useMemo(() => dependencyEdges(decisions), [decisions]);
  const nodes = useMemo(() => layout(decisions, edges, today), [decisions, edges, today]);
  const summary = useMemo(() => summarize(decisions, today), [decisions, today]);

  // The heading paints with the server HTML; only the content waits for saved data.
  if (!ready)
    return (
      <div className="grid gap-5">
        <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">Map</h1>
        <p className="text-muted">Loading the map…</p>
      </div>
    );

  const unlinked = summary.openCount - nodes.filter((node) => !node.decision.resolvedDate).length;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl flex-1">
          <h1 className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-none">Map</h1>
          <Why className="-ml-1.5" name="Where do the arrows come from?" label="How it works">
            Arrows show which decision is waiting on which. They come from blockers of the kind &ldquo;Another decision is blocking it&rdquo;.
          </Why>
        </div>
        {edges.length > 0 ? (
          <button
            type="button"
            onClick={() => setView(view === "map" ? "list" : "map")}
            className="press hidden min-h-11 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-canvas md:inline-flex"
          >
            {view === "map" ? "List" : "Map"}
          </button>
        ) : null}
      </div>

      {edges.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line-strong bg-surface px-5 py-10 text-center">
          <Mark size={48} />
          <p className="text-lg font-semibold">Nothing is waiting on another decision.</p>
          <Link href="/decisions" className="press inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong">
            Link decisions
          </Link>
          <Why name="How do I link decisions?">
            On a decision, add a blocker of the kind &ldquo;Another decision is blocking it&rdquo; and link the decision it waits on. It will show up here.
          </Why>
        </div>
      ) : (
        <>
          <div className={cn(view === "map" ? "hidden md:block" : "hidden")}>
            <MapCanvas nodes={nodes} edges={edges} />
          </div>
          <div className={cn(view === "list" ? "block" : "md:hidden")}>
            <MapList nodes={nodes} edges={edges} />
          </div>
          {unlinked > 0 ? (
            <p className="text-sm text-muted">
              {unlinked} unlinked, not shown.{" "}
              <Link href="/dashboard" className="font-medium text-accent underline">
                See the board
              </Link>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function position(node: Node) {
  return { x: node.depth * (CARD_W + GAP_X), y: node.row * (CARD_H + GAP_Y) };
}

function MapCanvas({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) {
  const byId = new Map(nodes.map((node) => [node.decision.id, node]));
  const width = Math.max(...nodes.map((node) => position(node).x)) + CARD_W;
  const height = Math.max(...nodes.map((node) => position(node).y)) + CARD_H;
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface p-6">
      <div className="relative mx-auto" style={{ width, height }}>
        <svg className="absolute inset-0" width={width} height={height} aria-hidden="true">
          <defs>
            <marker id="map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#596179" />
            </marker>
          </defs>
          {edges.map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            if (!from || !to) return null;
            const a = position(from);
            const b = position(to);
            const x1 = a.x + CARD_W;
            const y1 = a.y + CARD_H / 2;
            const x2 = b.x - 4;
            const y2 = b.y + CARD_H / 2;
            const mid = (x1 + x2) / 2;
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke="#596179"
                strokeWidth="1.5"
                strokeDasharray={from.decision.resolvedDate ? "4 4" : undefined}
                markerEnd="url(#map-arrow)"
              />
            );
          })}
        </svg>
        {nodes.map((node) => {
          const p = position(node);
          return (
            <Link
              key={node.decision.id}
              href={`/decisions/${node.decision.id}`}
              className="press lift absolute flex flex-col justify-between rounded-card border border-line bg-surface p-3.5 transition-[transform,box-shadow,border-color] duration-200"
              style={{ left: p.x, top: p.y, width: CARD_W, height: CARD_H }}
            >
              <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{node.decision.title}</span>
              {node.decision.resolvedDate ? (
                <span className="text-sm font-medium text-success">Made</span>
              ) : (
                <HeatBar size="sm" score={node.computed?.debt ?? 0} scored={Boolean(node.computed?.scored)} />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function MapList({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) {
  const byId = new Map(nodes.map((node) => [node.decision.id, node]));
  const upstream = [...new Set(edges.map((edge) => edge.from))].map((id) => byId.get(id)!);
  return (
    <ul className="grid gap-3">
      {upstream.map((node) => {
        const waiting = edges.filter((edge) => edge.from === node.decision.id).map((edge) => byId.get(edge.to)!);
        return (
          <li key={node.decision.id} className="rounded-card border border-line bg-surface p-4">
            <Link href={`/decisions/${node.decision.id}`} className="inline-flex min-h-11 items-center text-[17px] font-semibold leading-snug hover:underline">
              {node.decision.title}
            </Link>
            {node.decision.resolvedDate ? (
              <p className="mt-1 text-sm font-medium text-success">Made</p>
            ) : (
              <HeatBar className="mt-2 max-w-xs" size="sm" score={node.computed?.debt ?? 0} scored={Boolean(node.computed?.scored)} />
            )}
            <p className="mt-3 text-sm text-muted">
              {waiting.length} waiting on it
            </p>
            <ul className="mt-1.5 grid gap-1.5">
              {waiting.map((item) => (
                <li key={item.decision.id} className="flex items-center gap-3">
                  <CornerDownRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
                  <Link href={`/decisions/${item.decision.id}`} className="inline-flex min-h-11 min-w-0 flex-1 items-center text-[15px] font-medium hover:underline">
                    {item.decision.title}
                  </Link>
                  {item.computed?.scored ? <span className="num text-lg">{item.computed.debt}</span> : null}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
