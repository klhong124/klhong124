import { CopyButton } from "@/components/ui/copy-button";
import { setupScript } from "@/data/skills";
import { cn } from "@/utils/cn";

/** The environment setup snippet, with the same copy control as the install box. */
export function SetupScript({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-white/10 bg-surface/60", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-white/10 py-1.5 pl-4 pr-1.5 text-fluid-sm">
        <p className="font-medium text-fg">Setup script</p>
        <CopyButton text={setupScript} label="Copy" className="border-0 text-fluid-sm" />
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-sm leading-relaxed text-fg/90 lg:whitespace-pre lg:break-normal">
        <code>{setupScript}</code>
      </pre>
    </div>
  );
}
