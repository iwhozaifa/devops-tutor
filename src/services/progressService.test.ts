import { describe, expect, it } from "vitest";
import { XP_RULES } from "@/config/xpRules";
import { createFakeRepositories } from "./__fakes__/repositories";
import { createProgressService } from "./progressService";

const day = { id: "day1", title: "Intro", subjectId: "devops" };
const steps = [1, 2, 3].map((n) => ({ stepNumber: n, title: `Step ${n}`, description: "", checkpoints: [] }));
const project = { id: "p1", title: "Server", xpReward: 500, subjectId: "devops", steps };
const now = new Date("2026-12-01T10:00:00Z");

function setup(enrolled = true) {
  const fakes = createFakeRepositories(
    { days: [day], projects: [project], subjects: [{ id: "devops" }], tasks: [{ id: "t1", title: "Do it", xpReward: 25, subjectId: "devops" }] },
    enrolled ? [["u1", "devops"]] : []
  );
  return { ...fakes, service: createProgressService({ ...fakes, now: () => now }) };
}

describe("progressService.updateDay", () => {
  it("completing a day saves it, awards the day XP and starts a streak", async () => {
    const { service, state } = setup();
    await service.updateDay("u1", "day1", "COMPLETED");

    expect(state.dayProgress.get("u1:day1")).toEqual({ status: "COMPLETED", completedAt: now });
    expect(state.xp).toEqual([expect.objectContaining({ source: "DAY_COMPLETE", sourceId: "day1", amount: XP_RULES.dayComplete })]);
    expect(state.streaks.get("u1")?.currentStreak).toBe(1);
  });

  it("awards the day XP only once, even when re-completed", async () => {
    const { service, state } = setup();
    await service.updateDay("u1", "day1", "COMPLETED");
    await service.updateDay("u1", "day1", "IN_PROGRESS");
    await service.updateDay("u1", "day1", "COMPLETED");
    expect(state.xp).toHaveLength(1);
  });

  it("marking in progress awards nothing", async () => {
    const { service, state } = setup();
    await service.updateDay("u1", "day1", "IN_PROGRESS");
    expect(state.xp).toHaveLength(0);
    expect(state.streaks.size).toBe(0);
  });

  it("rejects an unknown day with 404 and a learner who is not enrolled with 403", async () => {
    await expect(setup().service.updateDay("u1", "missing", "COMPLETED")).rejects.toMatchObject({ status: 404, message: "Day not found" });
    await expect(setup(false).service.updateDay("u1", "day1", "COMPLETED")).rejects.toMatchObject({ status: 403 });
  });
});

describe("progressService.submitTask", () => {
  it("awards the task's own XP once on completion, nothing for an attempt", async () => {
    const { service, state } = setup();
    await service.submitTask("u1", "t1", "ATTEMPTED", undefined);
    expect(state.xp).toHaveLength(0);
    await service.submitTask("u1", "t1", "COMPLETED", "done");
    await service.submitTask("u1", "t1", "COMPLETED", "again");
    expect(state.xp).toEqual([expect.objectContaining({ source: "TASK_COMPLETE", amount: 25 })]);
  });
});

describe("progressService.completeProjectStep", () => {
  // Projects unlock once every lesson of the subject is done
  function setupUnlocked() {
    const fakes = setup();
    fakes.state.dayProgress.set("u1:day1", { status: "COMPLETED", completedAt: now });
    return fakes;
  }

  it("refuses with 403 while a lesson is not completed", async () => {
    await expect(setup().service.completeProjectStep("u1", "p1", 0)).rejects.toMatchObject({ status: 403 });
  });

  it("awards step XP per step and the project XP when the last step is done", async () => {
    const { service, state } = setupUnlocked();
    for (const step of [0, 1]) expect((await service.completeProjectStep("u1", "p1", step)).projectComplete).toBe(false);
    expect((await service.completeProjectStep("u1", "p1", 2)).projectComplete).toBe(true);

    expect(state.xp.filter((x) => x.source === "PROJECT_STEP")).toHaveLength(3);
    expect(state.xp.find((x) => x.source === "PROJECT_COMPLETE")?.amount).toBe(500);
  });

  it("never moves progress backwards", async () => {
    const { service, state } = setupUnlocked();
    await service.completeProjectStep("u1", "p1", 1);
    await service.completeProjectStep("u1", "p1", 0);
    expect(state.projectProgress.get("u1:p1")?.currentStep).toBe(2);
  });

  it("rejects a step past the end with 400", async () => {
    await expect(setupUnlocked().service.completeProjectStep("u1", "p1", 3)).rejects.toMatchObject({ status: 400 });
  });
});

describe("progressService.enroll", () => {
  it("enrolls in a published subject and 404s otherwise", async () => {
    const { service } = setup(false);
    await expect(service.enroll("u1", "devops")).resolves.toMatchObject({ status: "ACTIVE" });
    await expect(service.enroll("u1", "hidden")).rejects.toMatchObject({ status: 404 });
  });
});
