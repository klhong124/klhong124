import type Anthropic from "@anthropic-ai/sdk";
import type {
  ContentBlockParam,
  MessageParam,
  MessageStreamEvent,
  StopReason,
  ToolResultBlockParam,
} from "@anthropic-ai/sdk/resources/messages";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { contactClaudeTools, executeContactTool } from "@/lib/mcp/contact-tools";
import type { ChatMessage } from "./request";

/** Room for a short answer and for the thinking before it, which counts too. */
export const MAX_TOKENS = 2_048;

/** Tool rounds in one visitor question, so a loop can't run up the bill. */
const MAX_TOOL_ROUNDS = 4;

export const SENDING_MESSAGE = "Sending your message to Ryan…";

export type ChatNotice = {
  status: "sending" | "sent" | "failed";
  message: string;
};

export type ChatStreamEvent = { type: "text"; text: string } | ({ type: "notice" } & ChatNotice);

type LiveBlock =
  | { type: "text"; text: string }
  | { type: "thinking"; thinking: string; signature: string }
  | { type: "redacted_thinking"; data: string }
  | { type: "tool_use"; id: string; name: string; json: string };

type Turn = {
  content: ContentBlockParam[];
  toolUses: Extract<LiveBlock, { type: "tool_use" }>[];
  stopReason: StopReason | null;
  answered: boolean;
};

type StreamOptions = {
  client: Anthropic;
  model: string;
  system: string;
  messages: ChatMessage[];
  visitor: string;
  signal: AbortSignal;
};

type ClaudeStream = AsyncIterable<MessageStreamEvent> & { controller: { abort: () => void } };

function textEvent(text: string): ChatStreamEvent {
  return { type: "text", text };
}

function notice(status: ChatNotice["status"], message: string): ChatStreamEvent {
  return { type: "notice", status, message };
}

function parseToolInput(json: string): unknown {
  if (!json.trim()) return {};
  return JSON.parse(json);
}

function toContent(blocks: LiveBlock[]): ContentBlockParam[] {
  const content: ContentBlockParam[] = [];
  for (const block of blocks) {
    if (!block) continue;
    if (block.type === "text" && block.text) content.push({ type: "text", text: block.text });
    else if (block.type === "thinking") {
      content.push({ type: "thinking", thinking: block.thinking, signature: block.signature });
    } else if (block.type === "redacted_thinking") {
      content.push({ type: "redacted_thinking", data: block.data });
    } else if (block.type === "tool_use") {
      let input: unknown = {};
      try {
        input = parseToolInput(block.json);
      } catch {
        input = {};
      }
      content.push({ type: "tool_use", id: block.id, name: block.name, input });
    }
  }
  return content;
}

/** Collects one Claude turn, yielding the visitor-facing words as they arrive. */
async function* readTurn(events: AsyncIterable<MessageStreamEvent>): AsyncGenerator<ChatStreamEvent, Turn> {
  const blocks: LiveBlock[] = [];
  let answered = false;
  let stopReason: StopReason | null = null;

  const blockAt = (index: number, fallback: LiveBlock) => {
    blocks[index] ??= fallback;
    return blocks[index];
  };

  for await (const event of events) {
    if (event.type === "content_block_start") {
      const start = event.content_block;
      if (start.type === "text") blocks[event.index] = { type: "text", text: start.text };
      else if (start.type === "thinking") {
        blocks[event.index] = { type: "thinking", thinking: start.thinking, signature: start.signature };
      } else if (start.type === "redacted_thinking") {
        blocks[event.index] = { type: "redacted_thinking", data: start.data };
      } else if (start.type === "tool_use") {
        blocks[event.index] = { type: "tool_use", id: start.id, name: start.name, json: "" };
      }
    } else if (event.type === "content_block_delta") {
      if (event.delta.type === "text_delta") {
        const block = blockAt(event.index, { type: "text", text: "" });
        if (block.type === "text") block.text += event.delta.text;
        answered ||= event.delta.text.trim() !== "";
        yield textEvent(event.delta.text);
      } else if (event.delta.type === "thinking_delta") {
        const block = blockAt(event.index, { type: "thinking", thinking: "", signature: "" });
        if (block.type === "thinking") block.thinking += event.delta.thinking;
      } else if (event.delta.type === "signature_delta") {
        const block = blockAt(event.index, { type: "thinking", thinking: "", signature: "" });
        if (block.type === "thinking") block.signature += event.delta.signature;
      } else if (event.delta.type === "input_json_delta") {
        const block = blockAt(event.index, { type: "tool_use", id: "", name: "", json: "" });
        if (block.type === "tool_use") block.json += event.delta.partial_json;
      }
    } else if (event.type === "message_delta") {
      stopReason = event.delta.stop_reason;
    }
  }

  if (!stopReason) throw new Error("The reply ended early.");
  return {
    content: toContent(blocks),
    toolUses: blocks.filter((block): block is Extract<LiveBlock, { type: "tool_use" }> => block?.type === "tool_use"),
    stopReason,
    answered,
  };
}

