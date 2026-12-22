import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy, Clock } from "lucide-react";
import { requirePageUser } from "@/lib/current-user";
import { QuizPlayer } from "@/components/quiz/QuizPlayer";
import { EnrollPrompt } from "@/components/EnrollPrompt";
import { getQuizPage } from "@/services/catalogService";

interface QuizPageProps {
  params: Promise<{ subjectSlug: string; quizId: string }>;
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { subjectSlug, quizId } = await params;
  const user = await requirePageUser();
  const page = await getQuizPage(subjectSlug, quizId, user.id);
  if (!page) notFound();

  const { subject, day, module: quizModule, enrolled, previousAttempts, quiz } = page;
  const quizData = quiz;
  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link
          href={`/subjects/${subjectSlug}`}
          className="hover:text-foreground"
        >
          {subject.title}
        </Link>
        <span>/</span>
        <span>{quizModule.title}</span>
        <span>/</span>
        <Link
          href={`/subjects/${subjectSlug}/curriculum/${day.dayNumber}`}
          className="hover:text-foreground"
        >
          Day {day.dayNumber}
        </Link>
        <span>/</span>
        <span className="text-foreground">Quiz</span>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold">{quiz.title}</h1>
        {quiz.description && (
          <p className="mt-2 text-muted-foreground">{quiz.description}</p>
        )}
        <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
          <span>{quiz.questions.length} questions</span>
          <span>Passing score: {quiz.passingScore}%</span>
        </div>
      </div>

      {/* Quiz Player */}
      {enrolled ? (
        <QuizPlayer
          quiz={quizData}
          subjectSlug={subjectSlug}
          dayNumber={day.dayNumber}
        />
      ) : (
        <EnrollPrompt subjectId={subject.id} subjectSlug={subjectSlug} />
      )}

      {/* Previous attempts */}
      {previousAttempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Previous Attempts</h2>
          <div className="space-y-2">
            {previousAttempts.map((attempt) => (
              <div
                key={attempt.id}
                className="flex items-center justify-between rounded-lg border bg-card p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Trophy
                    className={`h-5 w-5 ${
                      attempt.passed ? "text-green-500" : "text-red-400"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium">
                      Score: {attempt.score}%
                    </p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(attempt.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    attempt.passed
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {attempt.passed ? "Passed" : "Failed"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
