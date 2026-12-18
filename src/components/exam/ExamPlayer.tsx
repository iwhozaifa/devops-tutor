"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  Flag,
  Send,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { ResultsSummary } from "@/components/quiz/ResultsSummary";
import { ExamTimer } from "./ExamTimer";
import { cn } from "@/lib/utils";

interface ExamOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface ExamQuestionData {
  id: string;
  questionText: string;
  questionType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TRUE_FALSE";
  options: ExamOption[];
  explanation?: string | null;
  domain?: string | null;
}

interface ExamData {
  id: string;
  title: string;
  timeLimit: number;
  passingScore: number;
  questionCount: number;
  questions: ExamQuestionData[];
}

interface ExamPlayerProps {
  exam: ExamData;
  subjectSlug: string;
}

interface SubmitResult {
  score: number;
  passed: boolean;
  timeSpent: number;
  results: {
    questionId: string;
    correct: boolean;
    selectedOptionIds: string[];
    correctOptionIds: string[];
    explanation?: string | null;
  }[];
}

export function ExamPlayer({ exam, subjectSlug }: ExamPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const elapsedRef = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Native <dialog>: traps focus, closes on Escape, returns focus to the opener
  useEffect(() => {
    const dialog = dialogRef.current;
    if (showConfirm && !dialog?.open) dialog?.showModal();
    if (!showConfirm && dialog?.open) dialog.close();
  }, [showConfirm]);

  const question = exam.questions[currentIndex];
  const answeredCount = Object.keys(answers).filter(
    (k) => answers[k].length > 0
  ).length;

  const handleAnswer = useCallback(
    (selectedIds: string[]) => {
      setAnswers((prev) => ({ ...prev, [question.id]: selectedIds }));
    },
    [question.id]
  );

  function toggleFlag() {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) {
        next.delete(question.id);
      } else {
        next.add(question.id);
      }
      return next;
    });
  }

  const handleSubmit = useCallback(async () => {
    setShowConfirm(false);
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        answers: exam.questions.map((q) => ({
          questionId: q.id,
          selectedOptionIds: answers[q.id] ?? [],
        })),
        timeSpent: elapsedRef.current,
      };

      const res = await fetch(`/api/exams/${exam.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Your exam could not be submitted. Your answers are kept: please try again.");
        return;
      }
      setResult(data);
    } catch {
      setError("You appear to be offline. Your answers are kept: check your connection and submit again.");
    } finally {
      setSubmitting(false);
    }
  }, [answers, exam.id, exam.questions]);

  const handleTimeUp = useCallback(() => {
    handleSubmit();
  }, [handleSubmit]);

  function handleRetake() {
    setAnswers({});
    setFlagged(new Set());
    setCurrentIndex(0);
    setResult(null);
  }

  if (result) {
    const questionResults = result.results.map((r) => {
      const q = exam.questions.find((qq) => qq.id === r.questionId)!;
      return {
        questionId: r.questionId,
        questionText: q.questionText,
        correct: r.correct,
        selectedOptionIds: r.selectedOptionIds,
        correctOptionIds: r.correctOptionIds,
        options: q.options.map((o) => ({ id: o.id, text: o.text })),
        explanation: r.explanation,
      };
    });

    return (
      <ResultsSummary
        score={result.score}
        passed={result.passed}
        passingScore={exam.passingScore}
        results={questionResults}
        onRetake={handleRetake}
        backLink={`/subjects/${subjectSlug}/exams`}
        backLabel="Back to Exams"
        timeSpent={result.timeSpent}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top bar: timer + title */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{exam.title}</h2>
        <ExamTimer
          timeLimitMinutes={exam.timeLimit}
          onTimeUp={handleTimeUp}
          onTick={(elapsed) => {
            elapsedRef.current = elapsed;
          }}
        />
      </div>

      <div className="flex flex-col gap-6 md:flex-row">
        <QuestionNav
          questions={exam.questions}
          answers={answers}
          flagged={flagged}
          currentIndex={currentIndex}
          answeredCount={answeredCount}
          onSelect={setCurrentIndex}
        />

        {/* Main content */}
        <div className="min-w-0 flex-1 space-y-4">
          {question.domain && (
            <p className="text-xs font-medium text-muted-foreground">
              Domain: {question.domain}
            </p>
          )}

          <QuestionCard
            questionText={question.questionText}
            questionType={question.questionType}
            options={question.options}
            selectedOptionIds={answers[question.id] ?? []}
            onChange={handleAnswer}
            questionNumber={currentIndex + 1}
            totalQuestions={exam.questions.length}
          />

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentIndex((i) =>
                    Math.min(exam.questions.length - 1, i + 1)
                  )
                }
                disabled={currentIndex === exam.questions.length - 1}
              >
                Next
              </Button>
            </div>

            <div className="flex gap-2">
              <Button
                variant={flagged.has(question.id) ? "secondary" : "outline"}
                size="sm"
                onClick={toggleFlag}
              >
                <Flag className="mr-1 h-4 w-4" aria-hidden="true" />
                {flagged.has(question.id) ? "Flagged" : "Flag"}
              </Button>
              <Button
                size="sm"
                onClick={() => setShowConfirm(true)}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Submit Exam
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="submit-exam-title"
        onClose={() => setShowConfirm(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border bg-card p-6 text-card-foreground shadow-lg backdrop:bg-black/50"
      >
        <div className="mb-4 flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-yellow-500" aria-hidden="true" />
          <h3 id="submit-exam-title" className="text-lg font-semibold">
            Submit exam?
          </h3>
        </div>
        <p className="mb-2 text-sm text-muted-foreground">
          You have answered {answeredCount} of {exam.questions.length} questions.
        </p>
        {flagged.size > 0 && (
          <p className="mb-2 text-sm text-yellow-800 dark:text-yellow-400">
            {flagged.size} question{flagged.size > 1 ? "s" : ""} flagged for review.
          </p>
        )}
        {answeredCount < exam.questions.length && (
          <p className="mb-4 text-sm text-destructive">
            {exam.questions.length - answeredCount} question
            {exam.questions.length - answeredCount > 1 ? "s" : ""} unanswered: they count as wrong.
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setShowConfirm(false)} autoFocus>
            Keep answering
          </Button>
          <Button onClick={handleSubmit}>Submit exam</Button>
        </div>
      </dialog>
    </div>
  );
}

interface QuestionNavProps {
  questions: { id: string }[];
  answers: Record<string, string[]>;
  flagged: Set<string>;
  currentIndex: number;
  answeredCount: number;
  onSelect: (index: number) => void;
}

/** Question grid: scrolls sideways on phones, a sidebar from md up. */
function QuestionNav({ questions, answers, flagged, currentIndex, answeredCount, onSelect }: QuestionNavProps) {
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
