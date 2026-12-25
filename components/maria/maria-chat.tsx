"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Sparkles } from "lucide-react";
import { useMotionCapabilities } from "@/lib/motion/motion-provider";
import { duration, ease } from "@/lib/motion/tokens";
import { cn } from "@/utils/cn";
import { useMariaChat } from "./use-maria-chat";

const loadPanel = () => import("./maria-panel");

/** Loaded on the first sign of interest, because most visitors never open it. */
const MariaPanel = dynamic(loadPanel, { ssr: false });

/** Whether a form of the page, such as the contact form, is on screen. */
function useFormInView() {
  const [isInView, setIsInView] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const form = document.querySelector("main form");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting));
    observer.observe(form);
    return () => {
      observer.disconnect();
      setIsInView(false);
    };
  }, [pathname]);

  return isInView;
}

/** How long the page is left alone before the button asks for attention, in milliseconds. */
const ATTENTION_DELAY = 3_000;

/** Two beats of 1.2 seconds. Anything that moves for longer than five needs a pause button. */
const beat = { duration: duration.ambient, repeat: 1 };

/**
 * Whether the button should ask for attention now: once, three seconds after
 * the page has loaded, and never again once the visitor has opened the chat.
 */
function useAttention() {
  const { motionEnabled } = useMotionCapabilities();
  const [stage, setStage] = useState<"waiting" | "asking" | "done">("waiting");

  useEffect(() => {
    if (stage !== "waiting" || !motionEnabled) return;
    let timer: number | undefined;
    const start = () => {
      timer = window.setTimeout(() => setStage("asking"), ATTENTION_DELAY);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, [stage, motionEnabled]);

  return { isAsking: stage === "asking" && motionEnabled, stopAsking: () => setStage("done") };
}

/**
 * The button in the corner that opens Maria, Ryan's AI assistant. It says "Ask
 * AI" because a visitor doesn't know Maria yet. She introduces herself inside.
 *
 * It sits in the layout, so a chat carries on from page to page. The email
 * arrives as a prop for the same reason as in the command palette: importing
 * the content module here would ship all of it to the browser.
 */
export function MariaChat({ email }: { email: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const chat = useMariaChat();
  const isFormInView = useFormInView();
  const { isAsking, stopAsking } = useAttention();

  return (
    <div
      onKeyDown={(event) => {
        // While a word is being composed, Escape belongs to the input method.
        if (event.key === "Escape" && !event.nativeEvent.isComposing) setIsOpen(false);
      }}
    >
      {/* Above the page, below the header and the command palette. Where the
          contact form is as wide as the screen the button would cover its
          fields, so it steps aside there. A keyboard can still reach it. */}
      <motion.button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onPointerEnter={loadPanel}
        onFocus={loadPanel}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and closing the panel
          // returns focus to whatever had it.
          event.currentTarget.focus();
          stopAsking();
          setIsOpen((open) => !open);
        }}
        initial={false}
        animate={isAsking ? { y: [0, -8, 0, 0], scale: [1, 1.06, 1, 1] } : { y: 0, scale: 1 }}
        transition={isAsking ? { ...beat, ease: ease.inOut } : { duration: duration.fast }}
        className={cn(
          "fixed bottom-4 right-4 z-40 flex min-h-12 items-center gap-2.5 rounded-full border border-white/15 bg-surface/95 p-1.5 pr-4 text-fluid-sm font-medium text-fg shadow-2xl transition-[border-color,opacity] hover:border-accent/60 focus-visible:rounded-full sm:bottom-6 sm:right-6",
          isFormInView && "max-lg:pointer-events-none max-lg:opacity-0 max-lg:focus-visible:opacity-100",
        )}
      >
        {isAsking && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent-soft"
            initial={{ opacity: 0.9, scaleX: 1, scaleY: 1 }}
            animate={{ opacity: 0, scaleX: 1.2, scaleY: 1.55 }}
            transition={{ ...beat, ease: ease.out }}
            onAnimationComplete={stopAsking}
          />
        )}
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-soft to-accent-strong text-bg"
        >
          <motion.span
            initial={false}
            animate={isAsking ? { rotate: [0, -14, 14, 0], scale: [1, 1.25, 1.25, 1] } : { rotate: 0, scale: 1 }}
            transition={isAsking ? { ...beat, ease: ease.inOut } : { duration: duration.fast }}
          >
            <Sparkles className="size-5" />
          </motion.span>
        </span>
        <span className="whitespace-nowrap">Ask AI</span>
        {isOpen && <ChevronDown aria-hidden="true" className="hidden size-4 text-muted sm:block" />}
      </motion.button>

      <AnimatePresence>
        {isOpen && <MariaPanel key="panel" chat={chat} email={email} onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}
