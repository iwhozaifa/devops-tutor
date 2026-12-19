"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SubmitExamDialogProps {
  open: boolean;
  answeredCount: number;
  questionCount: number;
  flaggedCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Native <dialog>: traps focus, closes on Escape, returns focus to the opener. */
export function SubmitExamDialog({ open, answeredCount, questionCount, flaggedCount, onCancel, onConfirm }: SubmitExamDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const unanswered = questionCount - answeredCount;

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="submit-exam-title"
      onClose={onCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border bg-card p-6 text-card-foreground shadow-lg backdrop:bg-black/50"
    >
      <div className="mb-4 flex items-center gap-3">
        <AlertTriangle className="h-6 w-6 text-yellow-500" aria-hidden="true" />
        <h3 id="submit-exam-title" className="text-lg font-semibold">
          Submit exam?
        </h3>
      </div>
      <p className="mb-2 text-sm text-muted-foreground">
        You have answered {answeredCount} of {questionCount} questions.
      </p>
      {flaggedCount > 0 && (
        <p className="mb-2 text-sm text-yellow-800 dark:text-yellow-400">
          {flaggedCount} question{flaggedCount > 1 ? "s" : ""} flagged for review.
        </p>
      )}
      {unanswered > 0 && (
        <p className="mb-4 text-sm text-destructive">
          {unanswered} question{unanswered > 1 ? "s" : ""} unanswered: they count as wrong.
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onCancel} autoFocus>
          Keep answering
        </Button>
        <Button onClick={onConfirm}>Submit exam</Button>
      </div>
    </dialog>
  );
}
