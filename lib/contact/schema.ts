import { z } from "zod";

/**
 * The fields a person fills in to leave Ryan a message. The contact form and
 * the Contact MCP share them, so a message is held to the same standard
 * whichever way it arrives.
 */
export const contactFieldsSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email: z.email("Please enter an email address we can reply to."),
  message: z
    .string()
    .trim()
    .min(20, "Please give me a little more detail — at least 20 characters.")
    .max(5000, "That is longer than 5000 characters. Please trim it down."),
});

export type ContactFields = z.infer<typeof contactFieldsSchema>;

/** The contact form, including the honeypot bots fill in. */
export const contactFormSchema = contactFieldsSchema.extend({
  /** Real people leave it empty; most bots fill every field they find. */
  company: z.string().max(0).optional(),
});
