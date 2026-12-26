import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { CONTACT_MCP_RATE_LIMITS } from "@/lib/mcp/limits";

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

const mcpRequest = (headers: Record<string, string> = {}) =>
  new Request("https://ryankwan.dev/mcp", {
    method: "POST",
    headers: {
      host: "ryankwan.dev",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "x-real-ip": "203.0.113.7",
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });

let handleContactMcp: (request: Request) => Promise<Response>;

async function connect(ip = "203.0.113.7") {
  const client = new Client({ name: "test-harness", version: "1.0.0" }, { versionNegotiation: { mode: "auto" } });
  const transport = new StreamableHTTPClientTransport(new URL("https://ryankwan.dev/mcp"), {
    fetch: (url, init) => {
      const headers = new Headers(init?.headers);
      headers.set("host", "ryankwan.dev");
      headers.set("x-real-ip", ip);
      return handleContactMcp(new Request(url, { ...init, headers }));
    },
  });
  await client.connect(transport);
  return client;
}

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  send.mockReset().mockResolvedValue({ data: { id: "email_1" }, error: null });
  ({ handleContactMcp } = await import("@/lib/mcp/handler"));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the Contact MCP", () => {
  it("lists leave_message so an assistant can send a confirmed note", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["get_contact_details", "leave_message"]);
    const leave = tools.find((tool) => tool.name === "leave_message");
    expect(leave?.description).toMatch(/confirm/i);
    await client.close();
  });

  it("emails Ryan after the person has confirmed", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "leave_message", arguments: MESSAGE });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual({ delivered: true, detail: CONTACT_SUCCESS_MESSAGE });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0].replyTo).toBe(MESSAGE.email);
    expect(send.mock.calls[0][0].text).toContain("Sent via the Contact MCP.");
    await client.close();
  });

  it("refuses a message the person has not confirmed", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "leave_message",
      arguments: { ...MESSAGE, confirmed: false },
    });
    expect(result.isError).toBe(true);
    expect(send).not.toHaveBeenCalled();
    await client.close();
  });

  it("refuses a message that is too short", async () => {
    const client = await connect();
    const result = await client.callTool({
      name: "leave_message",
      arguments: { ...MESSAGE, message: "Hi" },
    });
    expect(result.isError).toBe(true);
    expect(send).not.toHaveBeenCalled();
    await client.close();
  });

  it("tells the assistant to use email when sending is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = await connect();
    const result = await client.callTool({ name: "leave_message", arguments: MESSAGE });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("hello@ryankwan.dev");
    expect(send).not.toHaveBeenCalled();
    logged.mockRestore();
    await client.close();
  });

  it("caps how many messages one visitor can send", async () => {
    const client = await connect("203.0.113.9");
    for (let sent = 0; sent < CONTACT_MCP_RATE_LIMITS.perMinute; sent++) {
      const result = await client.callTool({ name: "leave_message", arguments: MESSAGE });
      expect(result.isError).toBeFalsy();
    }
    const blocked = await client.callTool({ name: "leave_message", arguments: MESSAGE });
    expect(blocked.isError).toBe(true);
    expect(send).toHaveBeenCalledTimes(CONTACT_MCP_RATE_LIMITS.perMinute);
    await client.close();
  });

  it("refuses another host before the protocol runs", async () => {
    const response = await handleContactMcp(mcpRequest({ host: "evil.example" }));
    expect(response.status).toBe(403);
  });

  it("answers a browser with a short page instead of a protocol error", async () => {
    const response = await handleContactMcp(
      new Request("https://ryankwan.dev/mcp", {
        headers: { host: "ryankwan.dev", accept: "text/html" },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    const page = await response.text();
    expect(page).toContain("https://ryankwan.dev/mcp");
    expect(page).toContain("color-scheme: dark");
  });
});
