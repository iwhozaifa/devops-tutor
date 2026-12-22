import { NextRequest, NextResponse } from "next/server";
import { handleRoute, readBody, requireUser } from "@/lib/http";
import { enrollmentSchema } from "@/lib/validation";
import { progressService } from "@/services/progressService";

export const POST = handleRoute("POST /api/enrollments", async (request: NextRequest) => {
  const userId = await requireUser();
  const { subjectId } = await readBody(request, enrollmentSchema);
  return NextResponse.json(await progressService.enroll(userId, subjectId), { status: 201 });
});
