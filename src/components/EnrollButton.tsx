"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EnrollButtonProps {
  subjectId: string;
  subjectSlug: string;
  /** Re-render the current page instead of going to the subject overview */
  stayOnPage?: boolean;
}

export function EnrollButton({ subjectId, subjectSlug, stayOnPage = false }: EnrollButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleEnroll() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId }),
      });

      if (res.ok) {
        if (!stayOnPage) router.push(`/subjects/${subjectSlug}`);
        router.refresh();
      } else {
        setError((await res.json().catch(() => ({}))).error ?? "Could not enroll. Please try again.");
      }
    } catch {
      setError("You appear to be offline. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button size="sm" onClick={handleEnroll} disabled={loading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        Enroll
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
