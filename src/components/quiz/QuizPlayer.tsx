"use client";

import { useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionCard } from "./QuestionCard";
import { ResultsSummary } from "./ResultsSummary";

interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface QuizQuestionData {
  id: string;
  questionText: string;
  questionType: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "TRUE_FALSE";
  options: QuizOption[];
  explanation?: string | null;
}

interface QuizData {
  id: string;
  title: string;
  passingScore: number;
  questions: QuizQuestionData[];
  dayId: string;
}

interface QuizPlayerProps {
  quiz: QuizData;
  subjectSlug: string;
  dayNumber: number;
}

interface SubmitResult {
  score: number;
  passed: boolean;
  results: {
    questionId: string;
    correct: boolean;
    selectedOptionIds: string[];
    correctOptionIds: string[];
    explanation?: string | null;
  }[];
}

export function QuizPlayer({ quiz, subjectSlug, dayNumber }: QuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  const question = quiz.questions[currentIndex];

  const handleAnswer = useCallback(
    (selectedIds: string[]) => {
      setAnswers((prev) => ({ ...prev, [question.id]: selectedIds }));
    },
    [question.id]
  );

  async function handleSubmit() {
    const unanswered = quiz.questions.flatMap((q, i) => ((answers[q.id]?.length ?? 0) > 0 ? [] : [i + 1]));
    if (unanswered.length > 0) {
      setError(`Answer question${unanswered.length > 1 ? "s" : ""} ${unanswered.join(", ")} before submitting.`);
      setCurrentIndex(unanswered[0] - 1);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        answers: quiz.questions.map((q) => ({
          questionId: q.id,
          selectedOptionIds: answers[q.id] ?? [],
        })),
      };

      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Your quiz could not be submitted. Your answers are kept: please try again.");
        return;
      }
      setResult(data);
    } catch {
      setError("You appear to be offline. Your answers are kept: check your connection and submit again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleRetake() {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
  }

  if (result) {
    const questionResults = result.results.map((r) => {
      const q = quiz.questions.find((qq) => qq.id === r.questionId)!;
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
        passingScore={quiz.passingScore}
        results={questionResults}
        onRetake={handleRetake}
        backLink={`/subjects/${subjectSlug}/curriculum/${dayNumber}`}
        backLabel="Back to Day"
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress bar */}
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${
                (Object.keys(answers).length / quiz.questions.length) * 100
              }%`,
            }}
          />
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">
          {Object.keys(answers).length}/{quiz.questions.length} answered
        </span>
      </div>

      {/* Question */}
      <QuestionCard
        questionText={question.questionText}
        questionType={question.questionType}
        options={question.options}
        selectedOptionIds={answers[question.id] ?? []}
        onChange={handleAnswer}
        questionNumber={currentIndex + 1}
        totalQuestions={quiz.questions.length}
      />

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Navigation: Next until the last question, then Submit (one primary action) */}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          onClick={() => setCurrentIndex((i) => i - 1)}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Previous
        </Button>

        <div className="flex gap-2">
          {currentIndex < quiz.questions.length - 1 ? (
            <Button onClick={() => setCurrentIndex((i) => i + 1)}>
              Next
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? "Submitting…" : "Submit Quiz"}
            </Button>
          )}
        </div>
      </div>

      {/* Question dots */}
      <nav aria-label="Quiz questions" className="flex flex-wrap justify-center gap-2">
        {quiz.questions.map((q, i) => {
          const isAnswered = answers[q.id] && answers[q.id].length > 0;
          const isCurrent = i === currentIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(i)}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Question ${i + 1}${isAnswered ? ", answered" : ", not answered"}`}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                isCurrent
                  ? "bg-primary text-primary-foreground"
                  : isAnswered
                  ? "border border-primary/40 bg-primary/15 font-semibold text-foreground"
                  : "border border-dashed border-muted-foreground/40 text-muted-foreground"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
