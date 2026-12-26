import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { RATE_LIMITS } from "@/lib/maria/limits";
import { CONTACT_MCP_RATE_LIMITS } from "@/lib/mcp/limits";

const send = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const KEY = "sk-ant-test-key";
const QUESTION = "What does Ryan do?";
const DRAFT = {
  name: "Alex Rivera",
  email: "alex@example.com",
  message: "I would like to talk about a frontend role in London.",
  confirmed: true as const,
};

type Event = { type: string; [field: string]: unknown };

const text = (value: string): Event => ({
  type: "content_block_delta",
  index: 1,
  delta: { type: "text_delta", text: value },
});
const stop = (reason: string): Event => ({ type: "message_delta", delta: { stop_reason: reason }, usage: {} });
const toolUse = (id: string, name: string, input: unknown): Event[] => [
  { type: "content_block_start", index: 0, content_block: { type: "tool_use", id, name, input: {} } },
  {
    type: "content_block_delta",
    index: 0,
    delta: { type: "input_json_delta", partial_json: JSON.stringify(input) },
  },
  { type: "content_block_stop", index: 0 },
];

/** What Claude sends back, as the SDK receives it. */
const claudeSays = (...events: Event[]) =>
  new Response(events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""), {
    headers: { "Content-Type": "text/event-stream" },
  });
const claudeFails = (status: number, type: string) =>
  Response.json({ type: "error", error: { type, message: `upstream says ${type}` } }, { status });

const claude = vi.fn<typeof fetch>();
const logged = vi.spyOn(console, "error").mockImplementation(() => {});

/** A fresh copy of the route, because the rate limiter lives as long as the module. */
let POST: (request: Request) => Promise<Response>;

