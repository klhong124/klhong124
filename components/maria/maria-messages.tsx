"use client";

import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import { components as prose } from "@/mdx-components";
import type { ChatNotice } from "@/lib/maria/reply";
import type { Exchange } from "./use-maria-chat";

const LINK = "text-fg underline decoration-accent/60 underline-offset-4 hover:decoration-accent";

/** The site's Markdown styles, tightened for a chat bubble. Headings read as a bold line. */
const heading: Components["h1"] = ({ children }) => <p className="font-semibold">{children}</p>;
const components: Components = {
  h1: heading,
  h2: heading,
  h3: heading,
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-5 marker:text-accent">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5 marker:text-accent">{children}</ol>,
  strong: prose.strong,
  code: prose.code,
  a: ({ href = "", children }) =>
    href.startsWith("mailto:") ? (
      <a href={href} className={LINK}>
        {children}
      </a>
    ) : (
      <prose.a href={href}>{children}</prose.a>
    ),
};

/** Everything a reply may contain. Images and HTML stay out, whatever the model writes. */
const ALLOWED = ["h1", "h2", "h3", "p", "strong", "em", "ul", "ol", "li", "a", "code", "br"];

function MariaBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="mr-6 w-fit rounded-2xl rounded-bl-md border border-white/10 bg-white/5 px-4 py-3 [overflow-wrap:anywhere]">
      <span className="sr-only">Maria: </span>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

/** Who the visitor is talking to. The button that got them here only said "Ask AI". */
export function Introduction() {
  return (
    <div className="px-2 text-center">
      <h3 className="text-fluid-lg font-semibold">Hi, I&apos;m Maria</h3>
      <p className="mt-1 text-muted">
        I&apos;m Ryan&apos;s personal AI assistant. Ask me about his projects, his experience, or how he works. I can
        also leave him a message for you, once you&apos;ve confirmed the details. My answers come from this site.
      </p>
    </div>
  );
}

function TypingDots() {
  return (
    <span aria-hidden="true" className="flex h-6 items-center gap-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-pulse rounded-full bg-muted"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

function Notice({ notice }: { notice: ChatNotice }) {
  const tone =
    notice.status === "failed"
      ? "border-red-400/40 bg-red-400/10"
      : notice.status === "sent"
        ? "border-accent/40 bg-accent/10"
        : "border-white/15 bg-white/5 text-muted";
  return (
    <p role="status" className={`mr-6 rounded-2xl rounded-bl-md border px-4 py-3 ${tone}`}>
      {notice.message}
    </p>
  );
}

type MessageProps = { exchange: Exchange; email: string; onRetry: () => void };

/** A question, and Maria's reply, her typing, or what went wrong. */
export function ExchangeMessages({ exchange, email, onRetry }: MessageProps) {
  const { question, status, error, parts } = exchange;
  const hasText = parts.some((part) => part.type === "text");

  return (
    <>
      <li className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-accent/30 bg-accent/20 px-4 py-3 [overflow-wrap:anywhere]">
        <span className="sr-only">You: </span>
        {question}
      </li>

      {parts.map((part, index) =>
        part.type === "notice" ? (
          <li key={`${exchange.id}-notice-${index}`}>
            <Notice notice={part} />
          </li>
        ) : (
          <li key={`${exchange.id}-text-${index}`}>
            <MariaBubble>
              <Markdown allowedElements={ALLOWED} unwrapDisallowed components={components}>
                {part.text}
              </Markdown>
            </MariaBubble>
          </li>
        ),
      )}

      {status === "waiting" && !hasText && (
        <li>
          <MariaBubble>
            <TypingDots />
          </MariaBubble>
        </li>
      )}

      {status === "failed" && (
        <li className="mr-6 rounded-2xl rounded-bl-md border border-red-400/40 bg-red-400/10 px-4 py-3">
          <p>{error}</p>
          <p className="mt-2 text-muted">
            You can also reach Ryan through the{" "}
            <Link href="/#contact" className={LINK}>
              contact form
            </Link>{" "}
            or at{" "}
            <a href={`mailto:${email}`} className={LINK}>
              {email}
            </a>
            .
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 min-h-11 rounded-lg border border-white/25 bg-white/5 px-4 font-medium transition-colors hover:border-white/50 hover:bg-white/10"
          >
            Try again
          </button>
        </li>
      )}
    </>
  );
}
