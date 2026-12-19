"use client";

import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuestionNavProps {
  questions: { id: string }[];
  answers: Record<string, string[]>;
  flagged: Set<string>;
  currentIndex: number;
  answeredCount: number;
  onSelect: (index: number) => void;
}

/** Question grid: scrolls sideways on phones, a sidebar from md up. */
export function QuestionNav({ questions, answers, flagged, currentIndex, answeredCount, onSelect }: QuestionNavProps) {
  return (
    <nav aria-label="Exam questions" className="md:w-48 md:shrink-0">
      <div className="space-y-3 md:sticky md:top-8">
        <p className="text-xs font-medium text-muted-foreground" aria-live="polite">
          {answeredCount}/{questions.length} answered
        </p>
        <ol className="flex gap-2 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible md:pb-0">
          {questions.map((q, i) => {
            const isAnswered = (answers[q.id]?.length ?? 0) > 0;
            const isFlagged = flagged.has(q.id);
            const isCurrent = i === currentIndex;
            return (
              <li key={q.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Question ${i + 1}${isAnswered ? ", answered" : ", not answered"}${isFlagged ? ", flagged" : ""}`}
                  className={cn(
                    "relative flex h-9 w-9 cursor-pointer items-center justify-center rounded text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : isAnswered
                        ? "border border-primary/40 bg-primary/15 font-semibold text-foreground"
                        : "border border-dashed border-muted-foreground/40 bg-transparent text-muted-foreground"
                  )}
                >
                  {i + 1}
                  {isFlagged && <Flag className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 fill-yellow-400 text-yellow-600" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>
        {/* Legend: state is shown by fill and border style, not colour alone */}
        <ul className="hidden space-y-1 pt-2 text-xs text-muted-foreground md:block">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded border border-primary/40 bg-primary/15" aria-hidden="true" />
            Answered
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded border border-dashed border-muted-foreground/40" aria-hidden="true" />
            Not answered
          </li>
          <li className="flex items-center gap-2">
            <Flag className="h-3 w-3 fill-yellow-400 text-yellow-600" aria-hidden="true" />
            Flagged
          </li>
        </ul>
      </div>
    </nav>
  );
}
