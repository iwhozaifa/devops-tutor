import { NextResponse } from "next/server";
import { handleRoute } from "@/lib/http";
import { listPublishedSubjects } from "@/services/catalogService";

// Rendered per request, so `next build` never needs a database
export const dynamic = "force-dynamic";

export const GET = handleRoute("GET /api/subjects", async () =>
  NextResponse.json(await listPublishedSubjects(), {
    headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  })
);
