import type { Metadata } from "next";
import { Trophy, Award } from "lucide-react";
import { requirePageUser } from "@/lib/current-user";
import { cn } from "@/lib/utils";
import { getLeaderboard } from "@/services/learnerService";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  const currentUserId = (await requirePageUser()).id;
  const leaderboard = await getLeaderboard();
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="h-6 w-6 text-yellow-500" aria-hidden="true" />
        <h1 className="text-2xl font-bold">Leaderboard</h1>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th scope="col" className="w-14 px-3 py-3 text-center font-medium text-muted-foreground sm:w-16 sm:px-4">
                Rank
              </th>
              <th scope="col" className="px-3 py-3 text-left font-medium text-muted-foreground sm:px-4">
                Student
              </th>
              <th scope="col" className="hidden px-4 py-3 text-center font-medium text-muted-foreground sm:table-cell">
                Level
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium text-muted-foreground sm:px-4">
                XP
              </th>
              <th scope="col" className="hidden px-4 py-3 text-center font-medium text-muted-foreground sm:table-cell">
                Badges
              </th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry) => {
              const isCurrentUser = entry.userId === currentUserId;
              return (
                <tr
                  key={entry.userId}
                  aria-current={isCurrentUser ? "true" : undefined}
                  className={cn("border-b last:border-0", isCurrentUser && "bg-primary/5")}
                >
                  <td className="px-3 py-3 text-center sm:px-4">
                    {entry.rank <= 3 ? (
                      <span
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                          entry.rank === 1 &&
                            "bg-yellow-500/20 text-yellow-800 dark:text-yellow-300",
                          entry.rank === 2 &&
                            "bg-gray-400/20 text-gray-700 dark:text-gray-300",
                          entry.rank === 3 &&
                            "bg-amber-700/20 text-amber-800 dark:text-amber-400"
                        )}
                      >
                        {entry.rank}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {entry.rank}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 sm:px-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {entry.image ? (
                        // OAuth avatar from an arbitrary host; not worth proxying through the image optimizer
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.image}
                          alt=""
                          className="h-8 w-8 shrink-0 rounded-full"
                        />
                      ) : (
                        <div aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                          {entry.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span
                        className={cn(
                          "min-w-0 font-medium",
                          isCurrentUser && "font-semibold"
                        )}
                      >
                        {entry.name}
                        {isCurrentUser && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (you)
                          </span>
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-center font-semibold sm:table-cell">
                    {entry.level}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-sm tabular-nums sm:px-4">
                    {entry.totalXp.toLocaleString()}
                  </td>
                  <td className="hidden px-4 py-3 text-center sm:table-cell">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      {entry.badgeCount}
                    </span>
                  </td>
                </tr>
              );
            })}
            {leaderboard.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No XP earned yet. Start learning to climb the ranks!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
