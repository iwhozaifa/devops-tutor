import { notFound } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/current-user";
import { ProjectViewer } from "@/components/projects/ProjectViewer";
import { getProjectPage } from "@/services/catalogService";

interface ProjectPageProps {
  params: Promise<{ subjectSlug: string; projectId: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { subjectSlug, projectId } = await params;
  const page = await getProjectPage(subjectSlug, projectId, (await currentUser())?.id);
  if (!page) notFound();
  const { subject, project, steps, progress, lessonsLeft } = page;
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
        <Link
          href={`/subjects/${subjectSlug}/projects`}
          className="hover:text-foreground"
        >
          Projects
        </Link>
        <span>/</span>
        <span className="text-foreground">{project.title}</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">{project.title}</h1>
        <p className="mt-2 text-muted-foreground">{project.description}</p>
      </div>

      {lessonsLeft > 0 ? (
        <section className="space-y-3 rounded-lg border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold">This project is locked</h2>
          <p className="text-sm text-muted-foreground">
            Finish the {lessonsLeft} remaining {lessonsLeft === 1 ? "lesson" : "lessons"} of {subject.title} first.
          </p>
          <Link href={`/subjects/${subjectSlug}`} className="text-sm font-medium text-primary underline hover:no-underline">
            Go to lessons
          </Link>
        </section>
      ) : (
      <ProjectViewer
        project={{
          id: project.id,
          title: project.title,
          xpReward: project.xpReward,
          steps,
          repoUrl: project.repoUrl,
        }}
        progress={
          progress
            ? {
                currentStep: progress.currentStep,
                status: progress.status,
              }
            : null
        }
      />
      )}
    </div>
  );
}
