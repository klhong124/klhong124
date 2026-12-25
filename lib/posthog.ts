/**
 * Client-side PostHog settings for ryankwan.dev.
 *
 * Events go through the `/ingest` rewrite in `next.config.mjs` so the browser
 * talks to this origin. Persistence stays in memory: the previous default
 * (`localStorage+cookie`) would set a first-party cookie, and this UK-facing
 * site has no consent banner.
 */

export const POSTHOG_INGEST_PATH = "/ingest";
export const POSTHOG_EU_UI_HOST = "https://eu.posthog.com";

export type PostHogInitOptions = {
  api_host: string;
  ui_host: string;
  capture_pageview: false;
  capture_pageleave: true;
  persistence: "memory";
  debug: boolean;
};

/** Empty or whitespace-only keys mean analytics should no-op. */
export function getPostHogKey(
  key: string | undefined = process.env.NEXT_PUBLIC_POSTHOG_KEY,
): string | undefined {
  const value = key?.trim();
  return value ? value : undefined;
}

export function isPostHogEnabled(
  key: string | undefined = process.env.NEXT_PUBLIC_POSTHOG_KEY,
): boolean {
  return Boolean(getPostHogKey(key));
}

/**
 * Toolbar and "view in PostHog" links need the app host, not the ingest host.
 * `NEXT_PUBLIC_POSTHOG_HOST` is the ingest URL on Vercel (`eu.i.posthog.com`),
 * so it is only used when it already points at the PostHog UI.
 */
export function getPostHogUiHost(
  host: string | undefined = process.env.NEXT_PUBLIC_POSTHOG_HOST,
): string {
  const value = host?.trim();
  if (!value) return POSTHOG_EU_UI_HOST;

  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (hostname === "eu.posthog.com" || hostname === "us.posthog.com") {
      return `${url.protocol}//${url.host}`;
    }
  } catch {
    // Relative or invalid values fall through to the EU UI host.
  }

  return POSTHOG_EU_UI_HOST;
}

export function getPostHogInitOptions(
  options: {
    host?: string;
    nodeEnv?: string;
  } = {},
): PostHogInitOptions {
  return {
    api_host: POSTHOG_INGEST_PATH,
    ui_host: getPostHogUiHost(options.host),
    // App Router navigations do not reload the document, so pageviews are
    // captured from pathname/search changes instead of the SDK default.
    capture_pageview: false,
    // The SDK default is `if_capture_pageview`, which would skip `$pageleave`
    // once automatic pageviews are turned off.
    capture_pageleave: true,
    persistence: "memory",
    debug: (options.nodeEnv ?? process.env.NODE_ENV) === "development",
  };
}

export function buildPageviewUrl(
  origin: string,
  pathname: string,
  search: string,
): string {
  return search ? `${origin}${pathname}?${search}` : `${origin}${pathname}`;
}
