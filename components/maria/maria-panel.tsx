"use client";

import { useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { ArrowUp, RotateCcw, X } from "lucide-react";
import { MAX_MESSAGE_LENGTH } from "@/lib/maria/limits";
import { toPlainText } from "@/lib/maria/plain-text";
import { useMotionCapabilities } from "@/lib/motion/motion-provider";
import { duration, ease, fade } from "@/lib/motion/tokens";
import { cn } from "@/utils/cn";
import { MariaAvatar } from "./maria-avatar";
import { ExchangeMessages, Introduction } from "./maria-messages";
import type { MariaChatState } from "./use-maria-chat";

const STARTERS = [
  "What does Ryan do?",
  "What's his experience with Next.js?",
  "How does he use AI in his work?",
  "Can you leave Ryan a message for me?",
];

/** Enough room for a box in the corner. Anything smaller, a phone on its side included, gets a sheet. */
const ROOM_FOR_A_BOX = "(min-width: 640px) and (min-height: 560px)";

function useHasRoom() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(ROOM_FOR_A_BOX);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(ROOM_FOR_A_BOX).matches,
  );
}

type PanelProps = { chat: MariaChatState; email: string; onClose: () => void };

/**
 * The chat itself: a box in the corner that leaves the page usable, or a modal
 * sheet where it has to cover the page anyway. A native `<dialog>` does both,
 * including the focus trap and handing focus back on close.
 *
 * `ph-no-capture` keeps PostHog away from everything inside, because visitors'
 * messages are not analytics.
 */
