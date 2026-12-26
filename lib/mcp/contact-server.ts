import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { profile } from "@/data/portfolio-content";
import { contactDeliveryFailureMessage, deliverContactMessage } from "@/lib/contact/deliver";
import { contactFieldsSchema } from "@/lib/contact/schema";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { createRateLimiter } from "@/lib/maria/rate-limit";
import {
  CONTACT_MCP_INSTRUCTIONS,
  CONTACT_MCP_NAME,
  CONTACT_MCP_TITLE,
  CONTACT_MCP_VERSION,
} from "./identity";
import { CONTACT_MCP_RATE_LIMITS } from "./limits";

const leaveMessageInput = contactFieldsSchema.extend({
  confirmed: z
    .literal(true)
    .describe(
      "Must be true. Set this only after the person has confirmed the name, email and message that will be sent.",
    ),
});

const leaveMessageOutput = z.object({
  delivered: z.boolean(),
  detail: z.string(),
});

const contactDetailsOutput = z.object({
  name: z.string(),
  email: z.string(),
  contactForm: z.string(),
  mcp: z.string(),
});

const messageLimiter = createRateLimiter(CONTACT_MCP_RATE_LIMITS);

function textResult(text: string, isError = false) {
  return { content: [{ type: "text" as const, text }], isError };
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

  server.registerTool(
    "get_contact_details",
    {
      title: "Get contact details",
      description: `How to reach ${profile.name}: his public email, the contact form, and this MCP.`,
      outputSchema: contactDetailsOutput,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async () => {
      const output = {
        name: profile.name,
        email: profile.email,
        contactForm: "https://ryankwan.dev/#contact",
        mcp: "https://ryankwan.dev/mcp",
      };
      return {
        content: [
          {
            type: "text" as const,
            text: `${output.name} can be reached at ${output.email}, through ${output.contactForm}, or by leaving a message with this MCP.`,
          },
        ],
        structuredContent: output,
      };
    },
  );

  server.registerTool(
    "leave_message",
    {
      title: "Leave a message",
      description: `Send ${profile.name} a message. Collect the person's name, email and message, show them the draft, and call this only after they confirm.`,
      inputSchema: leaveMessageInput,
      outputSchema: leaveMessageOutput,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ name, email, message, confirmed }) => {
      if (confirmed !== true) {
        return textResult("The person has not confirmed this message. Ask them to confirm, then try again.", true);
      }

      const limit = messageLimiter.check(visitor);
      if (!limit.ok) {
        const wait =
          limit.period === "minute"
            ? `Please try again in ${limit.retryAfter} seconds.`
            : "Please try again tomorrow.";
        return textResult(`That is as many messages as can be sent from here for now. ${wait}`, true);
      }

      const delivered = await deliverContactMessage({ name, email, message }, "mcp");
      if (!delivered.ok) {
        const detail = contactDeliveryFailureMessage(delivered.reason);
        return {
          content: [{ type: "text" as const, text: detail }],
          structuredContent: { delivered: false, detail },
          isError: true,
        };
      }

      return {
        content: [{ type: "text" as const, text: CONTACT_SUCCESS_MESSAGE }],
        structuredContent: { delivered: true, detail: CONTACT_SUCCESS_MESSAGE },
      };
    },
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
