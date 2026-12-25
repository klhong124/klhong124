"use client";

import { useRef, useState } from "react";
import { askMaria } from "@/lib/maria/ask";
import { MAX_QUESTIONS } from "@/lib/maria/limits";

/** One question and what became of it. */
export type Exchange = {
  id: number;
  question: string;
  /** As much of Maria's reply as has arrived. */
  reply: string;
  status: "waiting" | "done" | "failed";
  /** Why it failed, in words for the visitor. */
  error?: string;
};

/**
 * One visitor's chat with Maria. It lives in memory only, so it survives moving
 * between pages and closing the panel, and a reload forgets it.
 */
export function useMariaChat() {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [draft, setDraft] = useState("");
  const request = useRef<AbortController | null>(null);
  const nextId = useRef(0);

  const answered = exchanges.filter(({ status }) => status === "done");

  const ask = async (question: string) => {
    const id = nextId.current++;
    const controller = new AbortController();
    request.current = controller;

    // The next question replaces a failed one, so "Try again" is asking it again.
    setExchanges([...answered, { id, question, reply: "", status: "waiting" }]);
    const update = (changes: Partial<Exchange>) => {
      if (controller.signal.aborted) return;
      setExchanges((all) => all.map((exchange) => (exchange.id === id ? { ...exchange, ...changes } : exchange)));
    };

    try {
      const history = answered.flatMap((exchange) => [
        { role: "user" as const, content: exchange.question },
        { role: "assistant" as const, content: exchange.reply },
      ]);
      const reply = await askMaria([...history, { role: "user", content: question }], {
        signal: controller.signal,
        onText: (text) => update({ reply: text }),
      });
      update({ reply, status: "done" });
    } catch (error) {
      update({ status: "failed", error: (error as Error).message });
    }
  };

  const reset = () => {
    request.current?.abort();
    setExchanges([]);
    setDraft("");
  };

  return {
    exchanges,
    draft,
    setDraft,
    ask,
    reset,
    isWaiting: exchanges.at(-1)?.status === "waiting",
    isFull: answered.length >= MAX_QUESTIONS,
  };
}

export type MariaChatState = ReturnType<typeof useMariaChat>;
