"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Mark } from "../brand/Mark";
import { heatColor, heatTextColor } from "../ui/Heat";
import { useAppState } from "../providers/AppState";
import { computeDebt } from "../../lib/scoring";
import { localTodayISO } from "../../lib/dates";
import { draftFromQuickStart, quickStartErrors } from "../../lib/quickstart";
import { DecisionValidationError } from "../../lib/validation";
import { cn } from "../../lib/cn";

const HORIZON = [
  { when: "Today", days: 0 },
  { when: "In a week", days: 7 },
  { when: "In a month", days: 30 },
  { when: "In 3 months", days: 90 },
] as const;

/** The real web formula, asked about future days for a decision opened today. */
export function projectDebt(impact: number, stress: number, now = new Date()) {
  const created = localTodayISO(now);
  return HORIZON.map(({ when, days }) => {
    const future = new Date(now);
    future.setDate(future.getDate() + days);
    return {
      when,
      score: computeDebt({
        createdDate: created,
        impact,
        stress,
        today: future,
      }).debt,
    };
  });
}

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

/** The ring and question. Also rendered before storage loads, so the first paint is the real hero. */
export function RingHero({
  glow = 0,
  children,
  ringRef,
}: {
  glow?: number;
  children?: React.ReactNode;
  ringRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <section className="first-visit -mt-5 mx-[calc(50%-50vw)] grid min-h-[calc(100dvh-6.5rem)] place-items-center bg-ink px-5 py-10 text-white md:min-h-[calc(100dvh-3.5rem)]">
      <div className="grid w-full max-w-xl justify-items-center gap-7 text-center">
        <div
          ref={ringRef}
          className="living-ring"
          style={{ "--glow": heatColor(glow) } as CSSProperties}
        >
          <Mark size={160} tone="dark" />
        </div>
        {children}
      </div>
    </section>
  );
}

type Step = "ask" | "matter" | "heavy" | "card";

