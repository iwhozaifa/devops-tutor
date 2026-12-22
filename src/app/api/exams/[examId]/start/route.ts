import { NextRequest, NextResponse } from "next/server";
import { handleRoute, requireUser } from "@/lib/http";
import { assessmentService } from "@/services/assessmentService";

type Params = { params: Promise<{ examId: string }> };

export const POST = handleRoute("POST /api/exams/:id/start", async (_request: NextRequest, { params }: Params) => {
  const userId = await requireUser();
  const { examId } = await params;
  return NextResponse.json({ secondsLeft: await assessmentService.startExam(userId, examId) });
});
