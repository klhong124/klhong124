import { describe, expect, it } from "vitest";
import { hostRejected, originRejected, requestHostname } from "./http";

const request = (headers: Record<string, string>) => new Request("https://ryankwan.dev/mcp", { headers });

describe("requestHostname", () => {
  it("prefers the forwarded host and drops the port", () => {
    expect(requestHostname(new Headers({ host: "internal", "x-forwarded-host": "ryankwan.dev:443" }))).toBe(
      "ryankwan.dev",
    );
  });
});

describe("hostRejected", () => {
  it.each(["ryankwan.dev", "www.ryankwan.dev", "localhost:3000", "klhong124-git-main.vercel.app"])(
    "allows %s",
    (host) => {
      expect(hostRejected(request({ host }))).toBeUndefined();
    },
  );

  it("refuses another host", () => {
    expect(hostRejected(request({ host: "evil.example" }))?.status).toBe(403);
  });
});

describe("originRejected", () => {
  it("lets a desktop client through when there is no Origin", () => {
    expect(originRejected(request({ host: "ryankwan.dev" }))).toBeUndefined();
  });

  it("lets a browser assistant through from its own origin", () => {
    expect(originRejected(request({ host: "ryankwan.dev", origin: "https://claude.ai" }))).toBeUndefined();
  });

  it.each(["null", "not-a-url", "chrome-extension://abcd"])("refuses Origin %s", (origin) => {
    expect(originRejected(request({ host: "ryankwan.dev", origin }))?.status).toBe(403);
  });
});
