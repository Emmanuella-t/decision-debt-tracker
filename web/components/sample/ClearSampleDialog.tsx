"use client";

import { useAppState } from "../providers/AppState";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

export function ClearSampleDialog({ onClose }: { onClose: () => void }) {
  const { sampleIds, clearSample } = useAppState();
  const count = sampleIds.length;
  return (
    <Dialog
      open
      title="Clear the sample team?"
      description={`This removes its ${count} ${count === 1 ? "decision" : "decisions"} from this browser. Decisions you added yourself stay.`}
      onClose={onClose}
    >
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Keep it
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            clearSample();
            onClose();
          }}
        >
          Clear sample team
        </Button>
      </div>
    </Dialog>
  );
}
