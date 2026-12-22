// Demo accounts for the presentation: npm run db:seed-demo (after db:seed).
// Progress is created through the real services, so XP, streaks and badges
// follow exactly the same rules as in the app. Safe to re-run: the demo
// accounts are deleted and recreated each time.
import "dotenv/config";
import bcrypt from "bcryptjs";

export const DEMO_PASSWORD = "demo-password-123";

const DAY = 86_400_000;

async function main() {
  // Imported after dotenv so DATABASE_URL is set when the client is created
  const { db } = await import("../src/lib/db");
  const { inTransaction, repositories } = await import("../src/repositories");
  const { createProgressService } = await import("../src/services/progressService");
  const { assessmentService } = await import("../src/services/assessmentService");
  const { questionOptionsSchema } = await import("../src/lib/content-schemas");

  const subject = await db.subject.findUnique({
    where: { slug: "devops" },
    include: { modules: { include: { days: { include: { quizzes: { include: { questions: true } } } } } } },
  });
  if (!subject) throw new Error("Run npm run db:seed first (no devops subject found)");
  const days = subject.modules.flatMap((m) => m.days).sort((a, b) => a.dayNumber - b.dayNumber);
  const project = await db.project.findFirst({ where: { subjectId: subject.id }, orderBy: { createdAt: "asc" } });

  const people = [
    { email: "demo@devops-tutor.local", name: "Demo Learner", role: "USER" as const, daysDone: 5, quizzesPassed: 4 },
    { email: "admin@devops-tutor.local", name: "Demo Admin", role: "ADMIN" as const, daysDone: 0, quizzesPassed: 0 },
    { email: "sam@devops-tutor.local", name: "Sam Patel", role: "USER" as const, daysDone: 7, quizzesPassed: 7 },
    { email: "alex@devops-tutor.local", name: "Alex Kim", role: "USER" as const, daysDone: 2, quizzesPassed: 1 },
  ];
  await db.user.deleteMany({ where: { email: { in: people.map((p) => p.email) } } });
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const person of people) {
    const user = await db.user.create({
      data: { name: person.name, email: person.email, role: person.role, passwordHash, emailVerified: new Date() },
    });
    if (person.role === "ADMIN") continue;
    await db.enrollment.create({ data: { userId: user.id, subjectId: subject.id } });

    // One day per calendar day, ending today, so the streak is real
    for (let i = 0; i < person.daysDone; i++) {
      const when = new Date(Date.now() - (person.daysDone - 1 - i) * DAY);
      const progress = createProgressService({ repos: repositories, inTransaction, now: () => when });
      await progress.updateDay(user.id, days[i].id, "COMPLETED");
    }
    for (const day of days.slice(0, person.quizzesPassed)) {
      for (const quiz of day.quizzes) {
        const answers = quiz.questions.map((q) => ({
          questionId: q.id,
          selectedOptionIds: questionOptionsSchema.parse(q.options).filter((o) => o.isCorrect).map((o) => o.id),
        }));
        await assessmentService.submit(user.id, { kind: "quiz", id: quiz.id, answers });
      }
    }
    if (project && person.email.startsWith("demo")) {
      const progress = createProgressService({ repos: repositories, inTransaction });
      await progress.completeProjectStep(user.id, project.id, 0);
      await progress.completeProjectStep(user.id, project.id, 1);
    }
  }

  console.log("Demo accounts ready (password for all: %s):", DEMO_PASSWORD);
  for (const p of people) console.log(`  ${p.role === "ADMIN" ? "admin  " : "learner"}  ${p.email}`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
