import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createTransport, parseAddress } from "./transports";

const message = {
  to: "learner@example.test",
  subject: "Subject",
  text: "Plain body",
  html: "<p>HTML body</p>",
};

describe("mail transports", () => {
  it("mailpit: posts one message to the send API with sender, recipient and both bodies", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ID: "1" }), { status: 200 }));
    const transport = createTransport({ kind: "mailpit", from: "DevOps Tutor <no-reply@example.test>", url: "http://mailpit:8025", fetch });

    await transport.send(message);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("http://mailpit:8025/api/v1/send");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      From: { Email: "no-reply@example.test", Name: "DevOps Tutor" },
      To: [{ Email: "learner@example.test" }],
      Subject: "Subject",
      Text: "Plain body",
      HTML: "<p>HTML body</p>",
    });
  });

  it("mailpit: surfaces a rejected send to the caller", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response("bad From", { status: 400 }));
    const transport = createTransport({ kind: "mailpit", from: "a@example.test", url: "http://mailpit:8025", fetch });
    await expect(transport.send(message)).rejects.toThrow(/400 bad From/);
  });

  it("parseAddress: handles bare and named addresses", () => {
    expect(parseAddress("a@example.test")).toEqual({ Email: "a@example.test" });
    expect(parseAddress("Tutor <a@example.test>")).toEqual({ Email: "a@example.test", Name: "Tutor" });
    expect(parseAddress("<a@example.test>")).toEqual({ Email: "a@example.test" });
  });

  it("file: writes each message as JSON into the outbox directory", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "outbox-"));
    const transport = createTransport({ kind: "file", from: "a@example.test", dir });

    await transport.send(message);
    await transport.send({ ...message, to: "other@example.test" });

    const mails = readdirSync(dir).map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
    expect(mails).toHaveLength(2);
    expect(mails.find((m) => m.to === message.to)).toMatchObject({ from: "a@example.test", ...message });
  });

  it("file: names sort in the order messages were sent, even within one millisecond", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "outbox-"));
    const transport = createTransport({ kind: "file", from: "a@example.test", dir });
    for (let i = 0; i < 50; i++) await transport.send({ ...message, subject: `#${i}` });

    const subjects = readdirSync(dir)
      .sort()
      .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")).subject);
    expect(subjects).toEqual(Array.from({ length: 50 }, (_, i) => `#${i}`));
  });

  it("log: logs recipient and subject without throwing", async () => {
    const log = vi.fn();
    const transport = createTransport({ kind: "log", from: "a@example.test", log });
    await transport.send(message);
    expect(log).toHaveBeenCalledWith(
      "email (log transport)",
      expect.objectContaining({ to: "learner@example.test", subject: "Subject" })
    );
  });
});
