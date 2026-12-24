import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

/**
 * A small flag in the top right corner of the home page, flying from the edge of
 * the screen. The header sits below the hero there, so this is the way to the
 * skills before anyone scrolls.
 *
 * The notch is cut from the inner span: cutting the link itself would cut its
 * focus ring too. The span is longer than the link, so it can slide out on hover.
 */
export function SkillsFlag() {
  return (
    <Link href="/skills" className="group absolute right-0 top-6 z-40 overflow-hidden rounded-l-sm pl-2 md:top-8">
      <span className="-mr-2 flex min-h-11 items-center gap-2 bg-accent pl-8 pr-7 text-fluid-sm font-semibold text-bg transition-transform duration-300 [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,0.875rem_50%)] group-hover:-translate-x-2">
        Open source skills
        <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </span>
    </Link>
  );
}
