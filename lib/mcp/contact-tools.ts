import * as z from "zod/v4";
import { profile } from "@/data/portfolio-content";
import { contactDeliveryFailureMessage, deliverContactMessage } from "@/lib/contact/deliver";
import { contactFieldsSchema } from "@/lib/contact/schema";
import { CONTACT_SUCCESS_MESSAGE } from "@/lib/contact/state";
import { createRateLimiter } from "@/lib/maria/rate-limit";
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

const emptyInput = z.object({});

/** The Contact MCP tools, shared by `/mcp` and by Maria. */
export const CONTACT_TOOL_DEFINITIONS = [
  {
    name: "get_contact_details" as const,
    title: "Get contact details",
    description: `How to reach ${profile.name}: his public email, the contact form, and this MCP.`,
    inputSchema: emptyInput,
    outputSchema: contactDetailsOutput,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "leave_message" as const,
    title: "Leave a message",
    description: `Send ${profile.name} a message. Collect the person's name, email and message, show them the draft, and call this only after they confirm.`,
    inputSchema: leaveMessageInput,
    outputSchema: leaveMessageOutput,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
];

export type ContactToolName = (typeof CONTACT_TOOL_DEFINITIONS)[number]["name"];

export type ContactToolResult = {
  text: string;
  structured?: Record<string, unknown>;
  isError: boolean;
};

const messageLimiter = createRateLimiter(CONTACT_MCP_RATE_LIMITS);

function claudeSchema(schema: z.ZodType) {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json as { type: "object"; properties?: unknown; required?: string[]; [key: string]: unknown };
}

/** The same tools, in the shape Claude's Messages API expects. */
export function contactClaudeTools() {
  return CONTACT_TOOL_DEFINITIONS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: claudeSchema(tool.inputSchema),
  }));
}

function fail(text: string, structured?: Record<string, unknown>): ContactToolResult {
  return { text, structured, isError: true };
}

function contactDetails() {
  const output = {
    name: profile.name,
    email: profile.email,
    contactForm: "https://ryankwan.dev/#contact",
    mcp: "https://ryankwan.dev/mcp",
  };
  return {
    text: `${output.name} can be reached at ${output.email}, through ${output.contactForm}, or by leaving a message with this MCP.`,
    structured: output,
    isError: false,
  };
}

async function leaveMessage(input: unknown, visitor: string): Promise<ContactToolResult> {
  const confirmed =
    typeof input === "object" && input !== null && "confirmed" in input ? (input as { confirmed: unknown }).confirmed : undefined;
  if (confirmed !== true) {
    return fail("The person has not confirmed this message. Ask them to confirm, then try again.");
  }

  const parsed = leaveMessageInput.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Please check the name, email and message, then try again.");
  }

  const limit = messageLimiter.check(visitor);
  if (!limit.ok) {
    const wait =
      limit.period === "minute"
        ? `Please try again in ${limit.retryAfter} seconds.`
        : "Please try again tomorrow.";
    return fail(`That is as many messages as can be sent from here for now. ${wait}`);
  }

  const { name, email, message } = parsed.data;
  const delivered = await deliverContactMessage({ name, email, message }, "mcp");
  if (!delivered.ok) {
    const detail = contactDeliveryFailureMessage(delivered.reason);
    return fail(detail, { delivered: false, detail });
  }

  return {
    text: CONTACT_SUCCESS_MESSAGE,
    structured: { delivered: true, detail: CONTACT_SUCCESS_MESSAGE },
    isError: false,
  };
}

/**
 * Runs one Contact MCP tool. `/mcp` and Maria both call this, so validation,
 * confirmation, rate limits and delivery stay the same whoever asked.
 */
export async function executeContactTool(name: string, input: unknown, visitor: string): Promise<ContactToolResult> {
  if (name === "get_contact_details") return contactDetails();
  if (name === "leave_message") return leaveMessage(input, visitor);
  return fail("That isn't a tool this contact service offers.");
}
