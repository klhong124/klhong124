"use client";

import { useEffect, useRef, useState } from "react";
import { GlyphField } from "@/components/showcase/items/glyph-field";
import { InkText } from "@/components/showcase/items/ink-text";
import { MagneticButton } from "@/components/showcase/items/magnetic-button";
import { Odometer } from "@/components/showcase/items/odometer";
import { SpotlightCard } from "@/components/showcase/items/spotlight-card";
import { LOGO_PATH, LOGO_VIEWBOX } from "@/components/showcase/logo";
import { PointerStage, type CursorPath } from "./pointer-stage";

export type SceneProps = {
  /** False while the cover is off screen or paused, and under reduced motion. */
  playing: boolean;
  /** The visitor stopped the previews: stand still, on screen or not. */
  paused: boolean;
  /** The cover's width in pixels, for the props that take pixels. Everything else uses `cqw`. */
  width: number;
};

/** Passes through the stops, easing in and out of each, and starts over after the last. */
const route =
  (stops: ReadonlyArray<readonly [seconds: number, x: number, y: number]>): CursorPath =>
  (seconds) => {
    const now = seconds % stops[stops.length - 1][0];
    const next = stops.findIndex(([at]) => at > now);
    const [from, x, y] = stops[next - 1];
    const [to, nextX, nextY] = stops[next];
    const progress = (now - from) / (to - from);
    const eased = progress * progress * (3 - 2 * progress);
    return { x: x + (nextX - x) * eased, y: y + (nextY - y) * eased };
  };

const acrossTheLogo: CursorPath = (t) => ({
  x: 0.5 + 0.2 * Math.sin(t * 0.8),
  y: 0.5 + 0.22 * Math.sin(t * 1.3 + 0.8),
});

/**
 * The field has no pause of its own, only a check that it is on screen. So when
 * the previews are paused, its light grows until the whole logo shows, and then a
 * copy of that picture takes its place. The live field waits well out of view:
 * right at the edge would still count as on screen.
 */
export function GlyphFieldScene({ playing, paused, width }: SceneProps) {
  const liveRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const live = liveRef.current;
    const field = live?.querySelector("canvas");
    const still = stillRef.current;
    if (!paused || !live || !field || !still) return;

    let timer: ReturnType<typeof setTimeout>;
    const standStill = () => {
      still.width = field.width;
      still.height = field.height;
      still.getContext("2d")?.drawImage(field, 0, 0);
      still.hidden = false;
      live.style.transform = "translateY(200%)";
    };
    // It only draws while on screen, so the second it needs for the logo starts there.
    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting) timer = setTimeout(standStill, 1000);
    });
    observer.observe(field);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
      still.hidden = true;
      live.style.transform = "";
    };
  }, [paused, width]);

  return (
    <PointerStage playing={playing} width={width} path={acrossTheLogo} target="canvas" pressEvery={5}>
      <div ref={liveRef} className="size-full">
        <GlyphField
          path={LOGO_PATH}
          pathViewBox={LOGO_VIEWBOX}
          color="#c4b5fd"
          // About 44 cells across at any size, so the logo stays readable on a small card.
          cellSize={Math.max(4, Math.round(width / 44))}
          radius={width * (paused ? 1.2 : 0.38)}
        />
      </div>
      <canvas ref={stillRef} hidden className="absolute inset-0 size-full" />
    </PointerStage>
  );
}

const overTheWord: CursorPath = (t) => ({
  x: 0.5 - 0.35 * Math.cos(t * 1.3),
  y: 0.5 + 0.13 * Math.sin(t * 4.1),
});

export function InkTextScene({ playing, width }: SceneProps) {
  return (
    <PointerStage playing={playing} width={width} path={overTheWord} target="svg">
      <InkText viewBox="0 0 320 180" fontSize={112} brush={30} fade={1600} className="font-display" />
    </PointerStage>
  );
}

const aroundTheButton = route([
  [0, 0.84, 0.84],
  [0.9, 0.62, 0.56],
  [1.7, 0.4, 0.45],
  [2.5, 0.58, 0.42],
  [3.3, 0.42, 0.57],
  [4.2, 0.84, 0.84],
  [5, 0.84, 0.84],
]);

export function MagneticButtonScene({ playing, width }: SceneProps) {
  return (
    <PointerStage playing={playing} width={width} path={aroundTheButton} target="span">
      <div className="[&_button]:min-h-0 [&_button]:text-[length:6cqw]">
        <MagneticButton
          strength={0.45}
          field={width * 0.06}
          className="rounded-full border border-white/20 bg-white/5 px-[9.5cqw] py-[4.2cqw] text-white"
        >
          Hover me
        </MagneticButton>
      </div>
    </PointerStage>
  );
}

const alongTheEdges: CursorPath = (t) => ({
  x: 0.5 - 0.3 * Math.cos(t * 0.9 + 0.7),
  y: 0.5 - 0.31 * Math.sin(t * 0.9 + 0.7),
});

export function SpotlightCardScene({ playing, width }: SceneProps) {
  return (
    <PointerStage playing={playing} width={width} path={alongTheEdges} target=".group">
      {/* The light normally waits for a hover. The padding follows the cover, like everything else here. */}
      <div className="w-[66cqw] [&_.p-6]:p-[5.5cqw] [&_[aria-hidden]]:opacity-100">
        <SpotlightCard size={width * 0.34} glowOpacity={0.22}>
          <p className="text-[length:5.4cqw] font-semibold leading-tight text-fg">Edge rendering</p>
          <p className="mt-[2cqw] text-[length:3.7cqw] leading-snug text-muted">
            Pages render close to the visitor, so the first paint arrives fast.
          </p>
        </SpotlightCard>
      </div>
    </PointerStage>
  );
}

/** Every digit differs from the one before it, so the whole number rolls each time. */
const FIGURES = [8215, 1946, 5730, 9482, 3067];

export function OdometerScene({ playing }: SceneProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % FIGURES.length), 2400);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <Odometer
        to={FIGURES[index]}
        prefix="£"
        className="font-display text-[length:19cqw] font-semibold tracking-tight text-fg"
      />
    </div>
  );
}
