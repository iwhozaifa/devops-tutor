"use client";

import {
  Video,
  FileText,
  GitBranch,
  BookOpen,
  GraduationCap,
  Wrench,
  ExternalLink,
} from "lucide-react";

interface Resource {
  id: string;
  title: string;
  url: string;
  type: "VIDEO" | "ARTICLE" | "REPO" | "DOCS" | "COURSE" | "TOOL";
  source: string | null;
  duration: string | null;
  isRequired: boolean;
}

const typeConfig: Record<
  Resource["type"],
  { icon: typeof Video; label: string }
> = {
  VIDEO: { icon: Video, label: "Video" },
  ARTICLE: { icon: FileText, label: "Article" },
  REPO: { icon: GitBranch, label: "Repo" },
  DOCS: { icon: BookOpen, label: "Docs" },
  COURSE: { icon: GraduationCap, label: "Course" },
  TOOL: { icon: Wrench, label: "Tool" },
};

interface ResourceListProps {
  resources: Resource[];
}

export function ResourceList({ resources }: ResourceListProps) {
  return (
    <div className="space-y-2">
      {resources.map((resource) => {
        const config = typeConfig[resource.type];
        const Icon = config.icon;

        return (
          <a
            key={resource.id}
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              {/* Titles wrap instead of truncating: on phones they were cut to one letter */}
              <p className="font-medium leading-snug">
                {resource.title}
                <ExternalLink className="ml-1.5 inline h-3 w-3 align-baseline text-muted-foreground" aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span>{config.label}</span>
                {resource.source && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{resource.source}</span>
                  </>
                )}
                {resource.duration && (
                  <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">{resource.duration}</span>
                )}
                {!resource.isRequired && <span className="rounded-full border px-2 py-0.5">Optional</span>}
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}
