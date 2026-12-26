import { McpServer } from "@modelcontextprotocol/server";
import { profile } from "@/data/portfolio-content";
import {
  CONTACT_MCP_INSTRUCTIONS,
  CONTACT_MCP_NAME,
  CONTACT_MCP_TITLE,
  CONTACT_MCP_VERSION,
} from "./identity";
import { CONTACT_TOOL_DEFINITIONS, executeContactTool, type ContactToolResult } from "./contact-tools";

function toMcpResult(result: ContactToolResult) {
  return {
    content: [{ type: "text" as const, text: result.text }],
    ...(result.structured ? { structuredContent: result.structured } : {}),
    isError: result.isError,
  };
}

/**
 * One Contact MCP instance. The HTTP handler builds a fresh one for every
 * request; `visitor` is the address those requests are counted under.
 */
export function createContactServer(visitor: string) {
  const server = new McpServer(
    {
      name: CONTACT_MCP_NAME,
      title: CONTACT_MCP_TITLE,
      version: CONTACT_MCP_VERSION,
    },
    { instructions: CONTACT_MCP_INSTRUCTIONS },
  );

  const details = CONTACT_TOOL_DEFINITIONS[0];
  const leave = CONTACT_TOOL_DEFINITIONS[1];

  server.registerTool(
    details.name,
    {
      title: details.title,
      description: details.description,
      outputSchema: details.outputSchema,
      annotations: details.annotations,
    },
    async () => toMcpResult(await executeContactTool(details.name, {}, visitor)),
  );

  server.registerTool(
    leave.name,
    {
      title: leave.title,
      description: leave.description,
      inputSchema: leave.inputSchema,
      outputSchema: leave.outputSchema,
      annotations: leave.annotations,
    },
    async (args: unknown) => toMcpResult(await executeContactTool(leave.name, args, visitor)),
  );

  server.registerPrompt(
    "leave_a_message",
    {
      title: "Leave a message for Ryan",
      description: `Collect a confirmed message and send it to ${profile.name}.`,
    },
    () => ({
      messages: [
        {
          role: "user" as const,
          content: { type: "text" as const, text: CONTACT_MCP_INSTRUCTIONS },
        },
      ],
    }),
  );

  return server;
}
