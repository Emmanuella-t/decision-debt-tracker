// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { DashboardView } from "../dashboard/DashboardView";
import { AppShell } from "../shell/AppShell";
import { QuickStart } from "../decisions/QuickStart";
import { AppStateProvider } from "../providers/AppState";
import { HeatBar } from "../ui/Heat";
import SettingsPage from "../../app/settings/page";
import { commitDecision, emptyDraft, loadDecisionStore, saveDecisions } from "../../lib/data/decisions";
import { localTodayISO } from "../../lib/dates";

function saved(): { title: string }[] {
  return loadDecisionStore().decisions;
}

async function renderBoard() {
  render(
    <AppShell>
      <DashboardView />
    </AppShell>,
  );
  // The store is read after hydration, on the next tick.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
});

describe("first visit", () => {
  it("asks two ratings and projects the real score if it stays open", async () => {
    const { projectDebt } = await import("../dashboard/FirstVisit");
    await renderBoard();
    fireEvent.change(screen.getByRole("textbox", { name: "What have you been putting off?" }), { target: { value: "Which laptop to buy" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: "How much does it matter?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "4 of 5" }));
    expect(screen.getByRole("heading", { name: "How heavy does it feel?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "2 of 5" }));
    expect(screen.getByText("If it stays open")).toBeTruthy();
    const expected = projectDebt(4, 2);
    for (const item of expected) expect(screen.getByText(item.when)).toBeTruthy();
    expect(expected[3].score).toBeGreaterThan(expected[1].score);
    const stored = window.localStorage.getItem("ddt.decisions.v3") ?? "";
    expect(stored).toContain("Which laptop to buy");
    expect(stored).toMatch(/"impact":4/);
    expect(stored).toMatch(/"stress":2/);
  });

  it("keeps the app's title message and lets you skip the ratings", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("alert").textContent?.length).toBeGreaterThan(0);
    fireEvent.change(screen.getByRole("textbox", { name: "What have you been putting off?" }), { target: { value: "Which laptop to buy" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    const stored = window.localStorage.getItem("ddt.decisions.v3") ?? "";
    expect(stored).toContain("Which laptop to buy");
    expect(stored).toMatch(/"impact":null/);
  });

  it("offers two clear choices instead of an empty board", async () => {
    await renderBoard();
    expect(screen.getByRole("heading", { name: "What have you been putting off?" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "What have you been putting off?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Or explore a sample team" })).toBeTruthy();
    expect(screen.queryByText(/Sample team\. Examples only/)).toBeNull();
  });

  it("loads the sample team, marks it as a sample, and shows it on the board", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Or explore a sample team" }));
    expect(screen.getByText("Sample team. Examples only.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "New" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Under review" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ready to decide" })).toBeTruthy();
    expect(screen.getAllByText("Which payment provider do we launch with?").length).toBeGreaterThan(0);
    expect(JSON.parse(window.localStorage.getItem("ddt.sample.v1") ?? "[]")).toHaveLength(6);
  });
});

describe("clearing the sample team", () => {
  it("keeps a decision you added yourself, from Settings", async () => {
    const today = localTodayISO();
    saveDecisions(commitDecision([], { ...emptyDraft(today), title: "Should we move the offsite to March?" }, { today }));
    render(
      <AppShell>
        <SettingsPage />
      </AppShell>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    fireEvent.click(screen.getByRole("button", { name: "Load sample team" }));
    expect(saved()).toHaveLength(7);

    fireEvent.click(screen.getAllByRole("button", { name: "Clear sample team" })[0]);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Clear sample team" }));
    const left = saved();
    expect(left.map((decision) => decision.title)).toEqual(["Should we move the offsite to March?"]);
  });

  it("deletes everything only after a second, explicit confirmation", async () => {
    const today = localTodayISO();
    saveDecisions(commitDecision([], { ...emptyDraft(today), title: "Should we move the offsite to March?" }, { today }));
    render(
      <AppShell>
        <SettingsPage />
      </AppShell>,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete all decisions" }));
    const dialog = screen.getByRole("dialog", { name: "Delete all decisions in this browser?" });
    expect(within(dialog).getByText("This can't be undone.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(saved()).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Delete all decisions" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete all" }));
    expect(saved()).toHaveLength(0);
  });

  it("removes the sample after confirming, and keeps it when you choose Keep it", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Or explore a sample team" }));

    fireEvent.click(screen.getByRole("button", { name: "Clear sample team" }));
    const dialog = screen.getByRole("dialog", { name: "Clear the sample team?" });
    expect(within(dialog).getByText("Removes its 6 example decisions. Yours stay.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Sample team. Examples only.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear sample team" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Clear sample team" }));
    expect(screen.queryByText("Sample team. Examples only.")).toBeNull();
    expect(screen.getByRole("heading", { name: "What have you been putting off?" })).toBeTruthy();
    expect(window.localStorage.getItem("ddt.sample.v1")).toBeNull();
  });
});

describe("board on a phone", () => {
  it("switches stage with buttons that say which one is shown", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Or explore a sample team" }));
    const group = screen.getByRole("group", { name: "Show stage" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);
    fireEvent.click(buttons[2]);
    expect(buttons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
  });
});

describe("quick start", () => {
  it("lists short answers with no em dash", async () => {
    render(
      <AppStateProvider>
        <QuickStart onClose={() => {}} />
      </AppStateProvider>,
    );
    expect(screen.getByLabelText(/^Thinking/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("—");
  });

  it("shows the app's own error when nothing is filled in", async () => {
    render(
      <AppStateProvider>
        <QuickStart onClose={() => {}} />
      </AppStateProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("Write what you're trying to decide.")).toBeTruthy();
  });
});

describe("heat bar", () => {
  it("always prints the number, and says when a decision isn't scored", () => {
    const { rerender } = render(<HeatBar score={63} />);
    expect(screen.getByText("63")).toBeTruthy();
    expect(screen.getByText("out of 100")).toBeTruthy();
    rerender(<HeatBar score={0} scored={false} />);
    expect(screen.getByText("Not scored yet")).toBeTruthy();
  });
});

describe("resolve moment and Why", () => {
  it("announces the made decision and draws the closed ring", async () => {
    const { ResolveMoment } = await import("../decisions/ResolveMoment");
    const { container } = render(<ResolveMoment from={63} />);
    expect(screen.getByRole("status").textContent).toContain("Decided. The score of 63 no longer adds debt.");
    expect(container.querySelector(".mark-gap")).toBeTruthy();
    expect(container.querySelector("circle")).toBeNull();
  });

  it("keeps the explanation hidden until asked for", async () => {
    const { Why } = await import("../ui/Why");
    render(<Why name="Why this order?">Days past target, then score, then impact.</Why>);
    const button = screen.getByRole("button", { name: "Why this order?" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Days past target, then score, then impact.")).toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Days past target, then score, then impact.")).toBeTruthy();
  });
});

describe("icon hints", () => {
  it("shows the tip on hover and on a long press, with the full words for screen readers", async () => {
    const { Late } = await import("../ui/Late");
    const { container } = render(<Late days={17} />);
    const hint = container.firstElementChild as HTMLElement;
    expect(hint.textContent).toContain("17d late");
    expect(hint.textContent).toContain("(17 days past target)");
    fireEvent.pointerEnter(hint, { pointerType: "mouse" });
    expect(screen.getByText("Days past the target date")).toBeTruthy();
    fireEvent.pointerLeave(hint, { pointerType: "mouse" });
    expect(screen.queryByText("Days past the target date")).toBeNull();
    vi.useFakeTimers();
    fireEvent(hint, Object.assign(new MouseEvent("pointerdown", { bubbles: true }), { pointerType: "touch" }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText("Days past the target date")).toBeTruthy();
    vi.useRealTimers();
  });
});
