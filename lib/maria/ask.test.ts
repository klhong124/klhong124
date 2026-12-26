import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askMaria, UNREACHABLE } from "./ask";

const messages = [{ role: "user" as const, content: "What does Ryan do?" }];
const server = vi.fn<typeof fetch>();

/** A reply that arrives in these pieces, then ends or breaks. */
const streams = (pieces: Uint8Array[], breaks = false) =>
  new Response(
    new ReadableStream({
      pull(controller) {
        const piece = pieces.shift();
        if (piece) controller.enqueue(piece);
        else if (breaks) controller.error(new TypeError("network error"));
        else controller.close();
      },
    }),
  );
const bytes = (text: string) => new TextEncoder().encode(text);

function ask() {
  const seen: string[] = [];
  const reply = askMaria(messages, { signal: new AbortController().signal, onText: (text) => seen.push(text) });
  return { reply, seen };
}

beforeEach(() => vi.stubGlobal("fetch", server.mockReset()));
afterEach(() => vi.unstubAllGlobals());

describe("askMaria", () => {
  it("sends the chat and hands over the reply so far each time more arrives", async () => {
    server.mockResolvedValue(
      streams([
        bytes('{"type":"text","text":"He builds "}\n'),
        bytes('{"type":"text","text":"web apps."}\n'),
      ]),
    );
    const { reply, seen } = ask();
    expect(await reply).toBe("He builds web apps.");
    expect(seen).toEqual(["He builds ", "He builds web apps."]);

    const [url, init] = server.mock.calls[0];
    expect(url).toBe("/api/chat");
    expect(JSON.parse(String(init?.body))).toEqual({ messages });
  });

  it("puts a character back together when it arrives in two pieces", async () => {
    const line = bytes('{"type":"text","text":"£"}\n');
    server.mockResolvedValue(streams([line.slice(0, 24), line.slice(24)]));
    expect(await ask().reply).toBe("£");
  });

  it("hands over a notice when Maria sends a message, without putting it in the reply", async () => {
    const notices: { status: string; message: string }[] = [];
    server.mockResolvedValue(
      streams([
        bytes('{"type":"notice","status":"sending","message":"Sending your message to Ryan…"}\n'),
        bytes('{"type":"notice","status":"sent","message":"Thanks — your message is on its way."}\n'),
        bytes('{"type":"text","text":"I\'ve sent that."}\n'),
      ]),
    );
    const reply = await askMaria(messages, {
      signal: new AbortController().signal,
      onText: () => {},
      onNotice: (notice) => notices.push(notice),
    });
    expect(reply).toBe("I've sent that.");
    expect(notices).toEqual([
      { status: "sending", message: "Sending your message to Ryan…" },
      { status: "sent", message: "Thanks — your message is on its way." },
    ]);
  });

  it("passes on what the server says went wrong", async () => {
    server.mockResolvedValue(Response.json({ error: { code: "rate_limited", message: "Slow down." } }, { status: 429 }));
    await expect(ask().reply).rejects.toThrow("Slow down.");
  });

  it.each([
    ["the visitor is offline", () => server.mockRejectedValue(new TypeError("Failed to fetch"))],
    ["the connection breaks in the middle", () => server.mockResolvedValue(streams([bytes('{"type":"text","text":"He"}\n')], true))],
    ["the host answers with its own error page", () => server.mockResolvedValue(new Response("<h1>504</h1>", { status: 504 }))],
  ])("has words of its own when %s", async (_name, arrange) => {
    arrange();
    await expect(ask().reply).rejects.toThrow(UNREACHABLE);
  });
});
