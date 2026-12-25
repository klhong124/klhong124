import Anthropic from "@anthropic-ai/sdk";
import type { MessageStreamEvent, StopReason } from "@anthropic-ai/sdk/resources/messages";
import { RATE_LIMITS } from "@/lib/maria/limits";
import { createRateLimiter } from "@/lib/maria/rate-limit";
import { getVisitorId, isSameOrigin, parseChatRequest } from "@/lib/maria/request";
import { getSystemPrompt } from "@/lib/maria/system-prompt";

/** Seconds before Vercel cuts a reply off. Most take a few. */
export const maxDuration = 60;

const DEFAULT_MODEL = "claude-haiku-5-5";

/** Room for a short answer and for the thinking before it, which counts too. */
const MAX_TOKENS = 2_048;

const limiter = createRateLimiter(RATE_LIMITS);

/** Errors are JSON with a message for the visitor. A reply is plain text, so the status tells them apart. */
function fail(status: number, code: string, message: string, headers?: Record<string, string>) {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** The text of Claude's reply as it arrives, ending with a line of explanation if it was cut short. */
async function* readReply(events: AsyncIterable<MessageStreamEvent>): AsyncGenerator<string> {
  let answered = false;
  let stopReason: StopReason | null = null;

  for await (const event of events) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      answered ||= event.delta.text.trim() !== "";
      yield event.delta.text;
    } else if (event.type === "message_delta") {
      stopReason = event.delta.stop_reason;
    }
  }

  if (!stopReason) throw new Error("The reply ended early.");
  const gap = answered ? "\n\n" : "";
  if (stopReason === "refusal") {
    yield `${gap}Sorry, I can't help with that. You can ask me about Ryan's work, or start a new chat.`;
  } else if (!answered) {
    yield "Sorry, I lost my words there. Could you ask that another way?";
  } else if (stopReason === "max_tokens") {
    yield `${gap}I ran out of room there. Ask me to go on, or about one part of it.`;
  }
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

  const limit = limiter.check(getVisitorId(request.headers));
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
    // No sampling parameters, thinking budget or effort: the current models reject
    // some of them, and leaving them out lets ANTHROPIC_MODEL name any model.
    const events = await client.messages.create(
      {
        model: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL,
        max_tokens: MAX_TOKENS,
        // The prompt is the same for everyone, so all but the first question read it from the cache.
        system: [{ type: "text", text: await getSystemPrompt(), cache_control: { type: "ephemeral" } }],
        messages: chat.messages,
        stream: true,
      },
      { signal: request.signal },
    );

    const reply = readReply(events);
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const { done, value } = await reply.next();
          if (done) controller.close();
          else controller.enqueue(encoder.encode(value));
        } catch (error) {
          if (!request.signal.aborted) logFailure(error);
          controller.error(error);
        }
      },
      // The visitor closed the page or started a new chat, so stop paying for the reply.
      cancel: () => events.controller.abort(),
    });

    return new Response(body, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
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
