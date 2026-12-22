import Link from "next/link";
import { BookOpen, Award, Terminal, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";

const valueProps = [
  {
    icon: BookOpen,
    title: "Structured Curriculum",
    description:
      "Follow a 14-day learning path through two foundation modules: Linux fundamentals and version control with Git.",
  },
  {
    icon: Award,
    title: "Quizzes and Practice Exam",
    description:
      "Check each day with a quiz, then take a timed practice exam that is graded instantly.",
  },
  {
    icon: Terminal,
    title: "Hands-on Practice",
    description:
      "Daily tasks and projects that reinforce concepts with real-world scenarios and tools.",
  },
  {
    icon: Flame,
    title: "Gamified Progress",
    description:
      "Earn XP, maintain streaks, unlock badges, and track your progress across every subject.",
  },
];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  return (
    <div className="flex min-h-full flex-col">
      <Navbar />
      {deleted === "1" && (
        <div role="status" className="border-b bg-muted/60 px-4 py-3 text-center text-sm">
          Your account and its data have been deleted.
        </div>
      )}

      <main id="main" className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6 sm:py-24">
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
          Master DevOps,{" "}
          <span className="text-primary/80">One Day at a Time</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          A structured, gamified course in the DevOps foundations, Linux and
          Git, with curated resources, quizzes and hands-on tasks every day.
        </p>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/register">Get Started</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/subjects">Browse Curriculum</Link>
          </Button>
        </div>
      </section>

      {/* Value Props */}
      <section className="border-t bg-muted/40 px-4 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {valueProps.map((prop) => (
            <div
              key={prop.title}
              className="flex flex-col items-center text-center"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <prop.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mt-4 font-semibold">{prop.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {prop.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      </main>

      {/* Footer */}
      <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground sm:px-6 sm:py-8">
        <p>DevOps Tutor &mdash; Built for engineers who ship.</p>
        <p className="mt-2 space-x-4">
          <Link href="/privacy" className="hover:underline">
            Privacy policy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms of use
          </Link>
        </p>
      </footer>
    </div>
  );
}
