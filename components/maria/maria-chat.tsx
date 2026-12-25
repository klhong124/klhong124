"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";
import { MariaAvatar } from "./maria-avatar";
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

/**
 * The button in the corner that opens Maria, Ryan's AI assistant.
 *
 * It sits in the layout, so a chat carries on from page to page. The email
 * arrives as a prop for the same reason as in the command palette: importing
 * the content module here would ship all of it to the browser.
 */
export function MariaChat({ email }: { email: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const chat = useMariaChat();
  const isFormInView = useFormInView();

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
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onPointerEnter={loadPanel}
        onFocus={loadPanel}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and closing the panel
          // returns focus to whatever had it.
          event.currentTarget.focus();
          setIsOpen((open) => !open);
        }}
        className={cn(
          "fixed bottom-4 right-4 z-40 flex min-h-12 items-center gap-2.5 rounded-full border border-white/15 bg-surface/95 p-1.5 text-fluid-sm font-medium text-fg shadow-2xl transition-[border-color,opacity] hover:border-accent/60 focus-visible:rounded-full sm:bottom-6 sm:right-6 sm:pr-4",
          isFormInView && "max-lg:pointer-events-none max-lg:opacity-0 max-lg:focus-visible:opacity-100",
        )}
      >
        <MariaAvatar />
        <span className="sr-only sm:not-sr-only">Ask Maria</span>
        {isOpen && <ChevronDown aria-hidden="true" className="hidden size-4 text-muted sm:block" />}
      </button>

      <AnimatePresence>
        {isOpen && <MariaPanel key="panel" chat={chat} email={email} onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}
