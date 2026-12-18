import { z } from "zod";

// Shapes of the JSON columns (Prisma types them as plain JsonValue).
// Parsing instead of casting means bad seed data fails loudly, with the
// column named, instead of silently producing undefined at runtime.

export const questionOptionsSchema = z.array(
  z.object({ id: z.string(), text: z.string(), isCorrect: z.boolean() })
);
export type QuestionOption = z.infer<typeof questionOptionsSchema>[number];

export const badgeTriggerSchema = z.object({
  type: z.enum([
    "days_completed",
    "streak_days",
    "quiz_perfect_score",
    "quizzes_passed",
    "exams_passed",
    "projects_completed",
  ]),
  value: z.number().int().min(1),
});
export type BadgeTrigger = z.infer<typeof badgeTriggerSchema>;
export type BadgeTriggerType = BadgeTrigger["type"];

export const projectStepsSchema = z.array(
  z.object({
    stepNumber: z.number().int(),
    title: z.string(),
    description: z.string(),
    checkpoints: z.array(z.string()),
  })
);
export type ProjectStep = z.infer<typeof projectStepsSchema>[number];

export const taskHintsSchema = z.array(z.string()).nullable();

export function parseJsonColumn<T extends z.ZodType>(schema: T, value: unknown, column: string): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(`Invalid ${column}: ${result.error.message}`);
  return result.data;
}

/** Question options for the browser: the correct answers are never sent. */
export function publicOptions(value: unknown) {
  return parseJsonColumn(questionOptionsSchema, value, "question options").map((o) => ({
    id: o.id,
    text: o.text,
    isCorrect: false,
  }));
}
