import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { projectProgressSchema } from "@/lib/validation";
import { progressService } from "@/services/progressService";

type Params = { params: Promise<{ projectId: string }> };

export const POST = handleRoute("POST /api/projects/:id/progress", async (request: NextRequest, { params }: Params) => {
  const userId = await requireUser();
  const { stepCompleted } = await readBody(request, projectProgressSchema);
  const { projectId } = await params;
  const { progress, projectComplete, xpAwarded } = await progressService.completeProjectStep(userId, projectId, stepCompleted);
  return NextResponse.json({ success: true, progress, projectComplete, xpAwarded });
});
