import { describe, expect, it } from "vitest";
import { createFakeRepositories } from "./__fakes__/repositories";
import { gamification } from "./gamificationService";

const badges = [
  { id: "b1", slug: "first-day", title: "First Step", xpReward: 50, trigger: { type: "days_completed", value: 1 } },
  { id: "b2", slug: "week", title: "Week Warrior", xpReward: 0, trigger: { type: "days_completed", value: 7 } },
];

describe("gamification.evaluateBadges", () => {
  it("awards each badge whose trigger is met, once, with its XP", async () => {
    const { repos, state } = createFakeRepositories({ badges });
    state.stats.set("days_completed", 1);
    const rules = gamification(repos);

    expect((await rules.evaluateBadges("u1")).map((b) => b.slug)).toEqual(["first-day"]);
    expect(await rules.evaluateBadges("u1")).toEqual([]);
    expect(state.xp).toEqual([expect.objectContaining({ source: "BADGE_EARNED", amount: 50 })]);
  });

  it("fails loudly on a badge with a malformed trigger", async () => {
    const { repos } = createFakeRepositories({ badges: [{ ...badges[0], trigger: { type: "typo", value: 1 } }] });
    await expect(gamification(repos).evaluateBadges("u1")).rejects.toThrow(/trigger of badge first-day/);
  });
});

describe("gamification.recordActivity", () => {
  it("grows the streak on consecutive days and keeps it within the same day", async () => {
    const { repos, state } = createFakeRepositories();
    const rules = gamification(repos);
    await rules.recordActivity("u1", new Date("2026-12-01T09:00:00Z"));
    await rules.recordActivity("u1", new Date("2026-12-01T22:00:00Z"));
    await rules.recordActivity("u1", new Date("2026-12-02T08:00:00Z"));
    expect(state.streaks.get("u1")).toMatchObject({ currentStreak: 2, longestStreak: 2 });
  });
});
