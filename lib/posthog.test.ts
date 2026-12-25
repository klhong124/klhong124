import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config.mjs";
import {
  POSTHOG_EU_UI_HOST,
  POSTHOG_INGEST_PATH,
  buildPageviewUrl,
  getPostHogInitOptions,
  getPostHogKey,
  getPostHogUiHost,
  isPostHogEnabled,
} from "./posthog";

describe("PostHog client config", () => {
  it("no-ops when the public key is missing or blank", () => {
    expect(getPostHogKey(undefined)).toBeUndefined();
    expect(getPostHogKey("")).toBeUndefined();
    expect(getPostHogKey("   ")).toBeUndefined();
    expect(isPostHogEnabled(undefined)).toBe(false);
    expect(isPostHogEnabled("phc_test")).toBe(true);
  });

  it("routes through /ingest and keeps identity in memory", () => {
    expect(getPostHogInitOptions({ host: undefined, nodeEnv: "production" })).toEqual({
      api_host: POSTHOG_INGEST_PATH,
      ui_host: POSTHOG_EU_UI_HOST,
      capture_pageview: false,
      capture_pageleave: true,
      persistence: "memory",
      debug: false,
    });
  });

  it("uses the EU UI host unless the env value is already a PostHog app URL", () => {
    expect(getPostHogUiHost(undefined)).toBe(POSTHOG_EU_UI_HOST);
    expect(getPostHogUiHost("https://eu.i.posthog.com")).toBe(POSTHOG_EU_UI_HOST);
    expect(getPostHogUiHost("https://eu.posthog.com")).toBe("https://eu.posthog.com");
    expect(getPostHogUiHost("https://us.posthog.com")).toBe("https://us.posthog.com");
  });

  it("builds the pageview URL from the App Router path and query", () => {
    expect(buildPageviewUrl("https://ryankwan.dev", "/work/maria", "")).toBe(
      "https://ryankwan.dev/work/maria",
    );
    expect(buildPageviewUrl("https://ryankwan.dev", "/skills", "ref=home")).toBe(
      "https://ryankwan.dev/skills?ref=home",
    );
  });

  it("keeps the existing EU ingest rewrites", async () => {
    expect(nextConfig.rewrites).toBeTypeOf("function");
    const rewrites = await nextConfig.rewrites!();
    expect(rewrites).toEqual(
      expect.arrayContaining([
        {
          source: "/ingest/static/:path*",
          destination: "https://eu-assets.i.posthog.com/static/:path*",
        },
        {
          source: "/ingest/:path*",
          destination: "https://eu.i.posthog.com/:path*",
        },
      ]),
    );
    expect(nextConfig.skipTrailingSlashRedirect).toBe(true);
  });
});