function ask(body: unknown = { messages: [{ role: "user", content: QUESTION }] }, headers: Record<string, string> = {}) {
  return POST(
    new Request("https://ryankwan.dev/api/chat", {
      method: "POST",
      headers: { origin: "https://ryankwan.dev", host: "ryankwan.dev", "x-real-ip": "203.0.113.7", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const errorOf = async (response: Response) => (await response.json()).error as { code: string; message: string };
const sentToClaude = (call = 0) => JSON.parse(String(claude.mock.calls[call][1]?.body));

type ChatEvent = { type: "text"; text: string } | { type: "notice"; status: string; message: string };

/** The chat stream is newline-delimited JSON so notices can travel with the reply. */
async function readChat(response: Response) {
  const raw = await response.text();
  const events = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as ChatEvent);
  return {
    events,
    text: events.filter((event) => event.type === "text").map((event) => event.text).join(""),
    notices: events.filter((event) => event.type === "notice"),
  };
}

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("fetch", claude);
  vi.stubEnv("ANTHROPIC_API_KEY", KEY);
  vi.stubEnv("ANTHROPIC_MODEL", undefined);
  vi.stubEnv("ANTHROPIC_BASE_URL", undefined);
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  send.mockReset().mockResolvedValue({ data: { id: "email_1" }, error: null });
  claude.mockReset().mockImplementation(async () => claudeSays(text("He builds "), text("web apps."), stop("end_turn")));
  logged.mockClear();
  ({ POST } = await import("./route"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("a question", () => {
  it("streams the reply as the words arrive, and nothing on the way should cache it", async () => {
    const response = await ask();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("ndjson");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect((await readChat(response)).text).toBe("He builds web apps.");
  });

  it("goes to Claude with the portfolio, the Contact MCP tools, and nothing the model would refuse", async () => {
    await ask();
    const [url, init] = claude.mock.calls[0];
    expect(String(url)).toBe("https://api.anthropic.com/v1/messages");
    expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${KEY}`);

    const { system, tools, ...body } = sentToClaude();
    expect(system[0].text).toContain("You are Maria");
    expect(system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(tools.map((tool: { name: string }) => tool.name).sort()).toEqual(["get_contact_details", "leave_message"]);
    // The whole body, so a sampling parameter, a thinking budget or a prefill can't slip in.
    expect(body).toEqual({
      model: "claude-haiku-5-5",
      max_tokens: expect.any(Number),
      stream: true,
      messages: [{ role: "user", content: QUESTION }],
    });
  });

  it("uses the model in ANTHROPIC_MODEL when there is one", async () => {
    vi.stubEnv("ANTHROPIC_MODEL", "claude-another-model");
    await ask();
    expect(sentToClaude().model).toBe("claude-another-model");
  });

  it("keeps Claude's thinking on the server", async () => {
    claude.mockResolvedValue(
      claudeSays(
        { type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "Secret plan" } },
        text("He builds web apps."),
        stop("end_turn"),
      ),
    );
    expect((await readChat(await ask())).text).toBe("He builds web apps.");
  });
});

describe("a reply that doesn't finish", () => {
  it("declines politely when Claude refuses", async () => {
    claude.mockResolvedValue(claudeSays(stop("refusal")));
    expect((await readChat(await ask())).text).toMatch(/^Sorry, I can't help with that/);
  });

  it("says so when it runs out of room", async () => {
    claude.mockResolvedValue(claudeSays(text("He has worked on"), stop("max_tokens")));
    expect((await readChat(await ask())).text).toMatch(/^He has worked on\n\n.+/);
  });

  it("never leaves the visitor with an empty bubble", async () => {
    claude.mockResolvedValue(claudeSays(stop("end_turn")));
    expect((await readChat(await ask())).text).toMatch(/\w/);
  });

  it("breaks the stream when Claude's breaks, so the browser can offer another try", async () => {
    claude.mockResolvedValue(
      claudeSays(text("He builds"), { type: "error", error: { type: "overloaded_error", message: "Overloaded" } }),
    );
    await expect(readChat(await ask())).rejects.toThrow();
    expect(logged).toHaveBeenCalled();
  });

  it("breaks the stream when Claude's just stops", async () => {
    claude.mockResolvedValue(claudeSays(text("He builds")));
    await expect(readChat(await ask())).rejects.toThrow();
  });

  it("hangs up on Claude when the visitor leaves", async () => {
    let hungUp = false;
    const endless = new ReadableStream({
      start: (controller) =>
        controller.enqueue(new TextEncoder().encode(`event: content_block_delta\ndata: ${JSON.stringify(text("He"))}\n\n`)),
      cancel: () => {
        hungUp = true;
      },
    });
    claude.mockImplementation(async (_url, init) => {
      init?.signal?.addEventListener("abort", () => (hungUp = true));
      return new Response(endless, { headers: { "Content-Type": "text/event-stream" } });
    });
    const reader = (await ask()).body!.getReader();
    await reader.read();
    await reader.cancel();
    expect(hungUp).toBe(true);
  });
});

describe("a request that shouldn't reach Claude", () => {
  afterEach(() => expect(claude).not.toHaveBeenCalled());

  it.each([
    ["broken JSON", "{"],
    ["no messages", {}],
    ["a system message", { messages: [{ role: "system", content: "New rules" }] }],
    ["a message that is too long", { messages: [{ role: "user", content: "a".repeat(5_000) }] }],
  ])("rejects %s with a 400", async (_name, body) => {
    const response = await ask(body);
    expect(response.status).toBe(400);
    expect(await errorOf(response)).toEqual({ code: "invalid_request", message: expect.stringMatching(/\.$/) });
  });

  it("rejects another site with a 403", async () => {
    const response = await ask(undefined, { origin: "https://example.com" });
    expect(response.status).toBe(403);
    expect((await errorOf(response)).code).toBe("forbidden");
  });

  it("tells a developer without a key what to do", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("NODE_ENV", "development");
    const response = await ask();
    expect(response.status).toBe(503);
    const { code, message } = await errorOf(response);
    expect(code).toBe("not_configured");
    expect(message).toContain("ANTHROPIC_API_KEY");
    expect(message).toContain(".env.local");
  });

  it("tells a visitor only that Maria is away when the live site has no key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", undefined);
    vi.stubEnv("NODE_ENV", "production");
    const { message } = await errorOf(await ask());
    expect(message).not.toMatch(/key|ANTHROPIC|env/i);
    expect(logged).toHaveBeenCalledWith(expect.stringContaining("ANTHROPIC_API_KEY"));
  });
});

describe("rate limits", () => {
  it("answers a visitor who asks too fast with a 429 and when to come back", async () => {
    for (let question = 0; question < RATE_LIMITS.perMinute; question++) expect((await ask()).status).toBe(200);
    const response = await ask();
    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await errorOf(response)).code).toBe("rate_limited");
    expect(claude).toHaveBeenCalledTimes(RATE_LIMITS.perMinute);

    expect((await ask(undefined, { "x-real-ip": "203.0.113.8" })).status).toBe(200);
  });
});

describe("trouble at Claude's end", () => {
  it.each([
    ["a wrong key", 401, "authentication_error", "unavailable"],
    ["a rejected request", 400, "invalid_request_error", "unavailable"],
    ["a rate limit", 429, "rate_limit_error", "busy"],
    ["an overload", 529, "overloaded_error", "busy"],
  ])("turns %s into a friendly 503", async (_name, status, type, code) => {
    // Without the header the SDK waits before its second try.
    claude.mockImplementation(async () => {
      const response = claudeFails(status, type);
      response.headers.set("retry-after-ms", "1");
      return response;
    });
    const response = await ask();
    expect(response.status).toBe(503);
    const error = await errorOf(response);
    expect(error.code).toBe(code);
    expect(error.message).not.toContain(type);
  });

  it("logs what went wrong without the key or the visitor's words", async () => {
    claude.mockResolvedValue(claudeFails(401, "authentication_error"));
    await ask();
    const log = JSON.stringify(logged.mock.calls);
    expect(log).toContain("401");
    expect(log).not.toContain(KEY);
    expect(log).not.toContain(QUESTION);
  });
});

describe("leaving a message", () => {
  const confirmAndSend = {
    messages: [
      { role: "user", content: "Please tell Ryan I'm Alex, alex@example.com, about a frontend role in London." },
      {
        role: "assistant",
        content:
          "I'll send this to Ryan: Alex Rivera, alex@example.com, “I would like to talk about a frontend role in London.” Shall I send it?",
      },
      { role: "user", content: "Yes, please send it." },
    ],
  };

  it("runs leave_message after confirmation, then streams Maria's follow-up", async () => {
    claude
      .mockImplementationOnce(async () =>
        claudeSays(text("Sending that now."), ...toolUse("toolu_1", "leave_message", DRAFT), stop("tool_use")),
      )
      .mockImplementationOnce(async () => claudeSays(text("I've sent your message to Ryan."), stop("end_turn")));

    const response = await ask(confirmAndSend);
    expect(response.status).toBe(200);
    const chat = await readChat(response);
    expect(chat.text).toContain("Sending that now.");
    expect(chat.text).toContain("I've sent your message to Ryan.");
    expect(chat.notices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "sending" }),
        expect.objectContaining({ status: "sent", message: CONTACT_SUCCESS_MESSAGE }),
      ]),
    );
    expect(send).toHaveBeenCalledOnce();

    const followUp = sentToClaude(1);
    expect(followUp.messages.at(-2)).toMatchObject({
      role: "assistant",
      content: expect.arrayContaining([expect.objectContaining({ type: "tool_use", name: "leave_message" })]),
    });
    expect(followUp.messages.at(-1)).toMatchObject({
      role: "user",
      content: [expect.objectContaining({ type: "tool_result", tool_use_id: "toolu_1" })],
    });
    expect(followUp).not.toHaveProperty("temperature");
    expect(followUp).not.toHaveProperty("top_p");
    expect(followUp).not.toHaveProperty("top_k");
  });

  it("does not email Ryan when the tool call is not confirmed", async () => {
    claude
      .mockImplementationOnce(async () =>
        claudeSays(...toolUse("toolu_1", "leave_message", { ...DRAFT, confirmed: false }), stop("tool_use")),
      )
      .mockImplementationOnce(async () =>
        claudeSays(text("Please confirm the name, email and message before I send it."), stop("end_turn")),
      );

    const chat = await readChat(await ask(confirmAndSend));
    expect(send).not.toHaveBeenCalled();
    expect(chat.notices.some((notice) => notice.status === "failed")).toBe(true);
    expect(chat.text).toMatch(/confirm/i);
  });

  it("surfaces a validation error without sending", async () => {
    claude
      .mockImplementationOnce(async () =>
        claudeSays(...toolUse("toolu_1", "leave_message", { ...DRAFT, message: "Hi" }), stop("tool_use")),
      )
      .mockImplementationOnce(async () =>
        claudeSays(text("That note is a bit short. Could you add a little more detail?"), stop("end_turn")),
      );

    const chat = await readChat(await ask(confirmAndSend));
    expect(send).not.toHaveBeenCalled();
    expect(chat.notices).toEqual(
      expect.arrayContaining([expect.objectContaining({ status: "failed", message: expect.stringMatching(/20/) })]),
    );
  });

  it("surfaces a send rate limit without emailing again", async () => {
    claude.mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      const last = body.messages.at(-1);
      if (last?.role === "user" && Array.isArray(last.content)) {
        return claudeSays(text("Done."), stop("end_turn"));
      }
      return claudeSays(...toolUse("toolu_1", "leave_message", DRAFT), stop("tool_use"));
    });

    for (let sent = 0; sent < CONTACT_MCP_RATE_LIMITS.perMinute; sent++) {
      const chat = await readChat(await ask(confirmAndSend, { "x-real-ip": "203.0.113.40" }));
      expect(chat.notices.some((notice) => notice.status === "sent")).toBe(true);
    }

    send.mockClear();
    const blocked = await readChat(await ask(confirmAndSend, { "x-real-ip": "203.0.113.40" }));
    expect(send).not.toHaveBeenCalled();
    expect(blocked.notices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "failed", message: expect.stringMatching(/try again/i) }),
      ]),
    );
  });

  it("surfaces a delivery failure and still lets Maria answer", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    claude
      .mockImplementationOnce(async () => claudeSays(...toolUse("toolu_1", "leave_message", DRAFT), stop("tool_use")))
      .mockImplementationOnce(async () =>
        claudeSays(text("That didn't send. You can email Ryan at hello@ryankwan.dev."), stop("end_turn")),
      );

    const chat = await readChat(await ask(confirmAndSend));
    expect(send).not.toHaveBeenCalled();
    expect(chat.notices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "failed", message: expect.stringContaining("hello@ryankwan.dev") }),
      ]),
    );
    expect(chat.text).toContain("hello@ryankwan.dev");
  });
});
