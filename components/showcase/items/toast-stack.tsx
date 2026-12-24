/*
 * Based on the toast-stack skill by Batuhan Karasakal:
 * https://github.com/batuhankarasakal/Skills
 *
 * MIT License
 *
 * Copyright (c) 2026 Batuhan Karasakal
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
"use client";

import { useEffect, useRef } from "react";

export type ToastType = "default" | "success" | "error" | "warning" | "info" | "loading";
export type ToastPosition =
  | "bottom-right"
  | "bottom-left"
  | "bottom-center"
  | "top-right"
  | "top-left"
  | "top-center";
export type DismissReason = "timeout" | "close" | "swipe" | "action" | "dismiss" | "pagehide";

export type ToastMessage = string | { title: string; description?: string };

export type ToastAction = {
  label: string;
  onClick?: (event: MouseEvent, handle: ToastHandle) => void;
  /** Defaults to true: the toast leaves after the action runs. */
  dismiss?: boolean;
};

export type ToastOptions = {
  type?: ToastType;
  title?: string;
  description?: string;
  action?: ToastAction;
  duration?: number;
  /** Update the toast with this id instead of adding another. */
  id?: string;
  /** Merge a repeat of the same type and text into a count. Defaults to true. */
  dedupe?: boolean;
  key?: string;
  important?: boolean;
  icon?: false | "ring";
  close?: boolean;
  onDismiss?: (reason: DismissReason, handle: ToastHandle) => void;
  onAutoClose?: (handle: ToastHandle) => void;
};

export type ToastHandle = {
  id: string;
  el: HTMLElement;
  readonly count: number;
  readonly open: boolean;
  update: (opts: ToastOptions | ToastMessage) => ToastHandle;
  dismiss: () => void;
};

export type PromiseMessages<T> = {
  loading?: ToastMessage;
  success?: ToastMessage | ToastOptions | ((value: T) => ToastMessage | ToastOptions);
  error?: ToastMessage | ToastOptions | ((error: unknown) => ToastMessage | ToastOptions);
};

export type UndoableOptions = ToastOptions & {
  undo?: () => void | Promise<void>;
  commit?: () => void | Promise<void>;
  label?: string;
  done?: string;
  failed?: string;
};

export type ToasterOptions = {
  position?: ToastPosition;
  max?: number;
  hotkey?: string;
  label?: string;
  avoid?: string | null;
  close?: boolean;
  undoKey?: boolean;
  container?: HTMLElement;
  /** Pin the stack to `container` instead of the viewport. */
  contained?: boolean;
};

type ToastFn = {
  (message: ToastMessage, options?: ToastOptions): ToastHandle | null;
  success: (message: ToastMessage, options?: ToastOptions) => ToastHandle | null;
  error: (message: ToastMessage, options?: ToastOptions) => ToastHandle | null;
  warning: (message: ToastMessage, options?: ToastOptions) => ToastHandle | null;
  info: (message: ToastMessage, options?: ToastOptions) => ToastHandle | null;
  loading: (message: ToastMessage, options?: ToastOptions) => ToastHandle | null;
};

type PromiseFn = <T>(
  work: Promise<T> | (() => Promise<T> | T),
  messages?: PromiseMessages<T>,
  options?: ToastOptions,
) => Promise<T> & { toast: ToastHandle | null };

type UndoableFn = (
  message: ToastMessage,
  options?: UndoableOptions,
) => ToastHandle & { settled: Promise<"undone" | "committed" | "failed">; undo: () => void };

export type ToasterApi = {
  toast: ToastFn;
  promise: PromiseFn;
  undoable: UndoableFn;
  dismiss: (handle?: ToastHandle | string | null) => void;
  update: (handle: ToastHandle, opts: ToastOptions | ToastMessage) => ToastHandle;
  destroy: () => void;
  el: HTMLElement;
  readonly toasts: ToastHandle[];
};

type IconKind = "spin" | "ring" | "disc" | null;

type InternalToast = {
  id: string;
  count: number;
  type: ToastType;
  title: string;
  description?: string;
  action?: ToastAction;
  duration: number;
  key: string;
  important?: boolean;
  icon?: false | "ring";
  close?: boolean;
  onDismiss?: (reason: DismissReason, handle: ToastHandle) => void;
  onAutoClose?: (handle: ToastHandle) => void;
  el: HTMLLIElement;
  body: HTMLDivElement;
  handle: ToastHandle;
  h: number;
  gone?: boolean;
  drag?: number;
  clock: Animation | null;
  running: boolean;
  held?: boolean;
  iconKind: IconKind;
  hAnim?: Animation;
  undo?: (() => void) | null;
};

/* A critically damped spring, x(t) = 1 − (1 + ωt)·e^(−ωt) with ω = 9.2, as a
   CSS linear() curve: it leaves at zero speed, is half way at 18% of the time
   and settles without overshoot. */
const SPRING = `linear(${Array.from({ length: 61 }, (_, i) =>
  i === 60 ? 1 : +(1 - (1 + (9.2 * i) / 60) * Math.exp((-9.2 * i) / 60)).toFixed(4),
).join(",")})`;
export const ENTER =
  typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", SPRING)
    ? SPRING
    : "cubic-bezier(.2,.8,.2,1)";
