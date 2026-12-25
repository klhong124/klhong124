"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  buildPageviewUrl,
  getPostHogInitOptions,
  getPostHogKey,
} from "@/lib/posthog";

function initPostHog(): boolean {
  const key = getPostHogKey();
  if (!key) return false;
  if (!posthog.__loaded) {
    posthog.init(key, getPostHogInitOptions());
  }
  return true;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const enabled = Boolean(getPostHogKey());

  useEffect(() => {
    initPostHog();
  }, []);

  if (!enabled) {
    return children;
  }

  return (
    <PHProvider client={posthog}>
      <SuspendedPostHogPageView />
      {children}
    </PHProvider>
  );
}

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const client = usePostHog();

  useEffect(() => {
    // Child effects run before the parent init effect, so initialise here too.
    if (!pathname || !initPostHog() || !client) return;

    client.capture("$pageview", {
      $current_url: buildPageviewUrl(
        window.location.origin,
        pathname,
        searchParams.toString(),
      ),
    });
  }, [pathname, searchParams, client]);

  return null;
}

function SuspendedPostHogPageView() {
  return (
    <Suspense fallback={null}>
      <PostHogPageView />
    </Suspense>
  );
}
