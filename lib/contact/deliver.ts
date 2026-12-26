import { Resend } from "resend";
import { profile } from "@/data/portfolio-content";
import type { ContactFields } from "./schema";

export type ContactSource = "form" | "mcp";

export type DeliverResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "rejected" | "failed" };

const SOURCE_LABEL: Record<ContactSource, string> = {
  form: "the contact form",
  mcp: "the Contact MCP",
};

/**
 * Emails Ryan a message a visitor left. The form and the Contact MCP both
 * call this, so delivery, the from-address and the reply-to stay the same.
 *
 * Visitors' words are never logged. A missing key or a Resend error is
 * reported only as a reason the caller can turn into a sentence.
 */
export async function deliverContactMessage(
  fields: ContactFields,
  source: ContactSource,
): Promise<DeliverResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY is not set; contact messages cannot send.");
    return { ok: false, reason: "not_configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      // Must be an address on a domain verified in Resend (ryankwan.dev is).
      // The mailbox does not need to exist; replies go to the visitor via replyTo.
      from: process.env.CONTACT_FROM_EMAIL ?? "Portfolio <inbox@ryankwan.dev>",
      to: [process.env.CONTACT_TO_EMAIL ?? profile.email],
      replyTo: fields.email,
      subject: `Portfolio enquiry from ${fields.name}`,
      text: [
        `Name: ${fields.name}`,
        `Email: ${fields.email}`,
        `Sent via ${SOURCE_LABEL[source]}.`,
        "",
        fields.message,
      ].join("\n"),
    });

    if (error) {
      console.error("Resend rejected the contact message:", error);
      return { ok: false, reason: "rejected" };
    }

    return { ok: true };
  } catch (error) {
    console.error("Unexpected error sending contact message:", error);
    return { ok: false, reason: "failed" };
  }
}

/** What to tell a visitor when delivery fails. Always points at the public address. */
export function contactDeliveryFailureMessage(reason: Exclude<DeliverResult, { ok: true }>["reason"]): string {
  if (reason === "not_configured") {
    return `Sorry — messages cannot send right now. Please email me directly at ${profile.email}.`;
  }
  if (reason === "rejected") {
    return `Sorry — that did not send. Please email me directly at ${profile.email}.`;
  }
  return `Sorry — something went wrong. Please email me directly at ${profile.email}.`;
}
