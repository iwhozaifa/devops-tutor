import { Clock, Timer } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export interface AttemptRow {
  id: string;
  title: string;
  score: number;
  passed: boolean;
  completedAt: Date;
  timeSpent?: number;
}

/** Recent quiz or exam attempts; shows a Time column when rows have timeSpent. */
export function AttemptTable({ heading, itemLabel, rows }: { heading: string; itemLabel: string; rows: AttemptRow[] }) {
  const showTime = rows.some((r) => r.timeSpent !== undefined);
  const th = "px-4 py-3 text-left font-medium text-muted-foreground";

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{heading}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No {itemLabel.toLowerCase()} attempts yet.</p>
      ) : (
        <>
        {/* Phones: one card per attempt, so nothing is cut off */}
        <ul className="divide-y rounded-lg border bg-card shadow-sm sm:hidden">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{row.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {new Date(row.completedAt).toLocaleDateString()}
                  {row.timeSpent !== undefined && ` · ${formatDuration(row.timeSpent)}`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold tabular-nums">{row.score}%</p>
                <ResultPill passed={row.passed} />
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-lg border bg-card shadow-sm sm:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th scope="col" className={th}>Date</th>
                <th scope="col" className={th}>{itemLabel}</th>
                <th scope="col" className={th}>Score</th>
                {showTime && <th scope="col" className={th}>Time</th>}
                <th scope="col" className={th}>Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {new Date(row.completedAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{row.title}</td>
                  <td className="px-4 py-3 tabular-nums">{row.score}%</td>
                  {showTime && (
                    <td className="px-4 py-3 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Timer className="h-3 w-3" aria-hidden="true" />
                        {formatDuration(row.timeSpent ?? 0)}
                      </span>
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <ResultPill passed={row.passed} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}

function ResultPill({ passed }: { passed: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        passed
          ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
          : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
      }`}
    >
      {passed ? "Passed" : "Failed"}
    </span>
  );
}
