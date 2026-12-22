import { describe, expect, it } from "vitest";
import {
  dayProgressSchema,
  submitAnswersSchema,
  registerSchema,
  taskSubmitSchema,
} from "./validation";

describe("request schemas", () => {
  it("rejects non-array selectedOptionIds (previously crashed with 500)", () => {
    const r = submitAnswersSchema.safeParse({
      answers: [{ questionId: "q1", selectedOptionIds: "a" }],
    });
    expect(r.success).toBe(false);
  });

  it("ignores a client-sent timeSpent: exam time is measured by the server", () => {
    expect(submitAnswersSchema.parse({ answers: [], timeSpent: 5 })).toEqual({ answers: [] });
  });

  it("rejects unknown day status", () => {
    expect(dayProgressSchema.safeParse({ dayId: "d", status: "DONE" }).success).toBe(false);
  });

  it("limits task notes length", () => {
    expect(
      taskSubmitSchema.safeParse({ status: "COMPLETED", notes: "x".repeat(5001) }).success
    ).toBe(false);
  });
});

describe("registerSchema", () => {
  const valid = { name: "Ada", email: "Ada@Example.com ", password: "longenough" };

  it("normalizes email to lowercase", () => {
    expect(registerSchema.parse(valid).email).toBe("ada@example.com");
  });

  it("rejects invalid email", () => {
    expect(registerSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
  });

  it("requires at least 8 characters", () => {
    expect(registerSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
  });

  it("rejects passwords over bcrypt's 72-byte limit", () => {
    expect(registerSchema.safeParse({ ...valid, password: "é".repeat(37) }).success).toBe(false);
  });
});
