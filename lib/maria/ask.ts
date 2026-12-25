import type { ChatMessage } from "./request";

export const UNREACHABLE = "I lost the connection. Please check yours and try again.";

type Options = {
  signal: AbortSignal;
  /** Called with the whole reply so far each time more of it arrives. */
  onText: (text: string) => void;
};

/** Sends the chat to Maria and resolves with her reply. Every error it throws has a message for the visitor. */
export async function askMaria(messages: ChatMessage[], { signal, onText }: Options): Promise<string> {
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
  try {
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      reply += chunk.value;
      onText(reply);
    }
  } catch {
    throw new Error(UNREACHABLE);
  }
  return reply;
}
