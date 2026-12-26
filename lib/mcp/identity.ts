import { SITE_URL } from "@/app/sitemap";
import { profile } from "@/data/portfolio-content";

/** Reverse-DNS name used in the Server Card, the registry manifest and serverInfo. */
export const CONTACT_MCP_NAME = "dev.ryankwan/contact";

export const CONTACT_MCP_TITLE = "Contact Ryan";

export const CONTACT_MCP_VERSION = "1.0.0";

/** Under 100 characters: the Server Card and registry schemas both cap it there. */
export const CONTACT_MCP_DESCRIPTION =
  "Leave Ryan Kwan a message. Any AI assistant can collect a name, email and note, then send it.";

export const CONTACT_MCP_PATH = "/mcp";

export const CONTACT_MCP_URL = `${SITE_URL}${CONTACT_MCP_PATH}`;

export const CONTACT_MCP_CARD_URL = `${CONTACT_MCP_URL}/server-card`;

export const CONTACT_MCP_INSTRUCTIONS = `You help a person leave a message for ${profile.name}, a ${profile.role} in ${profile.location}.

Collect their name, an email address ${profile.name} can reply to, and the message itself. Show them those three details and wait until they confirm. Only then call leave_message, with confirmed set to true.

Never invent an email address, never send a message they have not confirmed, and never call leave_message to test the tool. If sending fails, tell them they can email ${profile.email} or use the form at ${SITE_URL}/#contact.`;

const SERVER_CARD_SCHEMA = "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json";
const REGISTRY_SCHEMA = "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json";

/** Pre-connection metadata. Tools stay off the card; clients list them after they connect. */
export function contactServerCard() {
  return {
    $schema: SERVER_CARD_SCHEMA,
    name: CONTACT_MCP_NAME,
    title: CONTACT_MCP_TITLE,
    description: CONTACT_MCP_DESCRIPTION,
    version: CONTACT_MCP_VERSION,
    websiteUrl: `${SITE_URL}/#contact`,
    repository: {
      source: "github",
      url: "https://github.com/klhong124/klhong124",
    },
    remotes: [
      {
        type: "streamable-http" as const,
        url: CONTACT_MCP_URL,
        supportedProtocolVersions: ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26"],
      },
    ],
  };
}

/** Registry-style manifest. Scanners still probe `/.well-known/mcp.json` for it. */
export function contactRegistryManifest() {
  return {
    $schema: REGISTRY_SCHEMA,
    name: CONTACT_MCP_NAME,
    title: CONTACT_MCP_TITLE,
    description: CONTACT_MCP_DESCRIPTION,
    version: CONTACT_MCP_VERSION,
    websiteUrl: `${SITE_URL}/#contact`,
    repository: {
      source: "github",
      url: "https://github.com/klhong124/klhong124",
    },
    remotes: [
      {
        type: "streamable-http" as const,
        url: CONTACT_MCP_URL,
      },
    ],
  };
}

/** Domain-level catalogue that points at the Server Card. */
export function contactAiCatalog() {
  return {
    specVersion: "1.0",
    entries: [
      {
        identifier: "urn:air:ryankwan.dev:mcp:contact",
        type: "application/mcp-server-card+json",
        url: CONTACT_MCP_CARD_URL,
      },
    ],
  };
}
