import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { currentUser } from "@/lib/current-user";
import { Button } from "@/components/ui/button";
import { ResourceList } from "@/components/curriculum/ResourceList";
import { DayCompleteButton } from "@/components/curriculum/DayCompleteButton";
import { TaskCard } from "@/components/curriculum/TaskCard";
import { EnrollPrompt } from "@/components/EnrollPrompt";
import { getDayPage } from "@/services/catalogService";

interface DayPageProps {
  params: Promise<{ subjectSlug: string; dayNumber: string }>;
}

export default async function DayPage({ params }: DayPageProps) {
  const { subjectSlug, dayNumber: dayNumStr } = await params;
  const dayNumber = parseInt(dayNumStr, 10);
  if (isNaN(dayNumber)) notFound();

  const userId = (await currentUser())?.id;
  const page = await getDayPage(subjectSlug, dayNumber, userId);
  if (!page) notFound();
  const { subject, day, enrolled, prevDay, nextDay, isCompleted, taskSubmissions } = page;
  const currentDay = { moduleTitle: page.moduleTitle };
  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link
          href={`/subjects/${subjectSlug}`}
          className="hover:text-foreground"
        >
          {subject.title}
        </Link>
        <span>/</span>
        <span>{currentDay.moduleTitle}</span>
        <span>/</span>
        <span className="text-foreground">Day {dayNumber}</span>
      </div>

      {/* Header */}
      <div>
        <p className="text-sm font-medium text-primary">Day {dayNumber}</p>
        <h1 className="mt-1 text-2xl font-bold">{day.title}</h1>
        <p className="mt-2 text-muted-foreground">{day.summary}</p>
      </div>

      {/* Resources */}
      {day.resources.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Resources</h2>
          <ResourceList resources={day.resources} />
        </section>
      )}

      {/* Quizzes */}
      {day.quizzes.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Quizzes</h2>
          <div className="space-y-2">
            {day.quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="flex items-center justify-between rounded-lg border bg-card p-4"
              >
                <div>
                  <p className="font-medium">{quiz.title}</p>
                  {quiz.description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {quiz.description}
                    </p>
                  )}
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={`/subjects/${subjectSlug}/quizzes/${quiz.id}`}
                  >
                    Take Quiz
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tasks */}
      {day.tasks.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Tasks</h2>
          <div className="space-y-4">
            {day.tasks.map((task) => (
              <TaskCard
                key={task.id}
                canSubmit={enrolled}
                task={{
                  id: task.id,
                  title: task.title,
                  description: task.description,
                  difficulty: task.difficulty,
                  xpReward: task.xpReward,
                  hints: task.hints as string[] | null,
                  solution: task.solution,
                }}
                submission={
                  taskSubmissions[task.id]
                    ? {
                        id: taskSubmissions[task.id].id,
                        status: taskSubmissions[task.id].status as "ATTEMPTED" | "COMPLETED" | "SKIPPED",
                        notes: taskSubmissions[task.id].notes,
                        submittedAt: taskSubmissions[task.id].submittedAt,
                      }
                    : null
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Mark Complete */}
      {userId && enrolled && (
        <div className="rounded-lg border bg-card p-5">
          <DayCompleteButton dayId={day.id} isCompleted={isCompleted} />
        </div>
      )}
      {userId && !enrolled && <EnrollPrompt subjectId={subject.id} subjectSlug={subjectSlug} />}

      {/* Navigation */}
      <div className="flex items-center justify-between border-t pt-6">
        {prevDay ? (
          <Button variant="outline" size="sm" asChild>
            <Link
              href={`/subjects/${subjectSlug}/curriculum/${prevDay.dayNumber}`}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Day {prevDay.dayNumber}
            </Link>
          </Button>
        ) : (
          <div />
        )}
        {nextDay ? (
          <Button variant="outline" size="sm" asChild>
            <Link
              href={`/subjects/${subjectSlug}/curriculum/${nextDay.dayNumber}`}
            >
              Day {nextDay.dayNumber}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
