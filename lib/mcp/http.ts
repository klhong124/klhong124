const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const PUBLIC_HOSTS = new Set(["ryankwan.dev", "www.ryankwan.dev"]);

/** CORS headers browser-based MCP clients need. Discovery documents are public. */
export const DISCOVERY_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "Access-Control-Expose-Headers": "ETag",
} as const;

const MCP_CORS_ALLOW_HEADERS = [
  "Accept",
  "Content-Type",
  "MCP-Protocol-Version",
  "Mcp-Session-Id",
  "Last-Event-ID",
].join(", ");

/** The hostname a request arrived on, without a port. Prefers the proxy's public host. */
export function requestHostname(headers: Headers): string | null {
  const raw = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!raw) return null;
  const host = raw.split(",")[0]?.trim();
  if (!host) return null;
  if (host.startsWith("[")) {
    const end = host.indexOf("]");
    return end === -1 ? host.toLowerCase() : host.slice(0, end + 1).toLowerCase();
  }
  return host.replace(/:\d+$/, "").toLowerCase();
}

function isAllowedHostname(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname) || PUBLIC_HOSTS.has(hostname) || hostname.endsWith(".vercel.app");
}

/**
 * DNS-rebinding defence. A request whose Host is not this site, a preview
 * deployment or local development is refused before the MCP handler runs.
 */
export function hostRejected(request: Request): Response | undefined {
  const hostname = requestHostname(request.headers);
  if (hostname && isAllowedHostname(hostname)) return undefined;
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message: "Forbidden host." }, id: null },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * Origin check required by Streamable HTTP. Desktop MCP clients send no Origin
 * and pass. A present Origin must be a real http(s) URL: this endpoint is
 * public, so any AI client's origin is allowed, and `null` or garbage is not.
 */
export function originRejected(request: Request): Response | undefined {
  const origin = request.headers.get("origin");
  if (!origin) return undefined;
  if (origin === "null" || !URL.canParse(origin)) {
    return forbiddenOrigin();
  }
  const protocol = new URL(origin).protocol;
  if (protocol !== "http:" && protocol !== "https:") return forbiddenOrigin();
  return undefined;
}

function forbiddenOrigin() {
  return Response.json(
    { jsonrpc: "2.0", error: { code: -32000, message: "Forbidden origin." }, id: null },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}

/** Adds CORS so a browser-based assistant can call the public endpoint. */
export function withMcpCors(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  const origin = request.headers.get("origin");
  headers.set("Access-Control-Allow-Origin", origin && origin !== "null" ? origin : "*");
  headers.set("Vary", "Origin");
  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", MCP_CORS_ALLOW_HEADERS);
  headers.set("Access-Control-Expose-Headers", "Mcp-Session-Id");
  headers.set("Cache-Control", headers.get("Cache-Control") ?? "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function mcpPreflight(request: Request): Response {
  return withMcpCors(request, new Response(null, { status: 204 }));
}

/** JSON discovery document with the CORS and caching the Server Card spec asks for. */
export function discoveryResponse(body: unknown, contentType: string, etag: string): Response {
  return new Response(JSON.stringify(body), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
      ETag: etag,
      ...DISCOVERY_CORS,
    },
  });
}

export function discoveryNotModified(etag: string): Response {
  return new Response(null, {
    status: 304,
    headers: {
      "Cache-Control": "public, max-age=3600",
      ETag: etag,
      ...DISCOVERY_CORS,
    },
  });
}

export function discoveryPreflight(): Response {
  return new Response(null, { status: 204, headers: DISCOVERY_CORS });
}

/** Weak ETag from the document body, enough for If-None-Match. */
export function discoveryEtag(body: unknown): string {
  const json = JSON.stringify(body);
  let hash = 0;
  for (let index = 0; index < json.length; index++) {
    hash = (hash * 31 + json.charCodeAt(index)) | 0;
  }
  return `"${(hash >>> 0).toString(16)}"`;
}

export function serveDiscovery(request: Request, body: unknown, contentType: string): Response {
  const etag = discoveryEtag(body);
  if (request.headers.get("if-none-match") === etag) return discoveryNotModified(etag);
  return discoveryResponse(body, contentType, etag);
}
