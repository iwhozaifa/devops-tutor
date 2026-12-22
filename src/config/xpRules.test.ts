import { describe, expect, it } from "vitest";
import { quizPassXp } from "./xpRules";

describe("quizPassXp", () => {
  it("gives the base XP at the pass mark and 2 XP per point above it, capped", () => {
    expect(quizPassXp(70, 70)).toBe(50);
    expect(quizPassXp(80, 70)).toBe(70);
    expect(quizPassXp(100, 50)).toBe(110);
  });
});
