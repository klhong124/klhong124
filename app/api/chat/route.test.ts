import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RATE_LIMITS } from "@/lib/maria/limits";

const KEY = "sk-ant-test-key";
const QUESTION = "What does Ryan do?";

type Event = { type: string; [field: string]: unknown };

const text = (value: string): Event => ({
  type: "content_block_delta",
  index: 1,
  delta: { type: "text_delta", text: value },
});
const stop = (reason: string): Event => ({ type: "message_delta", delta: { stop_reason: reason }, usage: {} });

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
const sentToClaude = () => JSON.parse(String(claude.mock.calls[0][1]?.body));

beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal("fetch", claude);
  vi.stubEnv("ANTHROPIC_API_KEY", KEY);
  vi.stubEnv("ANTHROPIC_MODEL", undefined);
  vi.stubEnv("ANTHROPIC_BASE_URL", undefined);
  claude.mockReset().mockImplementation(async () => claudeSays(text("He builds "), text("web apps."), stop("end_turn")));
  logged.mockClear();
  ({ POST } = await import("./route"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("a question", () => {
  it("streams the reply as plain text that nothing on the way should cache", async () => {
    const response = await ask();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(await response.text()).toBe("He builds web apps.");
  });

  it("goes to Claude with the portfolio, and with nothing the model would refuse", async () => {
    await ask();
    const [url, init] = claude.mock.calls[0];
    expect(String(url)).toBe("https://api.anthropic.com/v1/messages");
    expect(new Headers(init?.headers).get("authorization")).toBe(`Bearer ${KEY}`);

    const { system, ...body } = sentToClaude();
    expect(system[0].text).toContain("You are Maria");
    expect(system[0].cache_control).toEqual({ type: "ephemeral" });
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
    expect(await (await ask()).text()).toBe("He builds web apps.");
  });
});

describe("a reply that doesn't finish", () => {
  it("declines politely when Claude refuses", async () => {
    claude.mockResolvedValue(claudeSays(stop("refusal")));
    expect(await (await ask()).text()).toMatch(/^Sorry, I can't help with that/);
  });

  it("says so when it runs out of room", async () => {
    claude.mockResolvedValue(claudeSays(text("He has worked on"), stop("max_tokens")));
    expect(await (await ask()).text()).toMatch(/^He has worked on\n\n.+/);
  });

  it("never leaves the visitor with an empty bubble", async () => {
    claude.mockResolvedValue(claudeSays(stop("end_turn")));
    expect(await (await ask()).text()).toMatch(/\w/);
  });

  it("breaks the stream when Claude's breaks, so the browser can offer another try", async () => {
    claude.mockResolvedValue(
      claudeSays(text("He builds"), { type: "error", error: { type: "overloaded_error", message: "Overloaded" } }),
    );
    await expect((await ask()).text()).rejects.toThrow();
    expect(logged).toHaveBeenCalled();
  });

  it("breaks the stream when Claude's just stops", async () => {
    claude.mockResolvedValue(claudeSays(text("He builds")));
    await expect((await ask()).text()).rejects.toThrow();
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
