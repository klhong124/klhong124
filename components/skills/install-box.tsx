"use client";

import { useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import type { Install } from "@/data/skills";
import { cn } from "@/utils/cn";

const MODES = [
  { mode: "command", label: "Command" },
  { mode: "prompt", label: "Prompt" },
] as const satisfies ReadonlyArray<{ mode: keyof Install; label: string }>;

/** Two ways to install: a command for a terminal, or the same request in words for an AI agent. */
export function InstallBox({ install, className }: { install: Install; className?: string }) {
  const [mode, setMode] = useState<keyof Install>("command");

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-white/10 bg-surface/60", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-white/10 p-1.5 text-fluid-sm">
        <div role="group" aria-label="Install with" className="flex gap-1">
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={mode === option.mode}
              onClick={() => setMode(option.mode)}
              className={cn(
                "min-h-11 rounded-lg px-4 transition-colors",
                mode === option.mode ? "bg-white/10 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {/* A new button per mode, so "Copied" never carries over to text that wasn't. */}
        <CopyButton key={mode} text={install[mode]} label="Copy" className="border-0 text-fluid-sm" />
      </div>
      <pre className="whitespace-pre-wrap break-words p-4 font-mono text-sm leading-relaxed text-fg/90">
        {mode === "command" && (
          <span aria-hidden="true" className="select-none text-muted">
            ${" "}
          </span>
        )}
        <code>{install[mode]}</code>
      </pre>
    </div>
  );
}
