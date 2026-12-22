import { notFound } from "next/navigation";
import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { currentUser } from "@/lib/current-user";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { listProjects } from "@/services/catalogService";

interface ProjectsPageProps {
  params: Promise<{ subjectSlug: string }>;
}

export default async function ProjectsPage({ params }: ProjectsPageProps) {
  const { subjectSlug } = await params;
  const page = await listProjects(subjectSlug, (await currentUser())?.id);
  if (!page) notFound();
  const { subject, projects } = page;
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
        <span className="text-foreground">Projects</span>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Projects</h1>
        <p className="mt-1 text-muted-foreground">
          Hands-on projects to apply your {subject.title} knowledge.
        </p>
      </div>

      {/* Project grid */}
      {projects.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              progress={project.progress ?? undefined}
              subjectSlug={subjectSlug}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border bg-card py-16 text-center">
          <FolderOpen className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 font-semibold">No projects yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Projects for this subject will appear here once they are added.
          </p>
        </div>
      )}
    </div>
  );
}
