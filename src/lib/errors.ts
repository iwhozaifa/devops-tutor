/**
 * An expected failure with an HTTP status. Services throw it; the web layer
 * (handleRoute in src/lib/http.ts) turns it into `{ error }` with that status.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthorized = () => new AppError(401, "Unauthorized");
export const notEnrolled = () => new AppError(403, "Not enrolled");
export const notFound = (what: string) => new AppError(404, `${what} not found`);
export const badRequest = (message: string) => new AppError(400, message);
