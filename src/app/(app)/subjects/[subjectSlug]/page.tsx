import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileQuestion, FolderGit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/lib/current-user";
import { EnrollButton } from "@/components/EnrollButton";
import { ModuleAccordion } from "@/components/curriculum/ModuleAccordion";
import { getSubjectOverview } from "@/services/catalogService";

interface SubjectPageProps {
  params: Promise<{ subjectSlug: string }>;
}

export default async function SubjectPage({ params }: SubjectPageProps) {
  const { subjectSlug } = await params;
  const userId = (await currentUser())?.id;
  const subject = await getSubjectOverview(subjectSlug, userId);
  if (!subject) notFound();

  const { enrolled: isEnrolled, totalDays, completedDays } = subject;
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{subject.title}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {subject.description}
          </p>
          <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
            <span>{subject.modules.length} modules</span>
            <span>{totalDays} days</span>
            {isEnrolled && (
              <span className="font-medium text-primary">
                {completedDays}/{totalDays} completed
              </span>
            )}
          </div>
        </div>
        {!isEnrolled && userId && (
          <EnrollButton subjectId={subject.id} subjectSlug={subject.slug} />
        )}
        {!userId && (
          <Button asChild>
            <Link href="/register">Sign up to enroll</Link>
          </Button>
        )}
      </div>

      {/* Where to go next: one primary action, then the other parts of the subject */}
      <nav aria-label="Subject sections" className="flex flex-wrap gap-2">
        {isEnrolled && subject.nextDayNumber !== null && (
          <Button asChild>
            <Link href={`/subjects/${subject.slug}/curriculum/${subject.nextDayNumber}`}>
              {completedDays === 0 ? "Start Day 1" : `Continue with Day ${subject.nextDayNumber}`}
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link href={`/subjects/${subject.slug}/projects`}>
            <FolderGit2 className="mr-1 h-4 w-4" aria-hidden="true" />
            Projects
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href={`/subjects/${subject.slug}/exams`}>
            <FileQuestion className="mr-1 h-4 w-4" aria-hidden="true" />
            Practice exam
          </Link>
        </Button>
      </nav>

      {/* Progress bar if enrolled */}
      {isEnrolled && totalDays > 0 && (
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Overall progress</span>
            <span className="font-medium">
              {Math.round((completedDays / totalDays) * 100)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.round((completedDays / totalDays) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Modules */}
      <div className="space-y-3">
        {subject.modules.map((mod) => {
          const days = mod.days;
          return (
            <ModuleAccordion
              key={mod.id}
              title={mod.title}
              weekStart={mod.weekStart}
              weekEnd={mod.weekEnd}
              days={days}
              subjectSlug={subjectSlug}
            />
          );
        })}
      </div>
    </div>
  );
}