export const EXIT = "cubic-bezier(.4,0,.2,1)";
const OUT = "cubic-bezier(.2,0,0,1)";
const MOVE = 440;
const reduced = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const LOUD = new Set<ToastType>(["error", "warning"]);
const ICONS: Partial<Record<ToastType, string>> = {
  success: "M6.3 10.3l2.5 2.5 5-5.3",
  error: "M10 6v4.6M10 13.9v.1",
  warning: "M10 6v4.6M10 13.9v.1",
  info: "M10 9.3v4.6M10 6.2v.1",
};
const SVG = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle class="ts-track" cx="10" cy="10" r="8" pathLength="1"/><circle class="ts-ring" cx="10" cy="10" r="8" pathLength="1"/><circle class="ts-disc" cx="10" cy="10" r="9"/><path class="ts-glyph" pathLength="1" d=""/></svg>`;

const STYLES = `
.ts {
  --ts-bg: rgb(18 18 24);
  --ts-ink: rgb(242 242 245);
  --ts-muted: rgb(140 140 152);
  --ts-line: rgb(255 255 255 / .1);
  --ts-chip: rgb(32 32 40);
  --ts-shadow: 0 1px 2px rgb(0 0 0 / .4), 0 12px 32px -8px rgb(0 0 0 / .55);
  --ts-success: #4cc27a;
  --ts-error: #ff6b6b;
  --ts-warning: #f0a83a;
  --ts-info: #a78bfa;
  --ts-width: 25.5em;
  --ts-radius: .857em;
  --ts-gap: .714em;
  --ts-peek: 1em;
  --ts-offset: 1.714em;
  --ts-ease: cubic-bezier(.2, .8, .2, 1);
  --ts-move: 440ms;
  --ts-exit: 260ms;
  position: fixed; z-index: 80;
  width: var(--ts-width); max-width: calc(100vw - 2 * var(--ts-offset));
  font-size: 14px; line-height: 1.43; letter-spacing: -.006em;
  -webkit-font-smoothing: antialiased;
  pointer-events: none;
  outline: none;
  font-family: inherit;
}
@supports (transition-timing-function: linear(0, 1)) {
  .ts { --ts-ease: ${SPRING}; }
}
.ts[data-contained] {
  position: absolute; z-index: 30;
  --ts-offset: .85em;
  max-width: calc(100% - 2 * var(--ts-offset));
}
.ts[data-position^="bottom"] { bottom: calc(max(var(--ts-offset), var(--ts-lift, 0px) + var(--ts-gap)) + env(safe-area-inset-bottom, 0px)); }
.ts[data-position^="top"] { top: calc(max(var(--ts-offset), var(--ts-lift, 0px) + var(--ts-gap)) + env(safe-area-inset-top, 0px)); }
.ts[data-contained][data-position^="bottom"] { bottom: calc(max(var(--ts-offset), var(--ts-lift, 0px) + var(--ts-gap))); }
.ts[data-contained][data-position^="top"] { top: calc(max(var(--ts-offset), var(--ts-lift, 0px) + var(--ts-gap))); }
.ts[data-position$="right"] { right: calc(var(--ts-offset) + env(safe-area-inset-right, 0px)); }
.ts[data-position$="left"] { left: calc(var(--ts-offset) + env(safe-area-inset-left, 0px)); }
.ts[data-contained][data-position$="right"] { right: var(--ts-offset); }
.ts[data-contained][data-position$="left"] { left: var(--ts-offset); }
.ts[data-position$="center"] { left: 50%; translate: -50% 0; }
@media (max-width: 600px) {
  .ts:not([data-contained])[data-position] { --ts-offset: 1.143em; left: var(--ts-offset); right: var(--ts-offset); width: auto; max-width: none; translate: none; }
}
@container (max-width: 28rem) {
  .ts[data-contained][data-position] { --ts-offset: .75em; left: var(--ts-offset); right: var(--ts-offset); width: auto; max-width: none; translate: none; }
}
.ts-list {
  position: relative; height: 0; margin: 0; padding: 0; list-style: none;
  row-gap: var(--ts-gap); column-gap: var(--ts-peek);
}
.ts-list::before { content: ""; position: absolute; left: 0; right: 0; height: 1px; transform: scaleY(var(--ts-hit, 0)); pointer-events: auto; }
.ts[data-position^="bottom"] .ts-list::before { bottom: 0; transform-origin: 50% 100%; }
.ts[data-position^="top"] .ts-list::before { top: 0; transform-origin: 50% 0; }
.ts-toast { pointer-events: auto; }
.ts-toast {
  position: absolute; left: 0; right: 0; box-sizing: border-box;
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; column-gap: .714em;
  padding: 1em 1.143em;
  border-radius: var(--ts-radius);
  background: var(--ts-bg); color: var(--ts-ink);
  box-shadow: inset 0 0 0 1px var(--ts-line), var(--ts-shadow);
  overflow: clip;
  touch-action: pan-y;
  user-select: none; -webkit-user-select: none;
  will-change: transform;
  transition: transform var(--ts-move) var(--ts-ease), clip-path var(--ts-move) var(--ts-ease), opacity 240ms cubic-bezier(.2, 0, 0, 1);
}
.ts[data-position$="center"] .ts-toast { touch-action: pan-x; }
.ts[data-position^="bottom"] .ts-toast { top: 0; transform-origin: 50% 0; }
.ts[data-position^="top"] .ts-toast { top: 0; transform-origin: 50% 100%; }
.ts-icon, .ts-main { opacity: var(--ts-c, 1); transition: opacity 200ms cubic-bezier(.2, 0, 0, 1); }
.ts-toast[data-exit] { pointer-events: none;
  transition: transform var(--ts-exit) cubic-bezier(.4, 0, .2, 1), clip-path var(--ts-exit) cubic-bezier(.4, 0, .2, 1), opacity calc(var(--ts-exit) * .8) cubic-bezier(.4, 0, 1, 1); }
