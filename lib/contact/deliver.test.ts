import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { profile } from "@/data/portfolio-content";

const send = vi.fn();

vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const fields = {
  name: "Alex Rivera",
  email: "alex@example.com",
  message: "I would like to talk about a frontend role in London.",
};

describe("deliverContactMessage", () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ data: { id: "email_1" }, error: null });
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("CONTACT_FROM_EMAIL", undefined);
    vi.stubEnv("CONTACT_TO_EMAIL", undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("emails Ryan and sets reply-to to the visitor", async () => {
    const { deliverContactMessage } = await import("./deliver");
    expect(await deliverContactMessage(fields, "mcp")).toEqual({ ok: true });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: [profile.email],
        replyTo: fields.email,
        subject: `Portfolio enquiry from ${fields.name}`,
        text: expect.stringContaining("Sent via the Contact MCP."),
      }),
    );
    expect(send.mock.calls[0][0].text).toContain(fields.message);
  });

  it("does not send when the API key is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const { deliverContactMessage } = await import("./deliver");
    expect(await deliverContactMessage(fields, "form")).toEqual({ ok: false, reason: "not_configured" });
    expect(send).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledWith(expect.stringContaining("RESEND_API_KEY"));
    logged.mockRestore();
  });
});
