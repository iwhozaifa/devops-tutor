"use client";

import { useState, useEffect, useEffectEvent } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExamTimerProps {
  /** Seconds left, as measured by the server when the exam started or resumed. */
  secondsLeft: number;
  onTimeUp: () => void;
}

export function ExamTimer({ secondsLeft, onTimeUp }: ExamTimerProps) {
  const [remaining, setRemaining] = useState(secondsLeft);
  const timeUp = useEffectEvent(onTimeUp);

  const isWarning = remaining <= 300; // 5 minutes
  const isCritical = remaining <= 60; // 1 minute

  useEffect(() => {
    // Count from this component's own start, so the browser's clock offset does not matter
    const start = Date.now();
    const interval = setInterval(() => {
      const left = Math.max(0, secondsLeft - Math.floor((Date.now() - start) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(interval);
        timeUp();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsLeft]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div
      role="timer"
      aria-label={`Time left: ${minutes} minutes ${seconds} seconds`}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-4 py-2 font-mono text-lg font-bold transition-colors",
        isCritical
          ? "animate-pulse border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400"
          : isWarning
            ? "border-red-400 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400"
            : "border-border bg-card text-foreground"
      )}
    >
      <Clock className={cn("h-5 w-5", isWarning ? "text-red-600" : "text-muted-foreground")} aria-hidden="true" />
      {display}
    </div>
  );
}
