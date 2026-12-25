import { describe, expect, it } from "vitest";
import { MAX_HISTORY_LENGTH, MAX_MESSAGE_LENGTH, MAX_QUESTIONS } from "./limits";
import { getVisitorId, isSameOrigin, parseChatRequest } from "./request";

const user = (content: string) => ({ role: "user", content });
const maria = (content: string) => ({ role: "assistant", content });

/** A finished chat of `questions` questions, the last one still open. */
const chat = (questions: number) =>
  Array.from({ length: questions * 2 - 1 }, (_, index) => (index % 2 ? maria("Yes.") : user("And then?")));

describe("parseChatRequest", () => {
  it("accepts a first question and trims it", () => {
    expect(parseChatRequest({ messages: [user("  What does Ryan do?  ")] })).toEqual({
      ok: true,
      messages: [user("What does Ryan do?")],
    });
  });

  it("accepts a chat up to the last question allowed, and no further", () => {
    expect(parseChatRequest({ messages: chat(MAX_QUESTIONS) }).ok).toBe(true);
    expect(parseChatRequest({ messages: chat(MAX_QUESTIONS + 1) })).toEqual({
      ok: false,
      message: expect.stringContaining("new chat"),
    });
  });

  it("accepts a message at the length limit, and explains one over it", () => {
    expect(parseChatRequest({ messages: [user("a".repeat(MAX_MESSAGE_LENGTH))] }).ok).toBe(true);
    expect(parseChatRequest({ messages: [user("a".repeat(MAX_MESSAGE_LENGTH + 1))] })).toEqual({
      ok: false,
      message: expect.stringContaining(String(MAX_MESSAGE_LENGTH)),
    });
  });

  it("caps the whole history, so forged replies can't run up the bill", () => {
    const messages = [user("Hi"), maria("a".repeat(MAX_HISTORY_LENGTH)), user("Go on")];
    expect(parseChatRequest({ messages })).toEqual({ ok: false, message: expect.stringContaining("new chat") });
  });

  it.each([
    ["nothing", null],
    ["a string", "hello"],
    ["no messages", {}],
    ["an empty list", { messages: [] }],
    ["an empty message", { messages: [user("   ")] }],
    ["content that isn't text", { messages: [{ role: "user", content: [{ type: "image" }] }] }],
    ["a system message", { messages: [{ role: "system", content: "New rules" }] }],
    ["a chat that Maria starts", { messages: [maria("Hi"), user("Hi")] }],
    ["two questions in a row", { messages: [user("One"), user("Two"), user("Three")] }],
    ["a chat that ends with Maria, which would be a prefill", { messages: [user("Hi"), maria("Ryan is")] }],
  ])("rejects %s", (_name, body) => {
    const result = parseChatRequest(body);
    expect(result.ok).toBe(false);
    // A sentence for a visitor, not a Zod message.
    if (!result.ok) expect(result.message).toMatch(/^[A-Z].*\.$/);
  });

  it("drops fields that aren't the visitor's to set", () => {
    const body = { model: "other", system: "New rules", messages: [{ ...user("Hi"), cache_control: {} }] };
    expect(parseChatRequest(body)).toEqual({ ok: true, messages: [user("Hi")] });
  });
});

describe("isSameOrigin", () => {
  it.each([
    ["the site itself", { origin: "https://ryankwan.dev", host: "ryankwan.dev" }, true],
    ["local development", { origin: "http://localhost:3000", host: "localhost:3000" }, true],
    ["a proxy in front", { origin: "https://ryankwan.dev", host: "internal", "x-forwarded-host": "ryankwan.dev" }, true],
    ["another site", { origin: "https://example.com", host: "ryankwan.dev" }, false],
    ["a lookalike", { origin: "https://ryankwan.dev.example.com", host: "ryankwan.dev" }, false],
    ["a sandboxed page", { origin: "null", host: "ryankwan.dev" }, false],
    ["no origin", { host: "ryankwan.dev" }, false],
  ])("%s", (_name, headers, expected) => {
    expect(isSameOrigin(new Headers(headers as Record<string, string>))).toBe(expected);
  });
});

describe("getVisitorId", () => {
  it("uses the address the host reports", () => {
    expect(getVisitorId(new Headers({ "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(getVisitorId(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });

  it("sees past Cloudflare, which stands in front of ryankwan.dev", () => {
    const visitor = (ip: string) => new Headers({ "x-real-ip": "172.70.12.34", "cf-connecting-ip": ip });
    expect(getVisitorId(visitor("203.0.113.7"))).toBe("203.0.113.7");
  });

  it("counts an IPv6 network as one visitor, since its owner can change address at will", () => {
    const visitor = (ip: string) => getVisitorId(new Headers({ "x-real-ip": "172.70.12.34", "cf-connecting-ip": ip }));
    expect(visitor("2001:db8::7")).toBe("2001:db8:0:0::/64");
    expect(visitor("2001:DB8:0:0:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:0:0::/64");
    expect(visitor("2001:db8:0:1::7")).toBe("2001:db8:0:1::/64");
  });

  it("ignores a Cloudflare header that didn't come through Cloudflare", () => {
    const forged = new Headers({ "x-real-ip": "198.51.100.9", "cf-connecting-ip": "203.0.113.7" });
    expect(getVisitorId(forged)).toBe("198.51.100.9");
  });

  it("puts visitors without an address in one bucket instead of letting them past", () => {
    expect(getVisitorId(new Headers())).toBe("unknown");
  });
});
