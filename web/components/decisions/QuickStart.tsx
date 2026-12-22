"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ArrowRight, CircleHelp, Hourglass, Lightbulb, Link2, Lock, Scale, Search, Users, type LucideIcon } from "lucide-react";
import { QUICK_START_CHOICES } from "../../lib/blockers";
import { TITLE_MAX } from "../../lib/constants";
import { localTodayISO } from "../../lib/dates";
import { draftFromQuickStart, quickStartErrors } from "../../lib/quickstart";
import type { DecisionDraft } from "../../lib/types";
import { DecisionValidationError } from "../../lib/validation";
import { useAppState } from "../providers/AppState";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { controlClass } from "../ui/Field";
import { DecisionWizard } from "./DecisionWizard";

/** Short labels for the quick-start choices. The stored blocker types come from the library, unchanged. */
const SHORT: Record<string, { label: string; Icon: LucideIcon }> = {
  information: { label: "Need info", Icon: Search },
  waiting: { label: "Waiting", Icon: Hourglass },
  options: { label: "Comparing", Icon: Scale },
  alignment: { label: "Not aligned", Icon: Users },
  dependency: { label: "Blocked", Icon: Link2 },
  unsure: { label: "Unsure", Icon: CircleHelp },
  nothing: { label: "Thinking", Icon: Lightbulb },
};

export function QuickStart({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { saveDecision } = useAppState();
  const ids = useId();
  const [submissionId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState("");
  const [choice, setChoice] = useState("");
  const [errors, setErrors] = useState<{ title?: string; choice?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [advanced, setAdvanced] = useState<DecisionDraft | null>(null);

  function draftFromAnswers(): DecisionDraft {
    return draftFromQuickStart(title, choice, localTodayISO());
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    const found = quickStartErrors(title, choice);
    setErrors(found);
    if (found.title || found.choice) return;
    setSaving(true);
    try {
      const saved = saveDecision(draftFromAnswers(), { submissionId, message: "Decision saved." });
      onClose();
      router.push(`/decisions/${saved.id}`);
    } catch (error) {
      setSaving(false);
      const message = error instanceof DecisionValidationError ? Object.values(error.errors).join(" ") : error instanceof Error ? error.message : "The decision could not be saved.";
      setErrors({ form: message });
    }
  }

  if (advanced) return <DecisionWizard open initialDraft={advanced} onClose={onClose} />;

  return (
    <Dialog open title="New decision" onClose={onClose}>
      <form className="grid grid-cols-[minmax(0,1fr)] gap-6" onSubmit={submit} noValidate>
        <div className="grid gap-2">
          <label htmlFor={`${ids}-title`} className="text-base font-semibold text-ink">
            What are you deciding?
          </label>
          <textarea
            id={`${ids}-title`}
            className={`${controlClass} min-h-24 text-base`}
            placeholder="Should we launch our product in November or January?"
            value={title}
            maxLength={TITLE_MAX + 50}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${ids}-title-error` : undefined}
            onChange={(event) => {
              setTitle(event.target.value);
              setErrors((current) => ({ ...current, title: undefined }));
            }}
          />
          {errors.title ? (
            <p id={`${ids}-title-error`} role="alert" className="text-sm text-danger">
              {errors.title}
            </p>
          ) : null}
        </div>

        <fieldset className="grid grid-cols-2 gap-2" aria-describedby={errors.choice ? `${ids}-choice-error` : undefined}>
          <legend className="mb-2 text-base font-semibold text-ink">What&apos;s stuck?</legend>
          {QUICK_START_CHOICES.map((item) => (
            <label
              key={item.value}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${choice === item.value ? "border-accent bg-accent-soft" : "border-line hover:bg-canvas"}`}
            >
              <input
                type="radio"
                name={`${ids}-choice`}
                value={item.value}
                checked={choice === item.value}
                onChange={() => {
                  setChoice(item.value);
                  setErrors((current) => ({ ...current, choice: undefined }));
                }}
              />
              {SHORT[item.value] ? (
                <>
                  {(() => {
                    const { Icon } = SHORT[item.value];
                    return <Icon size={16} className="shrink-0 text-muted" aria-hidden="true" />;
                  })()}
                  <span className="text-ink">
                    {SHORT[item.value].label}
                    <span className="sr-only">: {item.label}</span>
                  </span>
                </>
              ) : (
                <span className="text-ink">{item.label}</span>
              )}
            </label>
          ))}
          {errors.choice ? (
            <p id={`${ids}-choice-error`} role="alert" className="text-sm text-danger">
              {errors.choice}
            </p>
          ) : null}
        </fieldset>

        <p className="-mt-2 flex items-center gap-1.5 text-sm text-muted">
          <Lock size={14} aria-hidden="true" />
          Stays in this browser.
        </p>

        {errors.form ? (
          <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
            {errors.form}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setAdvanced(draftFromAnswers())}>
            Details
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Next step"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
