import { BlockList, isIP } from "node:net";
import { z } from "zod";
import { MAX_HISTORY_LENGTH, MAX_MESSAGE_LENGTH, MAX_QUESTIONS } from "./limits";

const UNREADABLE = "Sorry, I couldn't read that message. Please try again.";
const TOO_LONG_CHAT = "This chat has got long. Please start a new chat to keep asking.";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"], UNREADABLE),
  content: z.string(UNREADABLE).trim().min(1, "Please type a question first."),
});

const chatSchema = z.object(
  {
    messages: z
      .array(messageSchema, UNREADABLE)
      .min(1, "Please type a question first.")
      .max(MAX_QUESTIONS * 2 - 1, TOO_LONG_CHAT)
      // Visitor and Maria take turns, and the visitor has the last word. A chat
      // that ended with Maria would put words in her mouth.
      .refine(
        (messages) =>
          messages.length % 2 === 1 &&
          messages.every(({ role }, index) => role === (index % 2 ? "assistant" : "user")),
        UNREADABLE,
      )
      .refine(
        (messages) => messages.every(({ role, content }) => role !== "user" || content.length <= MAX_MESSAGE_LENGTH),
        `That's a long one. Please keep each question under ${MAX_MESSAGE_LENGTH} characters.`,
      )
      .refine(
        (messages) => messages.reduce((total, { content }) => total + content.length, 0) <= MAX_HISTORY_LENGTH,
        TOO_LONG_CHAT,
      ),
  },
  UNREADABLE,
);

export type ChatMessage = z.infer<typeof messageSchema>;

/** Checks the body of a chat request. The message of a failure is written for the visitor. */
export function parseChatRequest(
  body: unknown,
): { ok: true; messages: ChatMessage[] } | { ok: false; message: string } {
  const result = chatSchema.safeParse(body);
  if (result.success) return { ok: true, messages: result.data.messages };
  return { ok: false, message: result.error.issues[0]?.message ?? UNREADABLE };
}

/**
 * Whether a page of this site sent the request. Browsers always set `Origin` on
 * a POST and pages can't change it, so other sites can't use Maria from their
 * visitors' browsers. A script can still forge it; the rate limits are for that.
 */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!origin || !host || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

/** Cloudflare's own addresses, from https://www.cloudflare.com/ips-v4 on 2026-12-25. */
const cloudflare = new BlockList();
for (const [network, prefix] of [
  ["173.245.48.0", 20],
  ["103.21.244.0", 22],
  ["103.22.200.0", 22],
  ["103.31.4.0", 22],
  ["141.101.64.0", 18],
  ["108.162.192.0", 18],
  ["190.93.240.0", 20],
  ["188.114.96.0", 20],
  ["197.234.240.0", 22],
  ["198.41.128.0", 17],
  ["162.158.0.0", 15],
  ["104.16.0.0", 13],
  ["104.24.0.0", 14],
  ["172.64.0.0", 13],
  ["131.0.72.0", 22],
] as const) {
  cloudflare.addSubnet(network, prefix);
}

/** Home and phone connections get a whole IPv6 /64, so only that half tells visitors apart. */
function withoutIPv6Host(address: string): string {
  const url = `http://[${address}]`;
  if (isIP(address) !== 6 || !URL.canParse(url)) return address;
  // The URL parser writes the address in its short form: lower case, with one "::" at most.
  const [start, end = ""] = new URL(url).hostname.slice(1, -1).split("::");
  const [head, tail] = [start, end].map((groups) => groups.split(":").filter(Boolean));
  const zeros = Array<string>(8 - head.length - tail.length).fill("0");
  return `${[...head, ...zeros, ...tail].slice(0, 4).join(":")}::/64`;
}

/**
 * The address to count a visitor's messages under.
 *
 * ryankwan.dev is on Vercel with Cloudflare in front, and Vercel reports the
 * address that connected to it, which is then Cloudflare's. The visitor's own is
 * in `cf-connecting-ip`, and that header is only believed when Cloudflare sent it.
 */
export function getVisitorId(headers: Headers): string {
  const connected = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!connected) return "unknown";

  const visitor = headers.get("cf-connecting-ip");
  const throughCloudflare = isIP(connected) === 4 && cloudflare.check(connected);
  return withoutIPv6Host(visitor && isIP(visitor) && throughCloudflare ? visitor : connected);
}
