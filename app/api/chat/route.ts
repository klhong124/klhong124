import Anthropic from "@anthropic-ai/sdk";
import { RATE_LIMITS } from "@/lib/maria/limits";
import { createRateLimiter } from "@/lib/maria/rate-limit";
import { encodeChatEvent, startMariaReply } from "@/lib/maria/reply";
import { getVisitorId, isSameOrigin, parseChatRequest } from "@/lib/maria/request";
import { getSystemPrompt } from "@/lib/maria/system-prompt";

/** Seconds before Vercel cuts a reply off. Most take a few. */
export const maxDuration = 60;

const DEFAULT_MODEL = "claude-haiku-5-5";

const limiter = createRateLimiter(RATE_LIMITS);

/** Errors are JSON with a message for the visitor. A reply is NDJSON, so the status tells them apart. */
function fail(status: number, code: string, message: string, headers?: Record<string, string>) {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request.headers)) {
    return fail(403, "forbidden", "Maria only answers on Ryan's own site.");
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY is not set; Maria cannot answer.");
    return fail(
      503,
      "not_configured",
      process.env.NODE_ENV === "development"
        ? "Maria needs an API key. Add ANTHROPIC_API_KEY to .env.local, then restart the dev server."
        : "Sorry, I'm not available right now.",
    );
  }

  const visitor = getVisitorId(request.headers);
  const limit = limiter.check(visitor);
  if (!limit.ok) {
    return fail(
      429,
      "rate_limited",
      limit.period === "minute"
        ? `That was a lot of questions at once. Please try again in ${limit.retryAfter} seconds.`
        : "You've asked all the questions I can take in a day. Please come back tomorrow.",
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  const chat = parseChatRequest(await request.json().catch(() => null));
  if (!chat.ok) return fail(400, "invalid_request", chat.message);

  try {
    // The timeout covers the wait for the first byte. `maxDuration` covers the rest.
    const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 20_000 });
    const reply = await startMariaReply({
      client,
      model: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL,
      system: await getSystemPrompt(),
      messages: chat.messages,
      visitor,
      signal: request.signal,
    });
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reply.events.next();
          if (done) controller.close();
          else controller.enqueue(encoder.encode(encodeChatEvent(value)));
        } catch (error) {
          if (!request.signal.aborted) logFailure(error);
          controller.error(error);
        }
      },
      // The visitor closed the page or started a new chat, so stop paying for the reply.
      cancel: () => reply.abort(),
    });

    return new Response(body, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (!request.signal.aborted) logFailure(error);
    const status = error instanceof Anthropic.APIError ? error.status : undefined;
    return status === 429 || status === 529
      ? fail(503, "busy", "Sorry, I'm a bit busy right now. Please try again in a minute.")
      : fail(503, "unavailable", "Sorry, I can't answer right now. Please try again later.");
  }
}

/** Says what broke. Visitors' messages are never logged. */
function logFailure(error: unknown) {
  if (error instanceof Anthropic.APIError) {
    console.error(`Maria got an error from Claude (request ${error.requestID ?? "unknown"}): ${error.message}`);
  } else {
    console.error("Maria couldn't answer:", error);
  }
}
