import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { taskSubmitSchema } from "@/lib/validation";
import { progressService } from "@/services/progressService";

type Params = { params: Promise<{ taskId: string }> };

export const POST = handleRoute("POST /api/tasks/:id/submit", async (request: NextRequest, { params }: Params) => {
  const userId = await requireUser();
  const { status, notes } = await readBody(request, taskSubmitSchema);
  const { taskId } = await params;
  const submission = await progressService.submitTask(userId, taskId, status, notes);
  return NextResponse.json({ success: true, submission });
});
