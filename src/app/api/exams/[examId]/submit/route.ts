import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { submitAnswersSchema } from "@/lib/validation";
import { assessmentService } from "@/services/assessmentService";

type Params = { params: Promise<{ examId: string }> };

export const POST = handleRoute("POST /api/exams/:id/submit", async (request: NextRequest, { params }: Params) => {
  const userId = await requireUser();
  const { answers } = await readBody(request, submitAnswersSchema);
  const { examId } = await params;
  return NextResponse.json(await assessmentService.submit(userId, { kind: "exam", id: examId, answers }));
});
