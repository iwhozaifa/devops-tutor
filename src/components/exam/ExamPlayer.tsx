"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Flag,
  Send,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { ResultsSummary } from "@/components/quiz/ResultsSummary";
import { ExamIntro } from "./ExamIntro";
import { ExamTimer } from "./ExamTimer";
import { QuestionNav } from "./QuestionNav";
import { SubmitExamDialog } from "./SubmitExamDialog";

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
  /** Seconds left on an exam already running (from the server), or null if none is running. */
  secondsLeft: number | null;
}

type Saved = { answers: Record<string, string[]>; flagged: string[] };
// Answers survive a reload of a running exam (the clock is on the server; answers stay in this tab)
const storageKey = (examId: string) => `exam-answers:${examId}`;
function loadSaved(examId: string): Saved | null {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey(examId)) ?? "null");
  } catch {
    return null;
  }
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

export function ExamPlayer({ exam, subjectSlug, secondsLeft: runningSecondsLeft }: ExamPlayerProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [resumable, setResumable] = useState(runningSecondsLeft);
  // A reload of a running exam resumes it straight away (see the effect below)
  const [starting, setStarting] = useState(runningSecondsLeft !== null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft === null || result) return;
    sessionStorage.setItem(storageKey(exam.id), JSON.stringify({ answers, flagged: [...flagged] } satisfies Saved));
  }, [answers, flagged, secondsLeft, result, exam.id]);

  function handleStart() {
    setStarting(true);
    setError(null);
    start();
  }

  async function start() {
    try {
      const res = await fetch(`/api/exams/${exam.id}/start`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not start the exam. Please try again.");
        return;
      }
      // Resuming a running exam: restore this tab's answers
      const saved = resumable !== null ? loadSaved(exam.id) : null;
      if (!saved) sessionStorage.removeItem(storageKey(exam.id));
      setAnswers(saved?.answers ?? {});
      setFlagged(new Set(saved?.flagged ?? []));
      setSecondsLeft(data.secondsLeft);
    } catch {
      setError("You appear to be offline. Check your connection and try again.");
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    if (runningSecondsLeft !== null) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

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
      sessionStorage.removeItem(storageKey(exam.id));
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
    setError(null);
    setSecondsLeft(null);
    setResumable(null);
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

  if (secondsLeft === null) {
    return (
      <ExamIntro
        title={exam.title}
        questionCount={exam.questions.length}
        timeLimit={exam.timeLimit}
        passingScore={exam.passingScore}
        runningSecondsLeft={resumable}
        starting={starting}
        error={error}
        onStart={handleStart}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top bar: timer + title */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{exam.title}</h2>
        <ExamTimer secondsLeft={secondsLeft} onTimeUp={handleTimeUp} />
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

      <SubmitExamDialog
        open={showConfirm}
        answeredCount={answeredCount}
        questionCount={exam.questions.length}
        flaggedCount={flagged.size}
        onCancel={() => setShowConfirm(false)}
        onConfirm={handleSubmit}
      />
    </div>
  );
}
