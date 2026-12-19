"use client";

import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExamIntroProps {
  title: string;
  questionCount: number;
  timeLimit: number;
  passingScore: number;
  /** Seconds left on an exam already running, or null. */
  runningSecondsLeft: number | null;
  starting: boolean;
  error: string | null;
  onStart: () => void;
}

/** Shown before the clock starts: the clock only runs once the learner chooses to begin. */
export function ExamIntro({ title, questionCount, timeLimit, passingScore, runningSecondsLeft, starting, error, onStart }: ExamIntroProps) {
  return (
    <section className="space-y-4 rounded-lg border bg-card p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{title}</h2>
      <dl className="grid grid-cols-3 gap-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Questions</dt>
          <dd className="text-lg font-semibold">{questionCount}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Time limit</dt>
          <dd className="text-lg font-semibold">{timeLimit} min</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Pass mark</dt>
          <dd className="text-lg font-semibold">{passingScore}%</dd>
        </div>
      </dl>
      <p className="text-sm text-muted-foreground">
        The clock runs on the server: reloading the page will not pause or reset it. When time runs out, your answers
        are submitted automatically.
      </p>
      {runningSecondsLeft !== null && (
        <p className="rounded-md border border-yellow-500/50 bg-yellow-50 px-3 py-2 text-sm text-yellow-900 dark:bg-yellow-950/30 dark:text-yellow-300">
          This exam is already running: {Math.ceil(runningSecondsLeft / 60)} min left.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button onClick={onStart} disabled={starting}>
        {starting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Play className="mr-2 h-4 w-4" aria-hidden="true" />
        )}
        {runningSecondsLeft !== null ? "Continue exam" : "Start exam"}
      </Button>
    </section>
  );
}
