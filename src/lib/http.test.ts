import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { z } from "zod";

vi.mock("./current-user", () => ({ currentUser: vi.fn(async () => null) }));
const { handleRoute, readBody, requireUser } = await import("./http");
const { AppError } = await import("./errors");

const post = (body: string) => new NextRequest("http://localhost/x", { method: "POST", body });

describe("handleRoute", () => {
  it("turns an AppError into { error } with its status", async () => {
    const res = await handleRoute("test", async () => {
      throw new AppError(404, "Day not found");
    })();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Day not found" });
  });

  it("hides unexpected errors behind a generic 500", async () => {
    const res = await handleRoute("test", async () => {
      throw new Error("connection refused at 10.0.0.1");
    })();
    expect(res.status).toBe(500);
    expect((await res.json()).error).not.toMatch(/10\.0\.0\.1/);
  });

  it("401s when nobody is signed in", async () => {
    const res = await handleRoute("test", async () => new Response(await requireUser()))();
    expect(res.status).toBe(401);
  });
});

describe("readBody", () => {
  const schema = z.object({ n: z.number() });
  it("rejects bad JSON and bad shapes with 400", async () => {
    await expect(readBody(post("{nope"), schema)).rejects.toMatchObject({ status: 400, message: "Invalid JSON body" });
    await expect(readBody(post('{"n":"1"}'), schema)).rejects.toMatchObject({ status: 400 });
    await expect(readBody(post('{"n":1}'), schema)).resolves.toEqual({ n: 1 });
  });
});
