import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { getAnalytics } from "@/services/adminService";

export const metadata: Metadata = { title: "Analytics · Admin" };

export default async function AdminAnalyticsPage() {
  await requireAdmin();
  const { dailyActive, quiz, exam, topUsers, subjects, moduleCompletion } = await getAnalytics();
  const quizTotal = quiz.total;
  const examTotal = exam.total;
  const quizPassed = quiz.passed;
  const examPassed = exam.passed;
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="mt-1 text-muted-foreground">
          Platform performance and engagement metrics.
        </p>
      </div>

      {/* Pass rates */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm text-muted-foreground">Quiz Pass Rate</p>
          <p className="mt-1 text-2xl font-bold">
            {quiz.passRate}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {quizPassed} / {quizTotal} attempts
          </p>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm text-muted-foreground">Exam Pass Rate</p>
          <p className="mt-1 text-2xl font-bold">
            {exam.passRate}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {examPassed} / {examTotal} attempts
          </p>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm text-muted-foreground">Avg Quiz Score</p>
          <p className="mt-1 text-2xl font-bold">
            {quiz.averageScore !== null
              ? `${quiz.averageScore.toFixed(1)}%`
              : "N/A"}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm text-muted-foreground">Avg Exam Score</p>
          <p className="mt-1 text-2xl font-bold">
            {exam.averageScore !== null
              ? `${exam.averageScore.toFixed(1)}%`
              : "N/A"}
          </p>
        </div>
      </div>

      {/* Daily active users */}
      <div className="rounded-lg border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Daily Active Users (Last 30 Days)
        </h2>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
          {dailyActive.map((entry) => (
            <div
              key={entry.date}
              className="rounded-md border bg-muted/30 p-2 text-center"
            >
              <p className="text-[10px] text-muted-foreground">
                {entry.date.slice(5)}
              </p>
              <p className="text-sm font-bold">{entry.count}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top 10 users by XP */}
        <div className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold">Top 10 Users by XP</h2>
          {topUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No XP data yet.</p>
          ) : (
            <div className="space-y-3">
              {topUsers.map((entry, i) => {
                const user = entry;
                return (
                  <div
                    key={entry.userId}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {user?.name ?? "Unnamed"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold">
                      {entry.xp.toLocaleString()} XP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Most popular subjects */}
        <div className="rounded-lg border bg-card p-5">
          <h2 className="mb-4 text-lg font-semibold">
            Most Popular Subjects
          </h2>
          {subjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No enrollments yet.
            </p>
          ) : (
            <div className="space-y-3">
              {subjects.map((stat) => (
                <div
                  key={stat.subjectId}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm font-medium">
                    {stat.title}
                  </span>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-semibold text-primary">
                    {stat.count} enrolled
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Module completion rates */}
      <div className="rounded-lg border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Average Completion Rate per Module
        </h2>
        {moduleCompletion.length === 0 ? (
          <p className="text-sm text-muted-foreground">No module data.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium">Module</th>
                  <th className="px-3 py-2 text-left font-medium">Subject</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Completion Rate
                  </th>
                </tr>
              </thead>
              <tbody>
                {moduleCompletion.map((mod, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="px-3 py-2">{mod.title}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {mod.subject}
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      {mod.rate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
