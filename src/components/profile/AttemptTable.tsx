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
        <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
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
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.passed
                          ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                          : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                      }`}
                    >
                      {row.passed ? "Passed" : "Failed"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
