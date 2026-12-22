"use client";

import { cn } from "@/lib/utils";
import {
  Award,
  Flame,
  BookOpen,
  CheckCircle,
  FileText,
  FolderGit2,
  Star,
} from "lucide-react";
import { useState } from "react";

interface BadgeData {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  earned: boolean;
  earnedAt?: string | null;
}

interface BadgeDisplayProps {
  badges: BadgeData[];
  className?: string;
}

const iconMap: Record<string, React.ElementType> = {
  flame: Flame,
  "book-open": BookOpen,
  "check-circle": CheckCircle,
  "file-text": FileText,
  "folder-git-2": FolderGit2,
  star: Star,
  award: Award,
};

function BadgeIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = iconMap[icon] ?? Award;
  return <Icon className={className} aria-hidden="true" />;
}

export function BadgeDisplay({ badges, className }: BadgeDisplayProps) {
  // Details open on hover, keyboard focus or tap, not hover alone
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <ul className={cn("grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5 md:grid-cols-6", className)}>
      {badges.map((badge) => (
        <li key={badge.id} className="relative">
          <button
            type="button"
            className="flex w-full cursor-pointer flex-col items-center rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`${badge.title}: ${badge.earned ? "earned" : "locked"}. ${badge.description}`}
            aria-expanded={openId === badge.id}
            onMouseEnter={() => setOpenId(badge.id)}
            onMouseLeave={() => setOpenId(null)}
            onFocus={() => setOpenId(badge.id)}
            onBlur={() => setOpenId(null)}
            onClick={() => setOpenId(openId === badge.id ? null : badge.id)}
          >
            <span
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-full border-2",
                badge.earned
                  ? "border-yellow-500 bg-yellow-500/10 text-yellow-600 shadow-sm dark:text-yellow-400"
                  : "border-dashed border-muted-foreground/40 bg-muted/30 text-muted-foreground"
              )}
            >
              <BadgeIcon icon={badge.icon} className="h-5 w-5" />
            </span>
            <span className={cn("mt-1.5 line-clamp-2 text-center text-xs", badge.earned ? "font-medium text-foreground" : "text-muted-foreground")}>
              {badge.title}
            </span>
            <span className="sr-only">{badge.earned ? "(earned)" : "(locked)"}</span>
          </button>

          {openId === badge.id && (
            <div
              role="tooltip"
              className="pointer-events-none absolute -top-1 left-1/2 z-50 w-48 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover p-3 text-popover-foreground shadow-md"
            >
              <p className="text-xs font-semibold">{badge.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{badge.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {badge.earned && badge.earnedAt ? `Earned ${new Date(badge.earnedAt).toLocaleDateString()}` : "Not earned yet"}
              </p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
