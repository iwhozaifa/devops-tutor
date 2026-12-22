import { NextResponse } from "next/server";
import { unauthorized } from "@/lib/errors";
import { handleRoute, requireUser } from "@/lib/http";
import { exportAccountData } from "@/services/learnerService";

export const dynamic = "force-dynamic";

// GET /api/account/export: everything stored about the signed-in learner,
// as a JSON download (data portability). Never includes the password hash.
export const GET = handleRoute("GET /api/account/export", async () => {
  const data = await exportAccountData(await requireUser());
  if (!data) throw unauthorized();

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="devops-tutor-export-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
});
