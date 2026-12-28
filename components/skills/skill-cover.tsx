"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { useInView } from "motion/react";
import { useMotionEnabled } from "@/lib/motion/use-motion-enabled";
import { cn } from "@/utils/cn";
import {
  GlyphFieldScene,
  InkTextScene,
  MagneticButtonScene,
  OdometerScene,
  SpotlightCardScene,
  type SceneProps,
} from "./component-scenes";
import { usePreviewsPaused } from "./preview-playback";
import { CreateAskAiScene } from "./create-ask-ai-scene";
import { HolidayModeScene } from "./holiday-mode-scene";
import { PrettyPrScene } from "./pretty-pr-scene";
import { PrettyReportScene } from "./pretty-report-scene";
import {
  BreadcrumbTrailsScene,
  SkillsMergerScene,
  SkillsReminderScene,
  TicketToReviewScene,
  ToastStackScene,
  VaultMemoryScene,
} from "./workflow-scenes";

/** One live preview per page. The skills test fails when one is missing. */
export const scenes: Record<string, ComponentType<SceneProps>> = {
  "vault-memory": VaultMemoryScene,
  "ticket-to-review": TicketToReviewScene,
  "pretty-report": PrettyReportScene,
  "holiday-mode": HolidayModeScene,
  "skills-reminder": SkillsReminderScene,
  "skills-merger": SkillsMergerScene,
  "pretty-pr": PrettyPrScene,
  "create-ask-ai": CreateAskAiScene,
  "glyph-field": GlyphFieldScene,
  "ink-text": InkTextScene,
  "magnetic-button": MagneticButtonScene,
  "spotlight-card": SpotlightCardScene,
  odometer: OdometerScene,
  "toast-stack": ToastStackScene,
  "breadcrumb-trails": BreadcrumbTrailsScene,
};

/**
 * A skill's live preview at 16:9. It plays while it is on screen, and while it
 * is pointed at even when the previews are paused. Hidden from assistive
 * technology, because the name and tagline beside it say the same.
 *
 * Scenes size themselves in `cqw`, a hundredth of the cover's width, so one
 * composition works from a phone's half-width card to the skill's own page.
 */
export function SkillCover({ name, className }: { name: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const motionEnabled = useMotionEnabled();
  const [hovered, setHovered] = useState(false);
  const paused = usePreviewsPaused() && !hovered;
  const [width, setWidth] = useState(360);
  const Scene = scenes[name];

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={cn(
        "relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-surface [container-type:inline-size]",
        className,
      )}
    >
      {Scene && <Scene playing={motionEnabled && inView && !paused} paused={motionEnabled && paused} width={width} />}
    </div>
  );
}
