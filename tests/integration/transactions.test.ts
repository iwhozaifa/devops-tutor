import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { inTransaction, repositories, type Repositories, type UnitOfWork } from "@/repositories";
import { createProgressService } from "@/services/progressService";
import { createCurriculum, createUser, enroll } from "../helpers/fixtures";

// The XP write fails after the day progress has been written.
const failXp = (repos: Repositories): Repositories => ({
  ...repos,
  gamification: {
    ...repos.gamification,
    addXpOnce: async () => {
      throw new Error("XP write failed");
    },
  },
});

async function completeDayWith(unitOfWork: UnitOfWork) {
  const c = await createCurriculum();
  const user = await createUser();
  await enroll(user.id, c.subject.id);
  const service = createProgressService({ repos: repositories, inTransaction: unitOfWork });
  await expect(service.updateDay(user.id, c.day.id, "COMPLETED")).rejects.toThrow("XP write failed");
  return user;
}

describe("save + award XP + streak is all-or-nothing", () => {
  it("rolls back the saved progress when awarding XP fails", async () => {
    const user = await completeDayWith((work) => inTransaction((tx) => work(failXp(tx))));
    expect(await db.dayProgress.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.streak.count({ where: { userId: user.id } })).toBe(0);
  });

  it("(control) without the transaction the same failure leaves half-saved progress", async () => {
    const user = await completeDayWith((work) => work(failXp(repositories)));
    expect(await db.dayProgress.count({ where: { userId: user.id } })).toBe(1);
  });
});
