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
  it("offers two clear choices instead of an empty board", async () => {
    await renderBoard();
    expect(screen.getByRole("heading", { name: "What decision is waiting on you?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add a decision" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Load sample team" })).toBeTruthy();
    expect(screen.queryByText(/sample team\. Its decisions are examples/)).toBeNull();
  });

  it("loads the sample team, marks it as a sample, and shows it on the board", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Load sample team" }));
    expect(screen.getByText("You're looking at a sample team. Its decisions are examples.")).toBeTruthy();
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
    fireEvent.click(screen.getByRole("button", { name: "Load sample team" }));

    fireEvent.click(screen.getByRole("button", { name: "Clear sample team" }));
    const dialog = screen.getByRole("dialog", { name: "Clear the sample team?" });
    expect(within(dialog).getByText("This removes its 6 decisions from this browser. Decisions you added yourself stay.")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("You're looking at a sample team. Its decisions are examples.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear sample team" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Clear sample team" }));
    expect(screen.queryByText("You're looking at a sample team. Its decisions are examples.")).toBeNull();
    expect(screen.getByRole("heading", { name: "What decision is waiting on you?" })).toBeTruthy();
    expect(window.localStorage.getItem("ddt.sample.v1")).toBeNull();
  });
});

describe("board on a phone", () => {
  it("switches stage with buttons that say which one is shown", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("button", { name: "Load sample team" }));
    const group = screen.getByRole("group", { name: "Show stage" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);
    fireEvent.click(buttons[2]);
    expect(buttons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
  });
});

describe("quick start", () => {
  it("lists the app's own answers, with a comma instead of a dash", async () => {
    render(
      <AppStateProvider>
        <QuickStart onClose={() => {}} />
      </AppStateProvider>,
    );
    expect(screen.getByLabelText("Nothing, I'm still thinking it through.")).toBeTruthy();
    expect(document.body.textContent).not.toContain("—");
  });

  it("shows the app's own error when nothing is filled in", async () => {
    render(
      <AppStateProvider>
        <QuickStart onClose={() => {}} />
      </AppStateProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Help me move forward" }));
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
