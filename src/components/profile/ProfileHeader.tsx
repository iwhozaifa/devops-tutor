import { CalendarDays, Mail, User } from "lucide-react";

export function ProfileHeader({ user }: { user: { name: string | null; email: string; image: string | null; createdAt: Date } }) {
  return (
    <div className="rounded-lg border bg-card p-6 shadow-sm">
      <div className="flex items-center gap-4">
        {user.image ? (
          // OAuth avatar from an arbitrary host; not worth proxying through the image optimizer
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-16 w-16 rounded-full" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <User className="h-8 w-8 text-primary" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{user.name ?? "Student"}</h1>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{user.email}</span>
          </p>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            Joined {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}
