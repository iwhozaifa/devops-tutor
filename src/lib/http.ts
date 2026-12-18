import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { currentUser } from "./current-user";
import { AppError, badRequest, unauthorized } from "./errors";
import { logger } from "./logger";

/** The signed-in user's id, or a 401 AppError. */
export async function requireUser(): Promise<string> {
  const user = await currentUser();
  if (!user) throw unauthorized();
  return user.id;
}

/** Parses and validates a JSON body, or throws a 400 AppError. */
export async function readBody<T extends z.ZodType>(request: NextRequest, schema: T): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw badRequest("Invalid JSON body");
  }
  const result = schema.safeParse(body);
  if (!result.success) throw badRequest("Invalid request body");
  return result.data;
}

/**
 * Wraps a route handler so every failure has the same shape: `{ error }`
 * with the AppError's status, or 500 (logged) for anything unexpected.
 */
export function handleRoute<Args extends unknown[]>(
  name: string,
  handler: (...args: Args) => Promise<Response>
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof AppError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      logger.error("unhandled route error", { route: name, err });
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}
