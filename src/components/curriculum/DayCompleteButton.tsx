"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DayCompleteButtonProps {
  dayId: string;
  isCompleted: boolean;
}

export function DayCompleteButton({
  dayId,
  isCompleted: initialCompleted,
}: DayCompleteButtonProps) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/progress/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayId,
          status: completed ? "IN_PROGRESS" : "COMPLETED",
        }),
      });

      if (res.ok) {
        setCompleted(!completed);
        router.refresh();
      } else {
        setError((await res.json().catch(() => ({}))).error ?? "Could not save. Please try again.");
      }
    } catch {
      setError("You appear to be offline. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const errorText = error && (
    <p role="alert" className="mt-2 text-sm text-destructive">
      {error}
    </p>
  );

  if (completed) {
    return (
      <div>
      <div className="flex items-center justify-between">
        <div role="status" className="flex items-center gap-2 text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <span className="font-medium">Day Completed</span>
        </div>
        <Button variant="ghost" size="sm" onClick={handleClick} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Undo"}
        </Button>
      </div>
      {errorText}
      </div>
    );
  }

  return (
    <div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">
        Finished with today&apos;s content?
      </p>
      <Button onClick={handleClick} disabled={loading}>
        {loading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="mr-2 h-4 w-4" />
        )}
        Mark as Complete
      </Button>
    </div>
    {errorText}
    </div>
  );
}
