import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { submitAnswersSchema } from "@/lib/validation";
import { assessmentService } from "@/services/assessmentService";

type Params = { params: Promise<{ quizId: string }> };

export const POST = handleRoute("POST /api/quizzes/:id/submit", async (request: NextRequest, { params }: Params) => {
  const userId = await requireUser();
  const { answers } = await readBody(request, submitAnswersSchema);
  const { quizId } = await params;
  return NextResponse.json(await assessmentService.submit(userId, { kind: "quiz", id: quizId, answers }));
});