.ts-toast[data-swiping] { transition: none; cursor: grabbing; }
.ts-toast[data-exit][data-swiped] { transition: transform 240ms cubic-bezier(.2, 0, 0, 1), opacity 200ms cubic-bezier(.2, 0, 0, 1); }
.ts-toast:focus-visible { outline: 2px solid rgb(167 139 250); outline-offset: 2px; }
.ts-main { position: relative; min-width: 0; }
.ts-content { display: flex; align-items: center; gap: .857em; }
.ts-was { position: absolute; inset: 0 0 auto 0; pointer-events: none; }
.ts-text { flex: 1; min-width: 0; }
.ts-title { font-weight: 520; overflow-wrap: anywhere; }
.ts-desc { margin-top: .143em; color: var(--ts-muted); font-size: .929em; overflow-wrap: anywhere; }
.ts-action {
  flex: none; height: 2.143em; padding: 0 .857em; border: 0; border-radius: .571em;
  background: var(--ts-ink); color: var(--ts-bg); font: inherit; font-weight: 520; cursor: pointer;
}
.ts-action:focus-visible { outline: 2px solid rgb(167 139 250); outline-offset: 2px; }
.ts-close {
  flex: none; width: 1.429em; height: 1.429em; margin: 0 -.286em 0 0; padding: 0; border: 0; border-radius: .714em;
  background: transparent; color: var(--ts-muted); cursor: pointer;
  opacity: 0; transition: opacity 160ms cubic-bezier(.2, 0, 0, 1);
}
.ts-close svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
@media (hover: hover) { .ts-toast:hover .ts-close { opacity: var(--ts-c, 1); } }
@media (hover: none) { .ts-close { display: none; } }
.ts-close:focus-visible { opacity: 1; outline: 2px solid rgb(167 139 250); outline-offset: 1px; }
.ts-count {
  position: relative; display: inline-flex; align-items: center; gap: .1em; vertical-align: .1em;
  height: 1.5em; margin-left: .5em; padding: 0 .5em; border-radius: .75em; overflow: clip;
  background: var(--ts-chip); color: var(--ts-muted); font-size: .857em; font-weight: 560; line-height: 1;
  font-variant-numeric: tabular-nums;
}
.ts-count .ts-was { inset: auto; right: .5em; }
.ts-icon { display: none; width: 1.286em; height: 1.286em; margin-top: .071em; color: var(--ts-tone, var(--ts-muted)); }
.ts-toast[data-icon] .ts-icon { display: block; }
.ts-icon svg { display: block; width: 100%; height: 100%; overflow: visible; }
.ts-toast[data-type="success"] { --ts-tone: var(--ts-success); }
.ts-toast[data-type="error"] { --ts-tone: var(--ts-error); }
.ts-toast[data-type="warning"] { --ts-tone: var(--ts-warning); }
.ts-toast[data-type="info"] { --ts-tone: var(--ts-info); }
.ts-track, .ts-ring { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; opacity: 0; transform-box: fill-box; transform-origin: center; }
.ts-ring { rotate: -90deg; }
.ts-disc { fill: currentColor; opacity: 0; transform-box: fill-box; transform-origin: center; }
.ts-glyph { fill: none; stroke: var(--ts-bg); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 2; opacity: 0; }
.ts-toast[data-icon="spin"] .ts-ring, .ts-toast[data-from="spin"]:not([data-icon="ring"]) .ts-ring { stroke-dasharray: .28 1; animation: ts-spin 900ms linear infinite; }
.ts-toast[data-icon="spin"] .ts-ring { opacity: 1; }
.ts-toast[data-icon="spin"] .ts-track, .ts-toast[data-icon="ring"] .ts-track { opacity: .18; }
.ts-toast[data-icon="ring"] .ts-ring, .ts-toast[data-from="ring"] .ts-ring { stroke-dasharray: 1 2; }
.ts-toast[data-icon="ring"] .ts-ring { opacity: 1; }
.ts-toast[data-icon="disc"] .ts-disc, .ts-toast[data-icon="disc"] .ts-glyph { opacity: 1; }
@keyframes ts-spin { from { rotate: -90deg; } to { rotate: 270deg; } }
.ts-sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .ts-toast, .ts-toast[data-exit], .ts-toast[data-exit][data-swiped] { transition: opacity 150ms linear, transform 0s, clip-path 0s; }
  .ts-icon, .ts-main { transition-duration: 150ms; }
  /* The site flattens every animation under reduced motion. The spinner is
     information, so it keeps turning. */
  .ts-toast[data-icon="spin"] .ts-ring {
    animation-duration: 900ms !important;
    animation-iteration-count: infinite !important;
  }
}
`;

/**
 * How long a toast stays, from what it says: about 55 ms per character on top
 * of 1.8 s to notice it, never under 4 s or over 10 s. Errors and warnings get
 * half again; anything with an action at least 6 s; an error with an action
 * and a loading toast stay until they are dealt with.
 */
export function readTime(text = "", type: ToastType = "default", action = false) {
  if (type === "loading" || (type === "error" && action)) return Infinity;
  let ms = Math.min(10000, Math.max(4000, 1800 + 55 * String(text).replace(/\s+/g, " ").trim().length));
  if (LOUD.has(type)) ms = Math.min(15000, ms * 1.5);
  return action ? Math.max(ms, 6000) : Math.round(ms);
}

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  attrs: Record<string, string> = {},
) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

const px = (v: string, d: number) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d);
const editable = (n: EventTarget | null) =>
  n instanceof Element && n.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");

/** How far a box-shadow reaches past the box, so the front toast's clip still shows it. */
function reach(el: HTMLElement) {
  return Math.max(
    8,
    ...getComputedStyle(el)
      .boxShadow.split(/,(?![^(]*\))/)
      .filter((v) => !/inset/.test(v))
      .map((v) => {
        const [x = 0, y = 0, b = 0, s = 0] = (v.match(/-?[\d.]+px/g) || []).map(parseFloat);
        return Math.max(Math.abs(x), Math.abs(y)) + b + s;
      }),
  );
}

function injectStyles() {
  if (typeof document === "undefined" || document.getElementById("toast-stack-styles")) return;
  const style = document.createElement("style");
  style.id = "toast-stack-styles";
  style.textContent = STYLES;
  document.head.append(style);
}

let uid = 0;

export function createToaster(o: ToasterOptions = {}): ToasterApi {
  injectStyles();
  const opt = {
    position: "bottom-right" as ToastPosition,
    max: 3,
    hotkey: "F8",
    label: "Notifications",
    avoid: "[data-toast-avoid]" as string | null,
    close: true,
    undoKey: true,
    container: document.body,
    contained: false,
    ...o,
  };
  const [vert, horiz = "center"] = opt.position.split("-") as [string, string?];
  const bottom = vert === "bottom";
  const sign = bottom ? -1 : 1;
  const dir: [number, number] =
    horiz === "right" ? [1, 0] : horiz === "left" ? [-1, 0] : [0, bottom ? 1 : -1];
  const root = node("section", "ts", {
    "aria-label": `${opt.label} (${opt.hotkey})`,
    tabindex: "-1",
    "data-position": opt.position,
  });
  if (opt.contained) root.setAttribute("data-contained", "");
  const list = node("ol", "ts-list");
  const polite = node("div", "ts-sr", { role: "status", "aria-live": "polite", "aria-atomic": "true" });
  const loud = node("div", "ts-sr", { role: "alert", "aria-live": "assertive", "aria-atomic": "true" });
  root.append(list);
  opt.container.append(root, polite, loud);

  const toasts: InternalToast[] = [];
  const off: Array<() => void> = [];
  let hovered = false,
    focused = false,
    tapped = false,
    expanded = false,
    back: HTMLElement | null = null,
    dead = false,
    drag: {
      t: InternalToast;
      x: number;
      y: number;
      d: number;
      v: number;
      at: number;
      id: number;
      moved: boolean;
    } | null = null;

  const live = () => toasts.filter((t) => !t.gone);
  const listen = (
    target: EventTarget,
    type: string,
    fn: EventListener,
    options?: AddEventListenerOptions | boolean,
  ) => {
    target.addEventListener(type, fn, options);
    off.push(() => target.removeEventListener(type, fn, options));
  };

  const queue = new Map<HTMLElement, string[]>();
  function say(region: HTMLElement, text: string) {
    if (!queue.has(region)) {
      queue.set(region, []);
      setTimeout(() => {
        if (dead) return;
        region.textContent = queue.get(region)?.join(". ") ?? "";
        queue.delete(region);
      }, 120);
      region.textContent = "";
    }
    queue.get(region)?.push(text);
  }
  const announce = (t: InternalToast) =>
    say(
      LOUD.has(t.type) || t.important ? loud : polite,
      [t.title + (t.count > 1 ? ` (${t.count})` : ""), t.description].filter(Boolean).join(". "),
    );

  function layout() {
    if (dead) return;
    const all = live();
    const cs = getComputedStyle(list);
    const gap = px(cs.rowGap, 10);
    const peek = px(cs.columnGap, 14);
    const fh = all[0]?.h ?? 0;
    const r = all[0] ? px(getComputedStyle(all[0].el).borderTopLeftRadius, 12) : 12;
    const S = all[0] ? reach(all[0].el) : 8;
    const open = `inset(${-S}px ${-S}px ${-S}px ${-S}px round ${r + S}px)`;
    let acc = 0;
    all.forEach((t, i) => {
      const shown = i < opt.max;
      const k = Math.min(i, opt.max);
      let y = bottom ? -t.h : 0,
        s = 1,
        c = 1,
        clip = open;
      if (expanded) {
        y += sign * acc;
        if (shown) acc += t.h + gap;
      } else if (i) {
        y = bottom ? -(fh + peek * k) : fh + peek * k - t.h;
        s = 1 - 0.05 * k;
        c = 0;
        const cut = Math.max(0, t.h - fh);
        clip = bottom ? `inset(0px 0px ${cut}px 0px round ${r}px)` : `inset(${cut}px 0px 0px 0px round ${r}px)`;
      }
      const d = t.drag ?? 0;
      const size = dir[0] ? t.el.offsetWidth : t.h;
      Object.assign(t.el.style, {
        transform: `translate(${dir[0] * d}px, ${y + dir[1] * d}px) scale(${s})`,
        clipPath: clip,
        zIndex: String(all.length - i),
        opacity: shown ? String(+(1 - Math.min(0.6, Math.max(0, d) / (size * 1.4))).toFixed(3)) : "0",
      });
      t.el.style.setProperty("--ts-c", String(c));
      if (!shown && t.el.contains(document.activeElement)) all[0]?.el.focus({ preventScroll: true });
      t.el.inert = !shown;
      if (shown) t.el.removeAttribute("aria-hidden");
      else t.el.setAttribute("aria-hidden", "true");
    });
    list.style.setProperty(
      "--ts-hit",
      String(expanded ? Math.max(0, acc - gap) : all.length ? fh + peek * (Math.min(all.length, opt.max) - 1) : 0),
    );
    root.toggleAttribute("data-expanded", expanded);
    lift();
  }

  function lift() {
    if (!opt.avoid) return;
    const r = root.getBoundingClientRect();
    const box = opt.contained ? opt.container.getBoundingClientRect() : { top: 0, height: innerHeight };
    const H = box.height;
    const origin = box.top;
    let L = 0;
    for (const a of document.querySelectorAll(opt.avoid)) {
      const b = a.getBoundingClientRect();
      if (!b.width || !b.height || b.right <= r.left || b.left >= r.right) continue;
      if (bottom && b.top > origin + H / 2) L = Math.max(L, origin + H - b.top);
      else if (!bottom && b.bottom < origin + H / 2) L = Math.max(L, b.bottom - origin);
    }
    root.style.setProperty("--ts-lift", `${L}px`);
  }

  const paused = () => hovered || focused || tapped || document.hidden || dead;

  function tick(t: InternalToast, ms: number, from = 0) {
    const ring = t.iconKind === "ring" ? t.el.querySelector(".ts-ring") : null;
    t.clock = ring
      ? ring.animate([{ strokeDashoffset: from }, { strokeDashoffset: -1 }], { duration: ms, fill: "both" })
      : t.el.animate(null, { duration: ms });
    t.clock.pause();
    t.running = false;
    t.clock.onfinish = () => close(t, "timeout");
  }

  function clock() {
    live().forEach((t, i) => {
      const run = i === 0 && !paused() && t.duration !== Infinity;
      if (!t.clock && t.duration !== Infinity) tick(t, t.duration);
      if (!t.clock) return;
      if (run && !t.running) {
        const duration = Number(t.clock.effect?.getTiming().duration ?? 0);
        if (t.held && duration - Number(t.clock.currentTime ?? 0) < 1000) {
          const ring = t.iconKind === "ring" ? t.el.querySelector(".ts-ring") : null;
          const at = ring ? parseFloat(getComputedStyle(ring).strokeDashoffset) || 0 : 0;
          t.clock.cancel();
          tick(t, 1000, at);
        }
        t.clock.play();
        t.running = true;
      } else if (!run && t.running) {
        t.clock.pause();
        t.running = false;
        t.held = true;
      }
    });
  }

  function stopClock(t: InternalToast) {
    if (!t.clock) return;
    if (t.iconKind === "ring") {
      const r = t.el.querySelector(".ts-ring") as HTMLElement | null;
      if (r) r.style.strokeDashoffset = getComputedStyle(r).strokeDashoffset;
    }
    t.clock.cancel();
    t.clock = null;
  }

  function sync() {
    expanded = hovered || focused || tapped;
    layout();
    clock();
  }

  function content(t: InternalToast) {
    const c = node("div", "ts-content");
    const text = node("div", "ts-text");
    const title = node("div", "ts-title");
    title.textContent = t.title;
    if (t.count > 1) title.append(badge(t.count));
    text.append(title);
    if (t.description) {
      const d = node("div", "ts-desc");
      d.textContent = t.description;
      text.append(d);
    }
    c.append(text);
    if (t.action) {
      const b = node("button", "ts-action", { type: "button" });
      b.textContent = t.action.label;
      b.addEventListener("click", (e) => {
        t.action?.onClick?.(e, t.handle);
        if (!e.defaultPrevented && t.action?.dismiss !== false) close(t, "action");
      });
      c.append(b);
    }
    return c;
  }

  const badge = (n: number) => {
    const b = node("span", "ts-count");
    b.innerHTML = `<span aria-hidden="true">×</span><span class="ts-n">${n}</span>`;
    return b;
  };

  function icon(t: InternalToast, from?: IconKind) {
    const kind: IconKind =
      t.icon === false ? null : t.icon === "ring" ? "ring" : t.type === "loading" ? "spin" : ICONS[t.type] ? "disc" : null;
    t.iconKind = kind;
    if (kind) t.el.dataset.icon = kind;
    else delete t.el.dataset.icon;
    const g = t.el.querySelector(".ts-glyph");
    if (!g) return;
    const was = g.getAttribute("d");
    if (kind === "disc") g.setAttribute("d", ICONS[t.type] ?? "");
    if (from === undefined || !kind || (from === kind && was === g.getAttribute("d"))) return;
    if (from) t.el.dataset.from = from;
    else delete t.el.dataset.from;
    if (reduced()) return;
    const q = (s: string) => t.el.querySelector(s);
    const A = (n: Element | null, kf: Keyframe[], options: KeyframeAnimationOptions) =>
      n?.animate(kf, { easing: OUT, fill: "backwards", ...options });
    const ringy = (k: IconKind) => k === "spin" || k === "ring";
    if (ringy(from) && kind !== from) A(q(".ts-ring"), [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.8 }], { duration: 160, fill: "none" });
    if (from === "disc" && kind !== "disc") A(q(".ts-disc"), [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "none" });
    if (kind === "disc") {
      if (from !== "disc") A(q(".ts-disc"), [{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }], { duration: 320, delay: 60, easing: ENTER });
      A(g, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 340,
        delay: from === "disc" ? 0 : 160,
        easing: "cubic-bezier(.65,0,.35,1)",
      });
    } else if (from !== kind) A(q(".ts-ring"), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 80 });
  }

  function make(p: ReturnType<typeof normalize> & { key: string }) {
    const t = { id: p.id ?? `ts${++uid}`, count: 1, ...p } as InternalToast;
    const el = (t.el = node("li", "ts-toast", { tabindex: "0" }));
    el.dataset.type = t.type;
    el.innerHTML = `<span class="ts-icon">${SVG}</span><div class="ts-main"></div>`;
    if (opt.close && t.close !== false) {
      const x = node("button", "ts-close", { type: "button", "aria-label": "Dismiss" });
      x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8"/></svg>';
      x.addEventListener("click", () => close(t, "close"));
      el.append(x);
    }
    t.body = content(t);
    el.querySelector(".ts-main")?.append(t.body);
    t.clock = null;
    t.running = false;
    t.h = 0;
    icon(t);
    t.handle = {
      id: t.id,
      el,
      get count() {
        return t.count;
      },
      get open() {
        return !t.gone;
      },
      update: (q) => update(t, q),
      dismiss: () => close(t, "dismiss"),
    };
    return t;
  }

  function add(t: InternalToast) {
    if (bottom) list.append(t.el);
    else list.prepend(t.el);
    t.h = t.el.offsetHeight;
    Object.assign(t.el.style, {
      transform: "translate(0px, 0px) scale(1)",
      opacity: "0",
      zIndex: String(live().length + 1),
    });
    t.el.getBoundingClientRect();
    toasts.unshift(t);
    sync();
    announce(t);
    return t.handle;
  }

  function normalize(message: ToastMessage | ToastOptions, o: ToastOptions = {}) {
    const m = typeof message === "object" && message !== null ? message : { title: String(message) };
    const p = {
      type: "default" as ToastType,
      ...o,
      ...m,
      title: String(("title" in m ? m.title : undefined) ?? o.title ?? ""),
    };
    p.duration =
      o.duration ??
      ("duration" in m ? m.duration : undefined) ??
      readTime([p.title, p.description].filter(Boolean).join(" "), p.type, !!p.action);
    return p;
  }

  const toast = ((message: ToastMessage, o: ToastOptions = {}) => {
    if (dead) return null;
    const p = normalize(message, o);
    const same = p.id != null ? live().find((t) => t.id === p.id) : null;
    if (same) {
      update(same, p);
      return same.handle;
    }
    const key = p.key ?? `${p.type}|${p.title}|${p.description ?? ""}`;
    const dup = p.dedupe !== false && !p.action && live().find((t) => t.key === key);
    if (dup) return merge(dup);
    return add(make({ ...p, key }));
  }) as ToastFn;
  for (const k of ["success", "error", "warning", "info", "loading"] as const) {
    toast[k] = (m: ToastMessage, o: ToastOptions = {}) => toast(m, { ...o, type: k });
  }

  function merge(t: InternalToast) {
    t.count++;
    const title = t.body.querySelector(".ts-title");
    const old = title?.querySelector(".ts-count");
    if (!old && title) {
      const b = badge(t.count);
      title.append(b);
      if (!reduced()) b.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 260, easing: ENTER, fill: "backwards" });
    } else if (old) {
      const n = old.querySelector(".ts-n");
      if (n) {
        const was = n.cloneNode(true) as HTMLElement;
        n.textContent = String(t.count);
        if (!reduced()) {
          was.classList.add("ts-was");
          old.append(was);
          was.animate(
            [
              { translate: "0 0", opacity: 1 },
              { translate: "0 -.9em", opacity: 0 },
            ],
            { duration: 180, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
          ).onfinish = () => was.remove();
          n.animate(
            [
              { translate: "0 .9em", opacity: 0 },
              { translate: "0 0", opacity: 1 },
            ],
            { duration: 260, delay: 60, easing: OUT, fill: "backwards" },
          );
          old.animate([{ scale: 1 }, { scale: 1.08, offset: 0.4 }, { scale: 1 }], { duration: 300, easing: OUT });
        }
      }
    }
    stopClock(t);
    const i = toasts.indexOf(t);
    toasts.splice(i, 1);
    toasts.unshift(t);
    sync();
    announce(t);
    return t.handle;
  }

  function update(t: InternalToast, q: ToastOptions | ToastMessage = {}) {
    if (t.gone || dead) return t.handle;
    const nextOpts: ToastOptions = typeof q !== "object" || q === null ? { title: String(q) } : { ...q };
    if (typeof q === "object" && q !== null && "title" in q && !("type" in q) && Object.keys(q).length <= 2) {
      nextOpts.title = String(q.title);
      if ("description" in q) nextOpts.description = q.description;
    }
    const from = t.iconKind;
    const h0 = t.el.offsetHeight;
    const red = reduced();
    const old = t.body;
    const has = (k: keyof ToastOptions | "title") => k in nextOpts || (typeof q === "object" && q !== null && k in q);
    t.type = nextOpts.type ?? t.type;
    t.title = String(nextOpts.title ?? t.title);
    for (const k of ["description", "action", "icon", "important", "onDismiss", "onAutoClose"] as const) {
      if (k in nextOpts) t[k] = nextOpts[k] as never;
    }
    t.duration =
      nextOpts.duration ??
      (has("title") || has("type") || has("description")
        ? readTime([t.title, t.description].filter(Boolean).join(" "), t.type, !!t.action)
        : t.duration);
    t.key = nextOpts.key ?? `${t.type}|${t.title}|${t.description ?? ""}`;
    t.el.dataset.type = t.type;
    t.hAnim?.cancel();
    stopClock(t);
    const next = (t.body = content(t));
    old.classList.add("ts-was");
    old.inert = true;
    old.after(next);
    old
      .animate(
        [
          { opacity: 1, translate: "0 0" },
          { opacity: 0, translate: red ? "0 0" : "0 -.25em" },
        ],
        { duration: red ? 100 : 140, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
      )
      .finished.then(
        () => old.remove(),
        () => {},
      );
    next.animate(
      [
        { opacity: 0, translate: red ? "0 0" : "0 .25em" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 240, delay: 120, easing: OUT, fill: "backwards" },
    );
    icon(t, from);
    t.h = t.el.offsetHeight;
    const cs = getComputedStyle(root);
    const ease = cs.getPropertyValue("--ts-ease").trim() || ENTER;
    const move = px(cs.getPropertyValue("--ts-move"), MOVE);
    if (!red && Math.abs(t.h - h0) > 0.5) {
      t.hAnim = t.el.animate([{ height: `${h0}px` }, { height: `${t.h}px` }], { duration: move, easing: ease });
    }
    sync();
    announce(t);
    return t.handle;
  }

  function close(t: InternalToast, reason: DismissReason = "dismiss") {
    if (t.gone || dead) return;
    const was = live();
    const i = was.indexOf(t);
    stopClock(t);
    t.gone = true;
    t.hAnim?.cancel();
    if (t.el.contains(document.activeElement)) {
      const n = live()[0];
      (n ? n.el : back?.isConnected && back !== document.body ? back : root).focus({ preventScroll: true });
    }
    t.el.inert = true;
    t.el.setAttribute("aria-hidden", "true");
    t.el.dataset.exit = "";
    const s = new DOMMatrix(getComputedStyle(t.el).transform);
    if (reason === "swipe") {
      t.el.dataset.swiped = "";
      const far = (dir[0] ? t.el.offsetWidth : t.h) + 40;
      t.el.style.transform = `translate(${dir[0] * far}px, ${s.f + dir[1] * far}px) scale(${s.a})`;
    } else if (i === 0 && !expanded) {
      t.el.style.transform = `translate(0px, ${s.f - sign * t.h * 0.6}px) scale(${s.a * 0.97})`;
    } else {
      t.el.style.transform = `translate(${s.e}px, ${s.f}px) scale(${s.a * 0.97})`;
    }
    t.el.style.opacity = "0";
    const anims = t.el.getAnimations().filter((a) => "transitionProperty" in a);
    Promise.allSettled(anims.map((a) => a.finished)).then(() => {
      t.el.remove();
      const k = toasts.indexOf(t);
      if (k >= 0) toasts.splice(k, 1);
    });
    sync();
    t.onDismiss?.(reason, t.handle);
    if (reason === "timeout") t.onAutoClose?.(t.handle);
  }

  function dismiss(h?: ToastHandle | string | null) {
    if (h == null) return live().forEach((t) => close(t));
    const t = toasts.find((item) => item.handle === h || item.id === h || item.id === (typeof h === "object" ? h.id : h));
    if (t) close(t);
  }

  function promise<T>(work: Promise<T> | (() => Promise<T> | T), m: PromiseMessages<T> = {}, o: ToastOptions = {}) {
    const pick = (x: PromiseMessages<T>["success"], v: T | unknown, type: ToastType): ToastOptions => {
      const r = typeof x === "function" ? x(v as T) : x;
      return typeof r === "object" && r
        ? { type, description: undefined, ...r }
        : { type, description: undefined, title: String(r ?? (type === "error" ? "Something went wrong" : "Done")) };
    };
    const h = toast(m.loading ?? "Working…", { ...o, type: "loading", dedupe: false });
    const t0 = performance.now();
    const p = Promise.resolve().then(typeof work === "function" ? work : () => work);
    const later =
      (fn: (v: T | unknown) => void) =>
      (v: T | unknown) => {
        const wait = 600 - (performance.now() - t0);
        if (wait > 0) setTimeout(() => fn(v), wait);
        else fn(v);
      };
    p.then(
      later((v) => h?.update(pick(m.success, v, "success"))),
      later((e) => h?.update(pick(m.error, e, "error"))),
    );
    return Object.assign(
      p.then((v) => v),
      { toast: h },
    );
  }

  function undoable(message: ToastMessage, o: UndoableOptions = {}) {
    let settle: (value: "undone" | "committed" | "failed") => void = () => {};
    let done = false;
    const settled = new Promise<"undone" | "committed" | "failed">((r) => {
      settle = r;
    });
    const text = typeof message === "string" ? message : message.title;
    const h = toast(message, {
      ...o,
      type: o.type ?? "default",
      icon: o.icon ?? "ring",
      dedupe: false,
      duration: o.duration ?? Math.max(6000, readTime(text, "default", true)),
      action: {
        label: o.label ?? "Undo",
        onClick: (e) => {
          e.preventDefault();
          undo();
        },
      },
      onDismiss: (reason, hh) => {
        o.onDismiss?.(reason, hh);
        if (!done) {
          done = true;
          Promise.resolve()
            .then(() => o.commit?.())
            .then(
              () => settle("committed"),
              () => settle("failed"),
            );
        }
      },
    });
    if (!h) {
      return Object.assign({} as ToastHandle, { settled, undo: () => {} });
    }
    const handle = h;
    const t = toasts.find((x) => x.handle === handle);
    function undo() {
      if (done || !t || t.gone) return;
      done = true;
      t.undo = null;
      const ok = () => {
        handle.update({
          type: "success",
          title: o.done ?? "Restored",
          description: undefined,
          action: undefined,
          icon: undefined,
          duration: 2400,
        });
        settle("undone");
      };
      const fail = () => {
        handle.update({
          type: "error",
          title: o.failed ?? "Couldn't undo",
          description: undefined,
          action: undefined,
          icon: undefined,
        });
        settle("failed");
      };
      let r: void | Promise<void>;
      try {
        r = o.undo?.();
      } catch {
        return fail();
      }
      if (r && typeof r.then === "function") r.then(ok, fail);
      else ok();
    }
    if (t) t.undo = undo;
    return Object.assign(handle, { settled, undo });
  }

  listen(list, "pointerenter", ((e: PointerEvent) => {
    if (e.pointerType !== "touch" && !hovered) {
      hovered = true;
      sync();
    }
  }) as EventListener);
  listen(list, "pointerleave", ((e: PointerEvent) => {
    if (e.pointerType !== "touch" && hovered && !drag?.moved) {
      hovered = false;
      sync();
    }
  }) as EventListener);
  listen(
    document,
    "pointerdown",
    ((e: PointerEvent) => {
      if (tapped && !root.contains(e.target as Node)) {
        tapped = false;
        sync();
      }
    }) as EventListener,
    true,
  );
  listen(list, "pointerdown", ((e: PointerEvent) => {
    const li = (e.target as Element | null)?.closest?.(".ts-toast");
    const t = toasts.find((x) => x.el === li);
    if (!t || t.gone || e.button !== 0 || (e.target as Element | null)?.closest?.("button, a, input, select, textarea")) return;
    drag = { t, x: e.clientX, y: e.clientY, d: 0, v: 0, at: e.timeStamp, id: e.pointerId, moved: false };
  }) as EventListener);
  listen(list, "pointermove", ((e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { t } = drag;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const along = dx * dir[0] + dy * dir[1];
    const across = dir[0] ? dy : dx;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      if (Math.abs(across) > Math.abs(along)) {
        drag = null;
        return;
      }
      drag.moved = true;
      try {
        t.el.setPointerCapture(e.pointerId);
      } catch {
        /* capture is optional */
      }
      t.el.dataset.swiping = "";
      t.clock?.pause();
    }
    const d = along >= 0 ? along : -24 * (1 - 1 / (1 - along / 60));
    drag.v = (d - drag.d) / Math.max(1, e.timeStamp - drag.at);
    drag.d = d;
    drag.at = e.timeStamp;
    t.drag = d;
    layout();
  }) as EventListener);

  const release = ((e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { t, moved, d, v } = drag;
    drag = null;
    if (!moved) {
      if (e.type === "pointerup" && e.pointerType === "touch" && !tapped) {
        tapped = true;
        sync();
      }
      return;
    }
    delete t.el.dataset.swiping;
    const size = dir[0] ? t.el.offsetWidth : t.h;
    if (d > Math.min(80, size * 0.35) || (v > 0.45 && d > 12)) {
      t.drag = d;
      close(t, "swipe");
    } else {
      t.drag = 0;
      sync();
    }
  }) as EventListener;
  listen(list, "pointerup", release);
  listen(list, "pointercancel", release);

  const keys = String(opt.hotkey || "")
    .split("+")
    .map((s) => s.trim().toLowerCase());
  const hot = (e: KeyboardEvent) =>
    keys.length &&
    keys[0] &&
    keys.at(-1) === (e.key.length === 1 ? e.code.replace(/^Key|^Digit/, "").toLowerCase() : e.key.toLowerCase()) &&
    (["alt", "ctrl", "shift", "meta"] as const).every((m) => keys.includes(m) === e[`${m}Key`]);

  listen(document, "keydown", ((e: KeyboardEvent) => {
    if (hot(e) && live().length) {
      e.preventDefault();
      live()[0].el.focus({ preventScroll: true });
    } else if (e.key === "Escape" && root.contains(document.activeElement) && back?.isConnected && back !== document.body) {
      e.preventDefault();
      back.focus({ preventScroll: true });
    } else if (
      opt.undoKey &&
      (e.metaKey || e.ctrlKey) &&
      !e.shiftKey &&
      !e.altKey &&
      e.key.toLowerCase() === "z" &&
      !editable(e.target)
    ) {
      const u = live().find((t) => t.undo);
      if (u?.undo) {
        e.preventDefault();
        u.undo();
      }
    }
  }) as EventListener);
  listen(root, "focusin", ((e: FocusEvent) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) back = e.relatedTarget as HTMLElement;
    if (!focused) {
      focused = true;
      sync();
    }
  }) as EventListener);
  listen(root, "focusout", ((e: FocusEvent) => {
    if (!root.contains(e.relatedTarget as Node)) {
      focused = false;
      sync();
    }
  }) as EventListener);
  listen(document, "visibilitychange", clock);
  listen(window, "resize", () => {
    live().forEach((t) => {
      t.h = t.el.offsetHeight;
    });
    layout();
  });
  listen(window, "pagehide", () => live().filter((t) => t.undo).forEach((t) => close(t, "pagehide")));
  document.fonts?.ready.then(() => {
    if (dead) return;
    live().forEach((t) => {
      if (!t.hAnim || t.hAnim.playState === "finished") t.h = t.el.offsetHeight;
    });
    layout();
  });

  function destroy() {
    dead = true;
    off.forEach((f) => f());
    toasts.forEach((t) => {
      t.clock?.cancel();
      t.gone = true;
    });
    root.remove();
    polite.remove();
    loud.remove();
  }

  return {
    toast,
    promise,
    undoable,
    dismiss,
    update: (h, q) => h.update(q),
    destroy,
    el: root,
    get toasts() {
      return live().map((t) => t.handle);
    },
  };
}

let main: ToasterApi | undefined;
const get = () => {
  if (!main) main = createToaster();
  return main;
};

export function configure(o: ToasterOptions) {
  main?.destroy();
  return (main = createToaster(o));
}

export const toast = Object.assign(((m: ToastMessage, o?: ToastOptions) => get().toast(m, o)) as ToastFn, {
  success: (m: ToastMessage, o?: ToastOptions) => get().toast.success(m, o),
  error: (m: ToastMessage, o?: ToastOptions) => get().toast.error(m, o),
  warning: (m: ToastMessage, o?: ToastOptions) => get().toast.warning(m, o),
  info: (m: ToastMessage, o?: ToastOptions) => get().toast.info(m, o),
  loading: (m: ToastMessage, o?: ToastOptions) => get().toast.loading(m, o),
});
export const promise: PromiseFn = (work, m, o) => get().promise(work, m, o);
export const undoable: UndoableFn = (m, o) => get().undoable(m, o);
export const dismiss = (h?: ToastHandle | string | null) => main?.dismiss(h);

export type ToasterProps = {
  position?: ToastPosition;
  /** How many toasts stay visible in the collapsed stack. */
  max?: number;
  hotkey?: string;
  label?: string;
  /** Keep the stack inside this component's parent instead of the viewport. */
  contained?: boolean;
  className?: string;
};

/**
 * Mounts the notification stack. Call `toast`, `promise`, `undoable` and
 * `dismiss` from event handlers; the stack itself lives outside the React tree.
 *
 * Live regions are created with the toaster, before the first message, so a
 * screen reader hears it. Focus never moves to a toast on arrival: F8 jumps to
 * the stack and Escape returns.
 */
export function Toaster({
  position = "bottom-right",
  max = 3,
  hotkey = "F8",
  label = "Notifications",
  contained = false,
  className = "",
}: ToasterProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = contained ? hostRef.current : document.body;
    if (!host) return;
    const api = configure({ position, max, hotkey, label, contained, container: host });
    return () => {
      api.destroy();
      if (main === api) main = undefined;
    };
  }, [position, max, hotkey, label, contained]);

  if (!contained) return null;
  return (
    <div
      ref={hostRef}
      className={`pointer-events-none absolute inset-0 ${className}`}
      style={{ containerType: "inline-size" }}
    />
  );
}
