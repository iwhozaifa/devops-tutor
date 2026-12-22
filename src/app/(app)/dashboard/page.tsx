import type { Metadata } from "next";
import Link from "next/link";
import { Flame, ArrowRight } from "lucide-react";
import { requirePageUser } from "@/lib/current-user";
import { Button } from "@/components/ui/button";
import { ProgressOverview } from "@/components/dashboard/ProgressOverview";
import { getDashboard } from "@/services/learnerService";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const { streak: s, enrollments, nextDay } = await getDashboard(user.id);
  const streak = { currentStreak: s.current, longestStreak: s.longest };
  const nextDayLink = nextDay?.href ?? null;
  const session = { user };
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">
          Welcome back, {session.user.name ?? "Learner"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here&apos;s your learning overview.
        </p>
      </div>

      {/* Streak + Continue */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-lg border bg-card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-500/10">
            <Flame className="h-6 w-6 text-orange-500" aria-hidden="true" />
          </div>
          <div>
            <p className="text-2xl font-bold">{streak?.currentStreak ?? 0}</p>
            <p className="text-sm text-muted-foreground">Day streak</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-sm font-medium">
              {streak?.longestStreak ?? 0} best
            </p>
          </div>
        </div>

        {nextDayLink && (
          <div className="flex items-center justify-between gap-4 rounded-lg border bg-card p-5">
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Up next · {nextDay?.subjectTitle}</p>
              <p className="font-medium">{nextDay?.title}</p>
            </div>
            <Button size="sm" asChild className="shrink-0">
              <Link href={nextDayLink}>
                Continue
                <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Enrolled Subjects Progress */}
      {enrollments.length > 0 ? (
        <ProgressOverview enrollments={enrollments} />
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center">
          <p className="text-muted-foreground">
            You haven&apos;t enrolled in any subjects yet.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/subjects">Browse Subjects</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
