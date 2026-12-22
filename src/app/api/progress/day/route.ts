import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { dayProgressSchema } from "@/lib/validation";
import { progressService } from "@/services/progressService";

export const POST = handleRoute("POST /api/progress/day", async (request: NextRequest) => {
  const userId = await requireUser();
  const { dayId, status } = await readBody(request, dayProgressSchema);
  return NextResponse.json(await progressService.updateDay(userId, dayId, status));
});
