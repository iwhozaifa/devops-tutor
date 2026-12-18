import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Award, CheckCircle, Flame, Trophy, Zap } from "lucide-react";
import { requirePageUser } from "@/lib/current-user";
import { XpBar } from "@/components/gamification/XpBar";
import { BadgeDisplay } from "@/components/gamification/BadgeDisplay";
import { StreakCounter } from "@/components/gamification/StreakCounter";
import { AccountDataSection } from "@/components/AccountDataSection";
import { AttemptTable } from "@/components/profile/AttemptTable";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { StatCard } from "@/components/profile/StatCard";
import { getProfile } from "@/services/learnerService";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const profile = await getProfile((await requirePageUser()).id);
  if (!profile) redirect("/login");
  const { user, totalXp, level, streak, daysCompleted, badges, badgesEarned } = profile;

  return (
    <div className="space-y-8">
      <ProfileHeader user={user} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={Zap} label="Total XP" value={totalXp.toLocaleString()} />
        <StatCard icon={Trophy} label="Level" value={level.level} />
        <StatCard icon={Flame} label="Streak" value={`${streak.current} day${streak.current !== 1 ? "s" : ""}`} />
        <StatCard icon={CheckCircle} label="Days Done" value={daysCompleted} />
      </div>

      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Level Progress</h2>
        <XpBar {...level} totalXp={totalXp} />
      </section>

      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">Streak</h2>
        <div className="flex items-center gap-6">
          <StreakCounter currentStreak={streak.current} />
          <div className="text-sm text-muted-foreground">
            Longest streak: <span className="font-semibold text-foreground">{streak.longest} days</span>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-yellow-500" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Badge Collection</h2>
          <span className="text-sm text-muted-foreground">
            ({badgesEarned}/{badges.length} earned)
          </span>
        </div>
        <div className="rounded-lg border bg-card p-6 shadow-sm">
          {badges.length === 0 ? (
            <p className="text-sm text-muted-foreground">No badges available yet.</p>
          ) : (
            <BadgeDisplay badges={badges} />
          )}
        </div>
      </section>

      <AttemptTable heading="Recent Quiz Attempts" itemLabel="Quiz" rows={profile.quizAttempts} />
      <AttemptTable heading="Recent Exam Attempts" itemLabel="Exam" rows={profile.examAttempts} />

      <AccountDataSection hasPassword={user.hasPassword} />
    </div>
  );
}