export default function MariaPanel({ chat, email, onClose }: PanelProps) {
  const { exchanges, draft, setDraft, ask, reset, isWaiting, isFull } = chat;
  const { motionEnabled, coarsePointer } = useMotionCapabilities();
  const isBox = useHasRoom();
  const id = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** Whether the visitor is reading the newest message, and so wants to stay with it. */
  const isAtEnd = useRef(true);

  /** On a touch screen the input would open the keyboard over the conversation. */
  const focusChat = () => (coarsePointer ? logRef : inputRef).current?.focus({ preventScroll: true });

  // A layout effect, because its cleanup runs while the dialog is still in the
  // page, which is when closing it can hand focus back to the launcher.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isBox) dialog.show();
    else dialog.showModal();
    if (!coarsePointer) inputRef.current?.focus({ preventScroll: true });
    return () => dialog.close();
  }, [isBox, coarsePointer]);

  useLayoutEffect(() => {
    const log = logRef.current;
    // An empty chat stays at the top, with the introduction.
    if (log && exchanges.length > 0 && isAtEnd.current) log.scrollTop = log.scrollHeight;
  }, [exchanges, isFull]);

  // The input goes away when the chat is full, and would take the focus with it.
  useLayoutEffect(() => {
    if (isFull && document.activeElement === document.body) logRef.current?.focus({ preventScroll: true });
  }, [isFull]);

  const question = draft.trim();
  const isTooLong = question.length > MAX_MESSAGE_LENGTH;
  const canSend = question !== "" && !isTooLong && !isWaiting;

  const send = (text: string) => {
    isAtEnd.current = true;
    ask(text);
    focusChat();
  };
  const sendDraft = () => {
    if (!canSend) return;
    send(question);
    setDraft("");
  };
  const startAgain = () => {
    reset();
    focusChat();
  };

  const last = exchanges.at(-1);
  const announcement =
    last &&
    { waiting: "Maria is typing…", done: `Maria: ${toPlainText(last.reply)}`, failed: last.error }[last.status];

  return (
    <motion.dialog
      ref={dialogRef}
      aria-labelledby={`${id}-name`}
      initial={motionEnabled ? fade.hidden : false}
      animate={fade.visible}
      exit={motionEnabled ? fade.hidden : undefined}
      transition={{ duration: duration.fast, ease: ease.out }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The browser can close a dialog by itself, for one with Android's back
      // button. Moving between box and sheet closes it too, but opens it again.
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      onClick={(event) => {
        if (isBox) return;
        const target = event.target as Element;
        // The dialog itself is only hit outside its contents, on the backdrop.
        if (target === dialogRef.current || target.closest('a[href^="/"]')) onClose();
      }}
      onKeyDown={(event) => {
        // The command palette can't open over a modal sheet.
        if (!isBox && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") event.stopPropagation();
      }}
      className={cn(
        "ph-no-capture fixed left-auto top-auto z-[70] m-0 max-w-none overflow-hidden border-white/15 bg-surface p-0 text-[0.9375rem] leading-relaxed text-fg shadow-2xl backdrop:bg-black/60",
        isBox
          ? "bottom-24 right-6 h-[min(38rem,calc(100dvh-11rem))] max-h-none w-96 rounded-2xl border"
          : "bottom-0 right-0 h-[85dvh] max-h-none w-full rounded-t-2xl border-t",
      )}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center border-b border-white/10 py-2.5 pl-4 pr-2">
          <MariaAvatar />
          <div className="ml-3 mr-auto whitespace-nowrap leading-tight">
            <h2 id={`${id}-name`} className="font-semibold">
              Maria
            </h2>
            <p className="text-fluid-xs text-muted">Ryan&apos;s personal assistant</p>
          </div>
          {exchanges.length > 0 && (
            <button
              type="button"
              onClick={startAgain}
              className="flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-fluid-sm text-muted transition-colors hover:bg-white/10 hover:text-fg"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              <span className="max-[374px]:sr-only">New chat</span>
            </button>
          )}
          <button
            type="button"
            aria-label="Close chat"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/10 hover:text-fg"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        {/* Focusable so a keyboard can scroll it. */}
        <div
          ref={logRef}
          tabIndex={0}
          role="region"
          aria-label="Conversation"
          onScroll={(event) => {
            const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
            isAtEnd.current = scrollHeight - scrollTop - clientHeight < 48;
          }}
          className="flex-1 overflow-y-auto overscroll-contain p-4 focus-visible:-outline-offset-2"
        >
          <ol className="space-y-3">
            <li>
              <Introduction />
            </li>
            {exchanges.map((exchange) => (
              <ExchangeMessages
                key={exchange.id}
                exchange={exchange}
                email={email}
                onRetry={() => send(exchange.question)}
              />
            ))}
          </ol>

          {exchanges.length === 0 && (
            <ul aria-label="Questions to start with" className="mt-4 flex flex-col items-center gap-2">
              {STARTERS.map((starter) => (
                <li key={starter}>
                  <button
                    type="button"
                    onClick={() => send(starter)}
                    className="min-h-11 rounded-full border border-accent/40 bg-accent/10 px-4 text-left text-fluid-sm transition-colors hover:border-accent hover:bg-accent/20 focus-visible:rounded-full"
                  >
                    {starter}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* The whole reply once it is finished. Announcing it as it streams would
            read it out in fragments. */}
        <p role="status" className="sr-only">
          {announcement}
        </p>

        <div className="border-t border-white/10 p-3">
          {isFull ? (
            <div className="flex items-center justify-between gap-4 pl-1">
              <p className="text-fluid-sm text-muted">This chat is full. Start a new one to keep asking.</p>
              <button
                type="button"
                onClick={startAgain}
                className="min-h-11 shrink-0 rounded-lg bg-accent px-4 text-fluid-sm font-medium text-bg transition-colors hover:bg-accent/90"
              >
                New chat
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendDraft();
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor={`${id}-question`} className="sr-only">
                Your question for Maria
              </label>
              <textarea
                ref={inputRef}
                id={`${id}-question`}
                rows={1}
                value={draft}
                placeholder="Ask about Ryan's work"
                aria-invalid={isTooLong || undefined}
                aria-describedby={`${id}-length`}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  // Enter also confirms a word in Chinese or Japanese input.
                  if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  sendDraft();
                }}
                // 16px at least, or iOS zooms the page when it gets focus.
                className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-base text-fg [field-sizing:content] placeholder:text-muted aria-[invalid]:border-red-400/70"
              />
              <button
                type="submit"
                aria-label="Send question"
                disabled={!canSend}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-bg transition-colors hover:bg-accent/90 disabled:bg-white/10 disabled:text-muted"
              >
                <ArrowUp aria-hidden="true" className="size-5" />
              </button>
            </form>
          )}

          <p id={`${id}-length`} className={cn("mt-2 px-1 text-fluid-xs text-red-300", !isTooLong && "hidden")}>
            {`${question.length} of ${MAX_MESSAGE_LENGTH} characters. Please shorten your question.`}
          </p>
          <p className="mt-2 px-1 text-fluid-xs text-muted">
            Maria is an AI and can be wrong. Chat messages go to Anthropic, who run the model. If she
            leaves Ryan a note for you, it is delivered the same way as the contact form.
          </p>
        </div>
      </div>
    </motion.dialog>
  );
}
