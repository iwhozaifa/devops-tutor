import { Fragment } from "react";

// Lesson text in the seed uses two bits of Markdown: `code` and [label](url).
// Render just those, so learners see commands as code instead of backticks.
const TOKEN = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

export function InlineText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    parts.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(
        <code key={match.index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground">
          {match[1]}
        </code>
      );
    } else {
      parts.push(
        <a key={match.index} href={match[3]} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-2">
          {match[2]}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      );
    }
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts.map((p, i) => (typeof p === "string" ? <Fragment key={`t${i}`}>{p}</Fragment> : p))}</>;
}
