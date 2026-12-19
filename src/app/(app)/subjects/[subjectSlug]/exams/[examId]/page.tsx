import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy, Clock, Timer } from "lucide-react";
import { requirePageUser } from "@/lib/current-user";
import { ExamPlayer } from "@/components/exam/ExamPlayer";
import { EnrollPrompt } from "@/components/EnrollPrompt";
import { formatDuration } from "@/lib/utils";
import { assessmentService } from "@/services/assessmentService";
import { getExamPage } from "@/services/catalogService";

interface ExamPageProps {
  params: Promise<{ subjectSlug: string; examId: string }>;
}

export default async function ExamPage({ params }: ExamPageProps) {
  const { subjectSlug, examId } = await params;
  const user = await requirePageUser();
  const page = await getExamPage(subjectSlug, examId, user.id);
  if (!page) notFound();

  const { subject, enrolled, previousAttempts, exam: examData } = page;
  const exam = { ...examData, certification: { ...page.certification, subject } };
  const secondsLeft = enrolled ? await assessmentService.examSecondsLeft(user.id, examData.id) : null;
  const formatTime = formatDuration;
  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link
          href={`/subjects/${subjectSlug}`}
          className="hover:text-foreground"
        >
          {exam.certification.subject.title}
        </Link>
        <span>/</span>
        <Link
          href={`/subjects/${subjectSlug}/exams`}
          className="hover:text-foreground"
        >
          Practice Exams
        </Link>
        <span>/</span>
        <span className="text-foreground">{exam.title}</span>
      </div>

      {/* Exam Player */}
      {enrolled ? (
        <ExamPlayer exam={examData} subjectSlug={subjectSlug} secondsLeft={secondsLeft} />
      ) : (
        <EnrollPrompt subjectId={exam.certification.subject.id} subjectSlug={subjectSlug} />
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
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(attempt.completedAt).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Timer className="h-3 w-3" />
                        {formatTime(attempt.timeSpent)}
                      </span>
                    </div>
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
