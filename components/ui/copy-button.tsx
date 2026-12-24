"use client";

import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

/** Copies `text`. The label is "Copy", or "Copy" and what it copies, which the confirmation repeats. */
export function CopyButton({ text, label, className }: { text: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard access can be refused (permissions, insecure origin). The
      // text is still on screen, so selecting it by hand works.
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className={cn(
          "min-h-11 rounded-lg border border-white/15 px-4 text-fluid-sm text-fg transition-colors hover:border-white/40 hover:bg-white/5",
          className,
        )}
      >
        {copied ? "Copied" : label}
      </button>
      <span role="status" className="sr-only">
        {copied ? `Copied ${label.replace(/^Copy ?/, "")} to clipboard` : ""}
      </span>
    </>
  );
}