export function FirstVisit({
  ready,
  onHold,
  onDone,
  onSample,
}: {
  ready: boolean;
  onHold: () => void;
  onDone: () => void;
  onSample: () => void;
}) {
  const { saveDecision, dismissNotice } = useAppState();
  const ids = useId();
  const ringRef = useRef<HTMLDivElement>(null);
  const [submissionId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState<Step>("ask");
  const [impact, setImpact] = useState<number | null>(null);
  const [projection, setProjection] = useState<
    { when: string; score: number }[]
  >([]);
  const [tick, setTick] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step !== "card") return;
    if (reducedMotion()) return;
    const id = window.setInterval(
      () => setTick((t) => Math.min(t + 1, HORIZON.length - 1)),
      900,
    );
    return () => window.clearInterval(id);
  }, [step]);

  useEffect(() => {
    if (step !== "ask") headingRef.current?.focus();
  }, [step]);

  const shown =
    step === "card" ? (reducedMotion() ? HORIZON.length - 1 : tick) : 0;
  const glow =
    step === "card"
      ? (projection[shown]?.score ?? 0)
      : step === "ask"
        ? Math.min(55, title.trim().length * 2)
        : 55;

  function save(ratings: { impact: number; stress: number } | null) {
    if (!ready) return false;
    try {
      onHold();
      const draft = {
        ...draftFromQuickStart(title, "nothing", localTodayISO()),
        impact: ratings?.impact ?? null,
        stress: ratings?.stress ?? null,
      };
      saveDecision(draft, { submissionId });
      // The card itself shows it was saved; no extra note above it.
      dismissNotice();
      return true;
    } catch (caught) {
      setError(
        caught instanceof DecisionValidationError
          ? Object.values(caught.errors).join(" ")
          : caught instanceof Error
            ? caught.message
            : "The decision could not be saved.",
      );
      return false;
    }
  }

  /** The ring shrinks into the top-bar logo, then the board takes over. */
  function leave() {
    if (leaving) return;
    setLeaving(true);
    const ring = ringRef.current;
    const target = document.querySelector(".brand-mark");
    if (
      !ring ||
      !target ||
      typeof ring.animate !== "function" ||
      reducedMotion()
    ) {
      onDone();
      return;
    }
    const from = ring.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const scale = to.width / from.width;
    ring.style.position = "relative";
    ring.style.zIndex = "40";
    const easing = "cubic-bezier(0.77, 0, 0.175, 1)";
    const flight = ring.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          filter: "none",
        },
      ],
      { duration: 650, easing, fill: "forwards" },
    );
    ring
      .closest(".first-visit")
      ?.animate(
        [
          { backgroundColor: "#1b2238" },
          { backgroundColor: "rgba(27,34,56,0)" },
        ],
        { duration: 650, easing, fill: "forwards" },
      );
    ring.parentElement
      ?.querySelectorAll(":scope > :not(.living-ring)")
      .forEach((el) =>
        el.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 250,
          fill: "forwards",
        }),
      );
    flight.finished.then(onDone, onDone);
  }

  if (step === "ask") {
    return (
      <RingHero glow={glow} ringRef={ringRef}>
        <form
          className="grid w-full gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const found = quickStartErrors(title, "nothing");
            if (found.title) {
              setError(found.title);
              return;
            }
            setError("");
            setStep("matter");
          }}
        >
          <h1>
            <label
              htmlFor={`${ids}-title`}
              className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-[0.95] sm:text-6xl"
            >
              What have you been putting off?
            </label>
          </h1>
          <input
            id={`${ids}-title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Which laptop to buy"
            autoComplete="off"
            enterKeyHint="next"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${ids}-error` : undefined}
            className="min-h-14 w-full rounded-xl border border-white/30 bg-white/5 px-5 text-lg text-white placeholder:text-white/55 focus:border-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          />
          {error ? (
            <p
              id={`${ids}-error`}
              role="alert"
              className="text-sm text-[#ffb4a3]"
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="press mx-auto min-h-12 rounded-lg bg-white px-8 font-semibold text-ink hover:bg-canvas"
          >
            Next
          </button>
        </form>
        <button
          type="button"
          onClick={onSample}
          className="press min-h-11 px-2 text-sm text-white/80 underline decoration-dotted underline-offset-4 hover:text-white"
        >
          Or explore a sample team
        </button>
      </RingHero>
    );
  }

  if (step === "matter" || step === "heavy") {
    const matter = step === "matter";
    return (
      <RingHero glow={glow} ringRef={ringRef}>
        <p className="max-w-full truncate text-white/70">{title.trim()}</p>
        <fieldset className="grid w-full gap-4">
          <legend className="mb-4 w-full">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display font-normal uppercase tracking-[-0.01em] text-4xl leading-[0.95] outline-none sm:text-5xl"
            >
              {matter ? "How much does it matter?" : "How heavy does it feel?"}
            </h1>
          </legend>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} of 5`}
                onClick={() => {
                  if (matter) {
                    setImpact(n);
                    setStep("heavy");
                    return;
                  }
                  const ratings = { impact: impact ?? 3, stress: n };
                  if (save(ratings)) {
                    setProjection(projectDebt(ratings.impact, ratings.stress));
                    setTick(0);
                    setStep("card");
                  }
                }}
                className="press num min-h-16 rounded-xl border border-white/25 bg-white/5 text-3xl hover:border-white hover:bg-white/10"
              >
                {n}
              </button>
            ))}
          </div>
          <div
            className="flex justify-between text-sm text-white/65"
            aria-hidden="true"
          >
            <span>{matter ? "Barely" : "Light"}</span>
            <span>{matter ? "A lot" : "Heavy"}</span>
          </div>
        </fieldset>
        {error ? (
          <p role="alert" className="text-sm text-[#ffb4a3]">
            {error}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => save(null) && leave()}
          className="press min-h-11 px-2 text-sm text-white/80 underline decoration-dotted underline-offset-4 hover:text-white"
        >
          Skip
        </button>
      </RingHero>
    );
  }

  const now = projection[shown];
  return (
    <RingHero glow={glow} ringRef={ringRef}>
      <div className="card-in w-full rounded-2xl bg-white p-5 text-left text-ink">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-2xl leading-tight outline-none"
        >
          {title.trim()}
        </h1>
        <div className="mt-4 flex items-end justify-between gap-4">
          <span
            className="relative block h-2 flex-1 overflow-hidden rounded-full bg-line"
            aria-hidden="true"
          >
            <span
              className="heat-fill absolute inset-y-0 left-0 rounded-full"
              style={{
                width: `${Math.max(2, now.score)}%`,
                background: heatColor(now.score),
              }}
            />
          </span>
          <span
            className="num text-5xl leading-none"
            style={{ color: heatTextColor(now.score) }}
            aria-hidden="true"
          >
            {now.score}
          </span>
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-1 text-xs text-muted">
          {projection.map((p, i) => (
            <li
              key={p.when}
              className={cn(i === shown && "font-semibold text-ink")}
            >
              {p.when}
              <span className="num block text-base">{p.score}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted">If it stays open</p>
      </div>
      <button
        type="button"
        onClick={leave}
        className="press min-h-12 rounded-lg bg-white px-8 font-semibold text-ink hover:bg-canvas"
      >
        Open my board
      </button>
    </RingHero>
  );
}
