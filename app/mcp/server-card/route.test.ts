import { describe, expect, it } from "vitest";
import { GET as getCatalog } from "@/app/.well-known/ai-catalog.json/route";
import { GET as getManifest } from "@/app/.well-known/mcp.json/route";
import { CONTACT_MCP_CARD_URL, CONTACT_MCP_NAME, CONTACT_MCP_URL } from "@/lib/mcp/identity";
import { GET as getCard } from "./route";

describe("Contact MCP discovery", () => {
  it("serves a Server Card that points at the Streamable HTTP endpoint", async () => {
    const response = getCard(new Request(CONTACT_MCP_CARD_URL));
    expect(response.headers.get("Content-Type")).toBe("application/mcp-server-card+json");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    const card = await response.json();
    expect(card.name).toBe(CONTACT_MCP_NAME);
    expect(card.description.length).toBeLessThanOrEqual(100);
    expect(card.remotes).toEqual([
      expect.objectContaining({ type: "streamable-http", url: CONTACT_MCP_URL }),
    ]);
  });

  it("returns 304 when the card has not changed", async () => {
    const first = getCard(new Request(CONTACT_MCP_CARD_URL));
    const etag = first.headers.get("ETag");
    expect(etag).toBeTruthy();
    const second = getCard(new Request(CONTACT_MCP_CARD_URL, { headers: { "if-none-match": etag! } }));
    expect(second.status).toBe(304);
  });

  it("lists the card in the AI catalog and the registry manifest", async () => {
    const catalog = await getCatalog(new Request("https://ryankwan.dev/.well-known/ai-catalog.json")).json();
    expect(catalog.entries[0]).toEqual({
      identifier: "urn:air:ryankwan.dev:mcp:contact",
      type: "application/mcp-server-card+json",
      url: CONTACT_MCP_CARD_URL,
    });

    const manifest = await getManifest(new Request("https://ryankwan.dev/.well-known/mcp.json")).json();
    expect(manifest.name).toBe(CONTACT_MCP_NAME);
    expect(manifest.remotes[0].url).toBe(CONTACT_MCP_URL);
  });
});
