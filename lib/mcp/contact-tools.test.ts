import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { CONTACT_MCP_RATE_LIMITS } from "./limits";

const send = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const MESSAGE = {
  name: "Alex Rivera",
  email: "alex@example.com",
  message: "I would like to talk about a frontend role in London.",
  confirmed: true as const,
};

let executeContactTool: typeof import("./contact-tools").executeContactTool;
let contactClaudeTools: typeof import("./contact-tools").contactClaudeTools;
let CONTACT_TOOL_DEFINITIONS: typeof import("./contact-tools").CONTACT_TOOL_DEFINITIONS;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  send.mockReset().mockResolvedValue({ data: { id: "email_1" }, error: null });
  ({ executeContactTool, contactClaudeTools, CONTACT_TOOL_DEFINITIONS } = await import("./contact-tools"));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Contact MCP tool definitions", () => {
  it("names the same tools an MCP client lists", () => {
    expect(CONTACT_TOOL_DEFINITIONS.map((tool) => tool.name).sort()).toEqual([
      "get_contact_details",
      "leave_message",
    ]);
    expect(CONTACT_TOOL_DEFINITIONS.find((tool) => tool.name === "leave_message")?.description).toMatch(/confirm/i);
  });

  it("exposes those tools to Claude with JSON Schema and the confirmation rule", () => {
    const tools = contactClaudeTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["get_contact_details", "leave_message"]);
    const leave = tools.find((tool) => tool.name === "leave_message");
    expect(leave?.description).toMatch(/confirm/i);
    expect(leave?.input_schema).toMatchObject({
      type: "object",
      required: expect.arrayContaining(["name", "email", "message", "confirmed"]),
    });
    expect(leave?.input_schema.properties).toMatchObject({
      confirmed: expect.objectContaining({ const: true }),
    });
  });
});

describe("executeContactTool", () => {
  it("returns Ryan's public contact details", async () => {
    const result = await executeContactTool("get_contact_details", {}, "203.0.113.7");
    expect(result.isError).toBeFalsy();
    expect(result.text).toContain("hello@ryankwan.dev");
    expect(result.structured).toMatchObject({ email: "hello@ryankwan.dev", mcp: "https://ryankwan.dev/mcp" });
  });

  it("emails Ryan after the person has confirmed", async () => {
    const result = await executeContactTool("leave_message", MESSAGE, "203.0.113.7");
    expect(result.isError).toBeFalsy();
    expect(result.structured).toEqual({ delivered: true, detail: CONTACT_SUCCESS_MESSAGE });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0].replyTo).toBe(MESSAGE.email);
  });

  it("refuses a message the person has not confirmed", async () => {
    const result = await executeContactTool("leave_message", { ...MESSAGE, confirmed: false }, "203.0.113.7");
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/confirm/i);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a message that is too short", async () => {
    const result = await executeContactTool("leave_message", { ...MESSAGE, message: "Hi" }, "203.0.113.7");
    expect(result.isError).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it("tells the caller to use email when sending is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await executeContactTool("leave_message", MESSAGE, "203.0.113.7");
    expect(result.isError).toBe(true);
    expect(result.text).toContain("hello@ryankwan.dev");
    expect(send).not.toHaveBeenCalled();
    logged.mockRestore();
  });

  it("caps how many messages one visitor can send", async () => {
    for (let sent = 0; sent < CONTACT_MCP_RATE_LIMITS.perMinute; sent++) {
      expect((await executeContactTool("leave_message", MESSAGE, "203.0.113.9")).isError).toBeFalsy();
    }
    const blocked = await executeContactTool("leave_message", MESSAGE, "203.0.113.9");
    expect(blocked.isError).toBe(true);
    expect(blocked.text).toMatch(/try again/i);
    expect(send).toHaveBeenCalledTimes(CONTACT_MCP_RATE_LIMITS.perMinute);
  });

  it("rejects a tool Maria does not have", async () => {
    const result = await executeContactTool("delete_everything", {}, "203.0.113.7");
    expect(result.isError).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });
});
