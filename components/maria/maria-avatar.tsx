import { cn } from "@/utils/cn";

/** Maria's initial. Decorative: her name is always next to it. */
export function MariaAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-soft to-accent-strong font-display text-base font-semibold text-bg",
        className,
      )}
    >
      M
    </span>
  );
}