async function runTool(
  tool: Extract<LiveBlock, { type: "tool_use" }>,
  visitor: string,
): Promise<{ result: ToolResultBlockParam; events: ChatStreamEvent[] }> {
  const events: ChatStreamEvent[] = [];
  if (tool.name === "leave_message") events.push(notice("sending", SENDING_MESSAGE));

  let input: unknown = {};
  try {
    input = parseToolInput(tool.json);
  } catch {
    const message = "Please check the name, email and message, then try again.";
    if (tool.name === "leave_message") events.push(notice("failed", message));
    return {
      result: { type: "tool_result", tool_use_id: tool.id, content: message, is_error: true },
      events,
    };
  }

  const outcome = await executeContactTool(tool.name, input, visitor);
  if (tool.name === "leave_message") {
    events.push(notice(outcome.isError ? "failed" : "sent", outcome.isError ? outcome.text : CONTACT_SUCCESS_MESSAGE));
  } else if (outcome.isError) {
    events.push(notice("failed", outcome.text));
  }

  return {
    result: {
      type: "tool_result",
      tool_use_id: tool.id,
      content: outcome.text,
      is_error: outcome.isError,
    },
    events,
  };
}

async function openTurn(
  client: Anthropic,
  model: string,
  system: string,
  messages: MessageParam[],
  tools: ReturnType<typeof contactClaudeTools>,
  signal: AbortSignal,
): Promise<ClaudeStream> {
  return client.messages.create(
    {
      model,
      max_tokens: MAX_TOKENS,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages,
      tools,
      stream: true,
    },
    { signal },
  );
}

/**
 * Starts Maria's reply, running Contact MCP tools between Claude turns when
 * she asks for them. The first request is opened before this returns, so a
 * failure at Claude's end can still become a 503. Sampling parameters, a
 * thinking budget and prefills stay off, because Haiku 5.5 rejects them.
 */
export async function startMariaReply({
  client,
  model,
  system,
  messages,
  visitor,
  signal,
}: StreamOptions): Promise<{ events: AsyncGenerator<ChatStreamEvent>; abort: () => void }> {
  const tools = contactClaudeTools();
  let current = await openTurn(client, model, system, messages, tools, signal);

  async function* events(): AsyncGenerator<ChatStreamEvent> {
    let history: MessageParam[] = messages;
    let answered = false;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const turn = yield* readTurn(current);
      answered ||= turn.answered;

      if (turn.stopReason !== "tool_use") {
        const gap = answered ? "\n\n" : "";
        if (turn.stopReason === "refusal") {
          yield textEvent(`${gap}Sorry, I can't help with that. You can ask me about Ryan's work, or start a new chat.`);
        } else if (!answered) {
          yield textEvent("Sorry, I lost my words there. Could you ask that another way?");
        } else if (turn.stopReason === "max_tokens") {
          yield textEvent(`${gap}I ran out of room there. Ask me to go on, or about one part of it.`);
        }
        return;
      }

      const results: ToolResultBlockParam[] = [];
      for (const tool of turn.toolUses) {
        const ran = await runTool(tool, visitor);
        for (const event of ran.events) yield event;
        results.push(ran.result);
      }

      history = [
        ...history,
        { role: "assistant", content: turn.content },
        { role: "user", content: results },
      ];
      if (round === MAX_TOOL_ROUNDS - 1) break;
      current = await openTurn(client, model, system, history, tools, signal);
    }

    yield textEvent(
      answered
        ? "\n\nI couldn't finish that. Please try again, or use the contact form."
        : "I couldn't finish that. Please try again, or use the contact form.",
    );
  }

  return {
    events: events(),
    abort: () => current.controller.abort(),
  };
}

/** One NDJSON line for the chat stream. */
export function encodeChatEvent(event: ChatStreamEvent): string {
  return `${JSON.stringify(event)}\n`;
}
