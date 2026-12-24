"use client";

import { useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";
import { useMotionEnabled } from "@/lib/motion/use-motion-enabled";

let paused = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** One switch for every preview, kept while you move between the pages. */
export function usePreviewsPaused() {
  return useSyncExternalStore(
    subscribe,
    () => paused,
    () => false,
  );
}

/**
 * Stops and starts the previews. They play for as long as they are on screen,
 * and motion that lasts needs a way to stop it (WCAG 2.2.2). Under reduced
 * motion nothing plays, so there is nothing to switch.
 *
 * It sits at the right end of a row. Its padding hangs over the edge, so the
 * words line up with what is below.
 */
export function PreviewToggle() {
  const isPaused = usePreviewsPaused();
  if (!useMotionEnabled()) return null;
  const Icon = isPaused ? Play : Pause;

  return (
    <button
      type="button"
      onClick={() => {
        paused = !paused;
        for (const listener of listeners) listener();
      }}
      className="-mr-3 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-fluid-sm text-muted transition-colors hover:text-fg"
    >
      <Icon aria-hidden="true" className="size-4" />
      {isPaused ? "Play previews" : "Pause previews"}
    </button>
  );
}
