import type { ChatMessage } from "./request";
import type { ChatNotice, ChatStreamEvent } from "./reply";

export const UNREACHABLE = "I lost the connection. Please check yours and try again.";

type Options = {
  signal: AbortSignal;
  /** Called with the whole reply so far each time more of it arrives. */
  onText: (text: string) => void;
  /** Called when Maria starts, finishes or fails to send a message for the visitor. */
  onNotice?: (notice: ChatNotice) => void;
};

function readEvent(line: string): ChatStreamEvent {
  const event = JSON.parse(line) as ChatStreamEvent;
  if (event?.type === "text" && typeof event.text === "string") return event;
  if (
    event?.type === "notice" &&
    (event.status === "sending" || event.status === "sent" || event.status === "failed") &&
    typeof event.message === "string"
  ) {
    return event;
  }
  throw new Error(UNREACHABLE);
}

/** Sends the chat to Maria and resolves with her reply. Every error it throws has a message for the visitor. */
export async function askMaria(messages: ChatMessage[], { signal, onText, onNotice }: Options): Promise<string> {
  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch {
    throw new Error(UNREACHABLE);
  }

  if (!response.ok || !response.body) {
    // Our route explains itself in JSON. The host's own error pages don't.
    const body = await response.json().catch(() => null);
    throw new Error(body?.error?.message ?? UNREACHABLE);
  }

  let reply = "";
  let buffer = "";
  try {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    const take = (line: string) => {
      if (!line.trim()) return;
      const event = readEvent(line);
      if (event.type === "text") {
        reply += event.text;
        onText(reply);
      } else {
        onNotice?.({ status: event.status, message: event.message });
      }
    };

    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      buffer += chunk.value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) take(line);
    }
    take(buffer);
  } catch {
    throw new Error(UNREACHABLE);
  }
  return reply;
}
