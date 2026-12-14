import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmberButton, Modal } from "./primitives";

const REASONS = [
  "Nudity or sexual content",
  "Harassment or hate",
  "They look under 18",
  "Spam or advertising",
  "Something else",
];

export default function ReportDialog({
  open,
  peerName,
  onClose,
  onConfirm,
}: {
  open: boolean;
  peerName?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState(REASONS[0]);

  useEffect(() => {
    if (open) setReason(REASONS[0]);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      className="max-w-md"
      labelledBy="report-title"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ember-soft text-ember-deep">
          <ShieldCheck className="size-5" />
        </span>
        <div>
          <h2
            id="report-title"
            className="text-[1.35rem] font-extrabold leading-tight"
          >
            Report {peerName ?? "this person"}
          </h2>
          <p className="mt-1 text-[0.85rem] leading-relaxed text-ink-soft">
            This ends the chat right away and they won't be matched with you
            again this session.
          </p>
        </div>
      </div>

      <div
        className="mt-5 grid gap-2"
        role="radiogroup"
        aria-label="Reason for reporting"
      >
        {REASONS.map(option => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={reason === option}
            onClick={() => setReason(option)}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[0.88rem] font-medium transition-colors",
              reason === option
                ? "border-ember bg-ember-soft/50 text-ink"
                : "border-line bg-paper text-ink-soft hover:border-peach"
            )}
          >
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border",
                reason === option ? "border-ember" : "border-line"
              )}
            >
              {reason === option && (
                <span className="size-2 rounded-full bg-ember" />
              )}
            </span>
            {option}
          </button>
        ))}
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <EmberButton variant="ghost" size="md" onClick={onClose}>
          Cancel
        </EmberButton>
        <EmberButton
          variant="danger"
          size="md"
          onClick={() => onConfirm(reason)}
        >
          Report & block
        </EmberButton>
      </div>
    </Modal>
  );
}
