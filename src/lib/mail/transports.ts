import { mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

// Orders outbox files written within the same millisecond
let fileSeq = 0;

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailTransport {
  send(message: MailMessage): Promise<void>;
}

export type TransportConfig =
  // Local inbox: Mailpit's HTTP send API (web UI on the same port)
  | { kind: "mailpit"; from: string; url: string; fetch?: typeof fetch }
  // E2E tests: one JSON file per message, read back by the test
  | { kind: "file"; from: string; dir: string }
  // Development: log instead of sending
  | { kind: "log"; from: string; log: (msg: string, fields: Record<string, unknown>) => void };

export function createTransport(config: TransportConfig): MailTransport {
  switch (config.kind) {
    case "mailpit": {
      const doFetch = config.fetch ?? fetch;
      const from = parseAddress(config.from);
      return {
        async send(m) {
          const res = await doFetch(`${config.url}/api/v1/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ From: from, To: [{ Email: m.to }], Subject: m.subject, Text: m.text, HTML: m.html }),
          });
          if (!res.ok) throw new Error(`Mailpit send failed: ${res.status} ${await res.text()}`);
        },
      };
    }
    case "file":
      return {
        async send(m) {
          mkdirSync(config.dir, { recursive: true });
          const seq = String(fileSeq++).padStart(8, "0");
          const name = `${Date.now()}-${seq}-${randomUUID()}.json`;
          writeFileSync(
            path.join(config.dir, name),
            JSON.stringify({ from: config.from, ...m, sentAt: new Date().toISOString() }, null, 2)
          );
        },
      };
    case "log":
      return {
        async send(m) {
          config.log("email (log transport)", { from: config.from, to: m.to, subject: m.subject, text: m.text });
        },
      };
  }
}

/** "Name <a@b.c>" or "a@b.c" -> Mailpit's { Email, Name } shape. */
export function parseAddress(address: string): { Email: string; Name?: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(address);
  return match ? { Email: match[2], ...(match[1] && { Name: match[1] }) } : { Email: address.trim() };
}
