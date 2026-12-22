import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { GamificationProvider } from "@/components/gamification/GamificationProvider";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";
import { getSidebarStats } from "@/services/learnerService";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { xp, streak, unverifiedEmail } = await getSidebarStats(session.user.id);
  const sidebarProps = {
    userName: session.user.name,
    userEmail: session.user.email,
    xp,
    streak,
  };
  return (
    <GamificationProvider>
      <div className="flex h-full min-h-screen flex-col md:flex-row">
        {/* Desktop sidebar */}
        <div className="hidden md:flex">
          <Sidebar {...sidebarProps} />
        </div>

        {/* Mobile nav */}
        <MobileNav {...sidebarProps} />

        <main id="main" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
            {unverifiedEmail && (
              <div className="mb-6">
                <VerifyEmailBanner email={unverifiedEmail} />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </GamificationProvider>
  );
}
