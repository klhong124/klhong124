"use server";

import { contactDeliveryFailureMessage, deliverContactMessage } from "@/lib/contact/deliver";
import { contactFormSchema } from "@/lib/contact/schema";
import {
  CONTACT_SUCCESS_MESSAGE,
  type ContactState,
} from "@/lib/contact/state";

/**
 * Handles the contact form.
 *
 * Replaces app/api/contact/route.ts, which validated two fields and then
 * returned `{ ok: true }` without sending anything — every message submitted
 * through the site was silently discarded.
 *
 * Implemented as a server action rather than a fetch handler so the form works
 * with JavaScript disabled: the browser posts the form natively and React
 * re-renders with the returned state.
 */
export async function sendContactMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    company: String(formData.get("company") ?? ""),
  };

  const values = { name: raw.name, email: raw.email, message: raw.message };
  const parsed = contactFormSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      // A filled honeypot is reported as success so bots get no signal.
      if (field === "company") return { status: "success", message: CONTACT_SUCCESS_MESSAGE };
      if (field === "name" || field === "email" || field === "message") {
        fieldErrors[field] ??= issue.message;
      }
    }

    return {
      status: "error",
      message: "Some details need fixing before this can send.",
      fieldErrors,
      values,
    };
  }

  const delivered = await deliverContactMessage(
    { name: parsed.data.name, email: parsed.data.email, message: parsed.data.message },
    "form",
  );

  if (!delivered.ok) {
    return {
      status: "error",
      message: contactDeliveryFailureMessage(delivered.reason),
      values,
    };
  }

  return { status: "success", message: CONTACT_SUCCESS_MESSAGE };
}
