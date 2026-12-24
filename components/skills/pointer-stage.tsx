"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MousePointer2 } from "lucide-react";

/** Where the drawn cursor is, `seconds` into the scene: 0 to 1 across and down the cover. */
export type CursorPath = (seconds: number) => { x: number; y: number };

type PointerStageProps = {
  playing: boolean;
  /** The cover's width in pixels. A new one means pointing again: the component has moved, or started over. */
  width: number;
  path: CursorPath;
  /** Selects the element inside that listens to the pointer. */
  target: string;
  /** Presses the pointer every so many seconds. */
  pressEvery?: number;
  children: ReactNode;
};

// The cursor sits in the corner of a layer as large as the stage, so a
// percentage of that layer is a position on the stage, whatever its size.
const place = ({ x, y }: { x: number; y: number }) =>
  `translate(${(x * 100).toFixed(2)}%, ${(y * 100).toFixed(2)}%)`;

/**
 * Runs a component that answers to the pointer while nobody is pointing at it.
 * A drawn cursor follows `path`, and the component receives the events a mouse
 * would send. A real mouse takes over for as long as it is on the cover.
 *
 * The component is inert: a button in a preview must not become a second thing
 * to focus or press inside the card's link.
 */
export function PointerStage({ playing, width, path, target, pressEvery, children }: PointerStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const mouse = useRef(false);
  const over = useRef(false);
  // Kept across pauses, so the cursor carries on from where it stopped.
  const seconds = useRef(0);

  useEffect(() => {
    const stage = stageRef.current;
    const cursor = cursorRef.current;
    const listener = stage?.querySelector(target);
    if (!stage || !cursor || !listener) return;

    // React hears an event once it has bubbled up. A press stays on the component: a
    // drawn cursor must not close a menu that is waiting for a click somewhere else.
    const send = (type: string, clientX: number, clientY: number) =>
      listener.dispatchEvent(
        new PointerEvent(type, {
          bubbles: type !== "pointerdown",
          clientX,
          clientY,
          pointerType: "mouse",
          relatedTarget: stage,
        }),
      );

    // As a browser does it: moves while the pointer is over the component, then one leave.
    const point = (x: number, y: number) => {
      const box = listener.getBoundingClientRect();
      const inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      if (inside) {
        send("pointermove", x, y);
      } else if (over.current) {
        // React derives its leave event from `pointerout`; plain listeners wait for `pointerleave`.
        send("pointerout", x, y);
        send("pointerleave", x, y);
      }
      over.current = inside;
    };

    const follow = (press = false) => {
      const at = path(seconds.current);
      const box = stage.getBoundingClientRect();
      const x = box.left + at.x * box.width;
      const y = box.top + at.y * box.height;
      cursor.style.transform = place(at);
      point(x, y);
      if (press && over.current) send("pointerdown", x, y);
    };

    const onMove = (event: PointerEvent) => {
      // The events sent above pass by here too, and a finger scrolling the page is not a mouse.
      if (!event.isTrusted || event.pointerType !== "mouse") return;
      mouse.current = true;
      cursor.style.opacity = "0";
      point(event.clientX, event.clientY);
    };
    const onLeave = (event: PointerEvent) => {
      if (!event.isTrusted || !mouse.current) return;
      mouse.current = false;
      cursor.style.opacity = "";
      point(-1e4, -1e4);
    };
    const onDown = (event: PointerEvent) => {
      if (event.isTrusted && over.current) send("pointerdown", event.clientX, event.clientY);
    };

    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointerdown", onDown);

    let frame = 0;
    if (playing) {
      let last: number | undefined;
      const step = (now: number) => {
        frame = requestAnimationFrame(step);
        // A tab that was in the background returns with one long frame: don't jump.
        const elapsed = last === undefined ? 0 : Math.min(now - last, 100) / 1000;
        last = now;
        if (mouse.current) return;
        const before = seconds.current;
        seconds.current += elapsed;
        const press = pressEvery !== undefined && before % pressEvery > seconds.current % pressEvery;
        follow(press);
      };
      frame = requestAnimationFrame(step);
    } else if (!mouse.current) {
      // Standing still: point once, so the picture shows what the cursor does.
      follow();
    }

    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointerdown", onDown);
    };
  }, [playing, width, path, target, pressEvery]);

  return (
    <div ref={stageRef} className="absolute inset-0">
      <div inert className="flex size-full items-center justify-center">
        {children}
      </div>
      <div
        ref={cursorRef}
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{ transform: place(path(0)) }}
      >
        {/* The icon's tip is 4/24 in from its corner. */}
        <MousePointer2
          strokeWidth={1.5}
          className="-ml-[1.1cqw] -mt-[1.1cqw] size-[6.6cqw] fill-white text-black drop-shadow-md"
        />
      </div>
    </div>
  );
}
