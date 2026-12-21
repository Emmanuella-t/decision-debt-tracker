/**
 * A sample team, for looking around before adding your own decisions.
 *
 * Every sample decision is saved through the app's normal `commitDecision`,
 * so it is validated and scored exactly like a decision you add yourself.
 * Which decisions came from the sample is remembered under its own key, so
 * "Clear sample team" removes only those and nothing you added.
 */
import { commitDecision, emptyDraft, newBlockerDraft } from "./data/decisions";
import { addISODays } from "./dates";
import type { BlockerType, Decision, DecisionDraft, DecisionStage } from "./types";

export const SAMPLE_STORAGE_KEY = "ddt.sample.v1";

type MemoryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type SampleBlocker = { type: BlockerType; description: string; resolvesWhen?: string; owner?: string; dependsOn?: string };

type SampleDecision = {
  key: string;
  title: string;
  department: string;
  category: string;
  owner: string;
  impact: number;
  stress: number;
  /** Days before today that it was created. */
  openedDaysAgo: number;
  /** Target date, in days from the created date. */
  targetAfterDays?: number;
  stage: Exclude<DecisionStage, "resolved">;
  blockers: SampleBlocker[];
};

/** Upstream decisions come first, so links point at decisions that already exist. */
export const SAMPLE_TEAM: SampleDecision[] = [
  {
    key: "payments",
    title: "Which payment provider do we launch with?",
    department: "Engineering",
    category: "Vendors",
    owner: "Engineering lead",
    impact: 4,
    stress: 4,
    openedDaysAgo: 38,
    targetAfterDays: 21,
    stage: "under_review",
    blockers: [
      {
        type: "waiting_for_approval",
        description: "Finance has to approve the contract terms.",
        resolvesWhen: "Finance signs off on the terms.",
        owner: "Finance lead",
      },
    ],
  },
  {
    key: "checkout",
    title: "Which checkout design do we ship?",
    department: "Product",
    category: "Launch",
    owner: "Design lead",
    impact: 3,
    stress: 3,
    openedDaysAgo: 24,
    targetAfterDays: 21,
    stage: "under_review",
    blockers: [{ type: "dependency", description: "The payment provider decision", dependsOn: "payments" }],
  },
  {
    key: "pricing",
    title: "What pricing copy goes on the plans page?",
    department: "Marketing",
    category: "Launch",
    owner: "Marketing lead",
    impact: 3,
    stress: 2,
    openedDaysAgo: 24,
    targetAfterDays: 28,
    stage: "new",
    blockers: [{ type: "dependency", description: "The payment provider decision", dependsOn: "payments" }],
  },
  {
    key: "analytics",
    title: "Which analytics tool do we keep?",
    department: "Engineering",
    category: "Vendors",
    owner: "Data lead",
    impact: 2,
    stress: 3,
    openedDaysAgo: 15,
    targetAfterDays: 25,
    stage: "under_review",
    blockers: [{ type: "difficult_tradeoffs", description: "Each tool covers part of what we need, and neither covers all of it." }],
  },
  {
    key: "checklist",
    title: "Who owns the launch checklist?",
    department: "Operations",
    category: "Process",
    owner: "",
    impact: 3,
    stress: 3,
    openedDaysAgo: 9,
    stage: "new",
    blockers: [{ type: "ownership_unclear", description: "Product and Operations both expect the other to own it." }],
  },
  {
    key: "waitlist",
    title: "Do we need a beta waitlist?",
    department: "Marketing",
    category: "Launch",
    owner: "Marketing lead",
    impact: 2,
    stress: 2,
    openedDaysAgo: 5,
    stage: "ready_to_decide",
    blockers: [],
  },
];

function sampleDraft(item: SampleDecision, today: string, ids: Map<string, string>): DecisionDraft {
  const createdDate = addISODays(today, -item.openedDaysAgo) ?? today;
  const dueDate = item.targetAfterDays === undefined ? "" : addISODays(createdDate, item.targetAfterDays) ?? "";
  return {
    ...emptyDraft(createdDate),
    title: item.title,
    department: item.department,
    category: item.category,
    owner: item.owner,
    impact: item.impact,
    stress: item.stress,
    dueDate,
    stage: item.stage,
    blockers: item.blockers.map((blocker) => ({
      ...newBlockerDraft(blocker.type, createdDate),
      description: blocker.description,
      resolvesWhen: blocker.resolvesWhen ?? "",
      owner: blocker.owner ?? "",
      dependsOnDecisionId: blocker.dependsOn ? ids.get(blocker.dependsOn) ?? "" : "",
    })),
  };
}

/** Adds the sample team in front of the existing decisions. Returns the new list and the sample ids. */
export function addSampleTeam(decisions: Decision[], today: string): { next: Decision[]; ids: string[] } {
  const ids = new Map<string, string>();
  let next = decisions;
  for (const item of SAMPLE_TEAM) {
    next = commitDecision(next, sampleDraft(item, today, ids), { today });
    ids.set(item.key, next[0].id);
  }
  return { next, ids: [...ids.values()] };
}

/** Removes only the decisions that came from the sample. */
export function withoutSample(decisions: Decision[], sampleIds: string[]): Decision[] {
  const sample = new Set(sampleIds);
  return decisions.filter((decision) => !sample.has(decision.id));
}

function storageOrNull(storage?: MemoryStorage): MemoryStorage | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

export function loadSampleIds(storage?: MemoryStorage): string[] {
  const target = storageOrNull(storage);
  if (!target) return [];
  try {
    const parsed: unknown = JSON.parse(target.getItem(SAMPLE_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function saveSampleIds(ids: string[], storage?: MemoryStorage) {
  const target = storageOrNull(storage);
  if (!target) return;
  if (ids.length === 0) target.removeItem(SAMPLE_STORAGE_KEY);
  else target.setItem(SAMPLE_STORAGE_KEY, JSON.stringify(ids));
}

/** Sample ids that still match a saved decision. */
export function presentSampleIds(decisions: Decision[], sampleIds: string[]): string[] {
  const existing = new Set(decisions.map((decision) => decision.id));
  return sampleIds.filter((id) => existing.has(id));
}
