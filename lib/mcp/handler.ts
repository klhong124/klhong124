import { createMcpHandler } from "@modelcontextprotocol/server";
import { createRateLimiter } from "@/lib/maria/rate-limit";
import { getVisitorId } from "@/lib/maria/request";
import { createContactServer } from "./contact-server";
import { hostRejected, mcpPreflight, originRejected, withMcpCors } from "./http";
import { CONTACT_MCP_REQUEST_LIMITS } from "./limits";

const requestLimiter = createRateLimiter(CONTACT_MCP_REQUEST_LIMITS);

const mcp = createMcpHandler(
  ({ requestInfo }) => createContactServer(requestInfo ? getVisitorId(requestInfo.headers) : "unknown"),
  {
    onerror: (error) => {
      console.error("Contact MCP error:", error.message);
    },
  },
);

function tooManyRequests(retryAfter: number, period: "minute" | "day") {
  return Response.json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message:
          period === "minute"
            ? `Too many requests. Please try again in ${retryAfter} seconds.`
            : "Too many requests today. Please try again tomorrow.",
      },
      id: null,
    },
    { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) } },
  );
}

/** A short page for someone who opened the MCP URL in a browser. */
export function contactMcpInfoPage() {
  return `<!DOCTYPE html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Contact MCP | Ryan Kwan</title>
    <style>
      :root { color-scheme: dark; }
      body { font-family: ui-sans-serif, system-ui, sans-serif; max-width: 40rem; margin: 3rem auto; padding: 0 1.25rem; line-height: 1.5; color: #f2f2f5; background: #08080a; }
      a { color: #c4b5fd; }
      code { font-family: ui-monospace, monospace; font-size: 0.95em; overflow-wrap: anywhere; }
    </style>
  </head>
  <body>
    <h1>Contact MCP</h1>
    <p>This is a Model Context Protocol server. Connect an AI assistant to <code>https://ryankwan.dev/mcp</code> and ask it to leave Ryan a message.</p>
    <p>The assistant should collect your name, an email address Ryan can reply to, and the message, then send it only after you confirm.</p>
    <p>You can also use the <a href="/#contact">contact form</a> or email <a href="mailto:hello@ryankwan.dev">hello@ryankwan.dev</a>.</p>
  </body>
</html>`;
}

/**
 * Serves one Contact MCP HTTP request: host and origin checks, a request
 * budget, then the Streamable HTTP handler.
 */
export async function handleContactMcp(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return mcpPreflight(request);

  const rejected = hostRejected(request) ?? originRejected(request);
  if (rejected) return withMcpCors(request, rejected);

  if (request.method === "GET" && request.headers.get("accept")?.includes("text/html")) {
    return withMcpCors(
      request,
      new Response(contactMcpInfoPage(), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      }),
    );
  }

  if (request.method === "POST") {
    const limit = requestLimiter.check(getVisitorId(request.headers));
    if (!limit.ok) return withMcpCors(request, tooManyRequests(limit.retryAfter, limit.period));
  }

  return withMcpCors(request, await mcp.fetch(request));
}
