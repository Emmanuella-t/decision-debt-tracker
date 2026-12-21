import { describe, expect, it } from "vitest";
import { summarize } from "./analytics";
import { commitDecision, emptyDraft, loadDecisionStore, saveDecisions } from "./data/decisions";
import { SAMPLE_TEAM, addSampleTeam, loadSampleIds, presentSampleIds, saveSampleIds, withoutSample } from "./sample-team";

class MemoryStore {
  map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

const today = "2026-12-21";

describe("sample team", () => {
  it("saves every sample decision through the normal validation", () => {
    const { next, ids } = addSampleTeam([], today);
    expect(next).toHaveLength(SAMPLE_TEAM.length);
    expect(ids).toHaveLength(SAMPLE_TEAM.length);
    expect(new Set(next.map((decision) => decision.title))).toEqual(new Set(SAMPLE_TEAM.map((item) => item.title)));
  });

  it("links the waiting decisions to the real payment decision", () => {
    const { next } = addSampleTeam([], today);
    const payments = next.find((decision) => decision.title.startsWith("Which payment provider"))!;
    const waiting = next.filter((decision) => decision.blockers.some((blocker) => blocker.dependsOnDecisionId === payments.id));
    expect(waiting.map((decision) => decision.title).sort()).toEqual([
      "What pricing copy goes on the plans page?",
      "Which checkout design do we ship?",
    ]);
  });

  it("is scored by the existing scoring code", () => {
    const { next } = addSampleTeam([], today);
    const summary = summarize(next, new Date(2026, 11, 21));
    expect(summary.openCount).toBe(6);
    expect(summary.unratedCount).toBe(0);
    expect(summary.totalDebt).toBeGreaterThan(0);
    expect(summary.overdueCount).toBeGreaterThan(0);
  });

  it("keeps decisions you added yourself when the sample is cleared", () => {
    const mine = commitDecision([], { ...emptyDraft(today), title: "Should we move the offsite to March?" }, { today });
    const { next, ids } = addSampleTeam(mine, today);
    const cleared = withoutSample(next, ids);
    expect(cleared.map((decision) => decision.title)).toEqual(["Should we move the offsite to March?"]);
  });

  it("survives a save and reload, and a cleared sample leaves no dangling links", () => {
    const store = new MemoryStore();
    const { next, ids } = addSampleTeam([], today);
    saveDecisions(next, store);
    saveSampleIds(ids, store);
    expect(loadSampleIds(store)).toEqual(ids);
    expect(loadDecisionStore(store).decisions).toHaveLength(6);

    // Keep one sample decision that waits on the payment decision, as if it had been edited.
    const payments = next.find((decision) => decision.title.startsWith("Which payment provider"))!;
    const checkout = next.find((decision) => decision.title.startsWith("Which checkout design"))!;
    saveDecisions(withoutSample(next, [payments.id]), store);
    const reloaded = loadDecisionStore(store).decisions.find((decision) => decision.id === checkout.id)!;
    expect(reloaded.blockers.every((blocker) => blocker.dependsOnDecisionId === null)).toBe(true);
    expect(presentSampleIds(loadDecisionStore(store).decisions, ids)).toHaveLength(5);

    saveSampleIds([], store);
    expect(store.getItem("ddt.sample.v1")).toBeNull();
  });

  it("ignores unreadable sample markers", () => {
    const store = new MemoryStore();
    store.setItem("ddt.sample.v1", "{not json");
    expect(loadSampleIds(store)).toEqual([]);
  });
});
