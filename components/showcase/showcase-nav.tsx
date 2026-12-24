"use client";

import { useId, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, X } from "lucide-react";
import { cn } from "@/utils/cn";

type ShowcaseNavProps = {
  /** Names of the skills to list. The whole library is one link further. */
  skills: readonly string[];
  items: ReadonlyArray<{ slug: string; title: string }>;
};

type NavListProps = {
  title: string;
  links: ReadonlyArray<{ href: string; label: ReactNode }>;
  onNavigate?: () => void;
};

function NavList({ title, links, onNavigate }: NavListProps) {
  const pathname = usePathname();
  const titleId = useId();

  return (
    <div>
      <p id={titleId} className="flex min-h-11 items-center text-sm uppercase tracking-[0.14em] text-muted">
        {title}
      </p>
      <ul aria-labelledby={titleId} className="mt-1 flex flex-col gap-1">
        {links.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg border px-3 text-fluid-sm transition-colors",
                  active
                    ? "border-accent/40 bg-accent/10 text-fg"
                    : "border-transparent text-muted hover:bg-white/5 hover:text-fg",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Skills above the library, the same in the sidebar and the drawer. */
function NavLists({ skills, items, onNavigate }: ShowcaseNavProps & { onNavigate?: () => void }) {
  const allSkills = (
    <>
      All skills
      <span aria-hidden="true" className="ml-1.5">
        &rarr;
      </span>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <NavList
        title="Skills"
        links={[
          ...skills.map((name) => ({ href: `/skills/${name}`, label: `/${name}` })),
          { href: "/skills", label: allSkills },
        ]}
        onNavigate={onNavigate}
      />
      <NavList
        title="Library"
        links={items.map(({ slug, title }) => ({ href: `/showcase/${slug}`, label: title }))}
        onNavigate={onNavigate}
      />
    </div>
  );
}

/**
 * Both lists as a sticky sidebar, from `md` up. Below that, `ShowcaseDrawer`
 * takes over. On a short screen the sidebar scrolls on its own; the padding
 * leaves room for focus rings, which the scroll area would cut off.
 */
export function ShowcaseNav(props: ShowcaseNavProps) {
  return (
    <nav
      aria-label="Showcase"
      className="hidden md:sticky md:top-20 md:-m-2 md:block md:max-h-[calc(100dvh-5rem)] md:self-start md:overflow-y-auto md:p-2"
    >
      <NavLists {...props} />
    </nav>
  );
}

/**
 * Below `md`: a "<" button that opens the same lists in a drawer from the left.
 *
 * A native modal <dialog> brings the focus trap, Escape to close, an inert page
 * behind it and focus restored on close, with no code of our own. A click on
 * the backdrop lands on the dialog element itself, which is how it closes.
 */
export function ShowcaseDrawer(props: ShowcaseNavProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Open the Showcase menu"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-fg transition-colors hover:border-white/40 md:hidden"
      >
        <ChevronLeft aria-hidden="true" className="size-5" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Showcase"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        // Slide in and out: see .showcase-drawer in styles/globals.scss.
        className="showcase-drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-white/10 bg-surface p-0 text-fg"
      >
        {/* Fills the drawer, so only the backdrop counts as a click outside, and grows when the lists are longer. */}
        <nav aria-label="Showcase" className="relative min-h-full p-4">
          <button
            type="button"
            aria-label="Close the Showcase menu"
            onClick={close}
            className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:text-fg"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
          <NavLists {...props} onNavigate={close} />
        </nav>
      </dialog>
    </>
  );
}
