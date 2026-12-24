"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export type BreadcrumbSibling = {
  label: string;
  href: string;
  current?: boolean;
};

type BreadcrumbTrailsProps = {
  /** Root first, current page last. */
  items: BreadcrumbItem[];
  /**
   * Pages beside a level. When set, each separator after the root becomes a
   * menu. Leave it unset for a plain trail.
   */
  siblings?: (
    item: BreadcrumbItem,
    index: number,
  ) => BreadcrumbSibling[] | Promise<BreadcrumbSibling[]>;
  /** Accessible name for the overflow button. */
  overflowLabel?: (hiddenCount: number) => string;
  className?: string;
};

const MORE_FALLBACK = 32;

const useIsoLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

function defaultOverflowLabel(count: number) {
  return `Show ${count} hidden ${count === 1 ? "level" : "levels"}`;
}

function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Which crumbs to fold, in order. `widths` include their separators, `more` is
 * the width of the overflow button. The parent and the current page never fold.
 * The second level goes first, then the next ones down, and the root last.
 */
export function fold(widths: number[], space: number, more = MORE_FALLBACK) {
  const n = widths.length;
  const order = n < 3 ? [] : [...widths.keys()].slice(1, n - 2).concat(0);
  const hidden: number[] = [];
  let need = widths.reduce((sum, width) => sum + width, 0);
  for (const index of order) {
    if (need <= space) break;
    need += (hidden.length ? 0 : more) - widths[index];
    hidden.push(index);
  }
  return hidden;
}

type MenuLink = { href: string; label: string; current?: boolean };
type OpenMenu = {
  key: string;
  links: MenuLink[];
  left: number;
  top: number;
};

/**
 * A trail that always keeps the parent and the current page in view. When the
 * row runs out of space, middle levels fold into a "…" menu, second level
 * first and the root last. Separators are drawn, so a screen reader never
 * hears a slash between names.
 */
export function BreadcrumbTrails({
  items,
  siblings,
  overflowLabel = defaultOverflowLabel,
  className = "",
}: BreadcrumbTrailsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rootClass = `bt-${uid}`;
  const navRef = useRef<HTMLElement>(null);
  const olRef = useRef<HTMLOListElement>(null);
  const moreRef = useRef<HTMLLIElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const widthsRef = useRef<number[]>([]);
  const moreWidthRef = useRef(MORE_FALLBACK);
  const hiddenRef = useRef<number[]>([]);
  const askedRef = useRef(0);
  const wasOpenRef = useRef(false);

  const [hidden, setHidden] = useState<number[]>([]);
  const [menu, setMenu] = useState<OpenMenu | null>(null);

  const itemKey = items.map((item) => `${item.label}\0${item.href ?? ""}`).join("\n");
  const siblingsOn = Boolean(siblings);

  const hideInDom = (next: number[]) => {
    const ol = olRef.current;
    const more = moreRef.current;
    if (!ol || !more) return;
    [...ol.querySelectorAll<HTMLElement>(":scope > [data-crumb]")].forEach((crumb, index) => {
      crumb.hidden = next.includes(index);
    });
    more.hidden = next.length === 0;
  };

  const closeMenu = (restoreFocus: boolean) => {
    const opener = openerRef.current;
    askedRef.current += 1;
    openerRef.current = null;
    if (menuRef.current?.matches(":popover-open")) menuRef.current.hidePopover();
    setMenu(null);
    if (restoreFocus) opener?.focus();
  };

  const rememberOpen = () => {
    wasOpenRef.current = Boolean(menuRef.current?.matches(":popover-open"));
  };

  const commitHidden = (next: number[]) => {
    hiddenRef.current = next;
    hideInDom(next);
    setHidden((current) => (String(current) === String(next) ? current : next));
    if (next.length === 0 && openerRef.current === moreButtonRef.current) closeMenu(false);
  };

  const applyFold = (space: number) => {
    commitHidden(fold(widthsRef.current, space, moreWidthRef.current));
  };

  const measure = () => {
    const nav = navRef.current;
    const ol = olRef.current;
    const more = moreRef.current;
    if (!nav || !ol || !more) return;

    const crumbs = [...ol.querySelectorAll<HTMLElement>(":scope > [data-crumb]")];
    crumbs.forEach((crumb) => {
      crumb.hidden = false;
    });
    more.hidden = false;
    ol.style.width = "max-content";
    widthsRef.current = crumbs.map((crumb) => crumb.getBoundingClientRect().width);
    moreWidthRef.current = more.getBoundingClientRect().width || MORE_FALLBACK;
    ol.style.width = "";
    applyFold(nav.clientWidth);
  };

  useIsoLayoutEffect(() => {
    measure();
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => applyFold(nav.clientWidth));
    observer.observe(nav);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
      observer.disconnect();
    };
    // Remeasure when the names or sibling buttons change; resize only redoes the sum.
  }, [itemKey, siblingsOn]);

  useIsoLayoutEffect(() => {
    const el = menuRef.current;
    if (!menu || !el) return;
    if (!el.matches(":popover-open")) el.showPopover();
    const width = el.offsetWidth;
    const rtl = navRef.current ? getComputedStyle(navRef.current).direction === "rtl" : false;
    const opener = openerRef.current?.getBoundingClientRect();
    if (!opener) return;
    const left = Math.max(
      8,
      Math.min(window.innerWidth - width - 8, rtl ? opener.right - width + 6 : opener.left - 6),
    );
    if (left !== menu.left) setMenu((current) => (current ? { ...current, left } : current));
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeMenu(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menu]);

  const placeMenu = (button: HTMLButtonElement, key: string, links: MenuLink[], keyboard: boolean) => {
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      if (menu) closeMenu(keyboard);
      else if (keyboard) openerRef.current?.focus();
      return;
    }
    if (menu?.key === key) {
      closeMenu(keyboard);
      return;
    }
    const rect = button.getBoundingClientRect();
    const width = 180;
    const rtl = navRef.current ? getComputedStyle(navRef.current).direction === "rtl" : false;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, rtl ? rect.right - width + 6 : rect.left - 6));
    askedRef.current += 1;
    openerRef.current = button;
    setMenu({ key, links, left, top: rect.bottom + 6 });
    if (keyboard) requestAnimationFrame(() => menuRef.current?.querySelector("a")?.focus());
  };

  const openOverflow = (event: MouseEvent<HTMLButtonElement>) => {
    const links = [...hiddenRef.current]
      .sort((a, b) => a - b)
      .map((index) => ({
        href: items[index]?.href ?? "#",
        label: items[index]?.label ?? "",
      }));
    placeMenu(event.currentTarget, "more", links, event.detail === 0);
  };

  const openSiblings = async (event: MouseEvent<HTMLButtonElement>, item: BreadcrumbItem, index: number) => {
    if (!siblings) return;
    const button = event.currentTarget;
    const keyboard = event.detail === 0;
    const key = `sib-${index}`;
    if (menu?.key === key) {
      closeMenu(keyboard);
      return;
    }
    const id = ++askedRef.current;
    const found = await siblings(item, index);
    if (id !== askedRef.current) return;
    placeMenu(button, key, found, keyboard);
  };

  const onMenuKey = (event: KeyboardEvent<HTMLUListElement>) => {
    const links = [...(menuRef.current?.querySelectorAll("a") ?? [])];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const to = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: links.length - 1 }[event.key];
    if (to === undefined || links.length === 0) return;
    event.preventDefault();
    links[(to + links.length) % links.length]?.focus();
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: item.href } : {}),
    })),
  };

  return (
    <nav ref={navRef} aria-label="Breadcrumb" className={`${rootClass} min-w-0 ${className}`}>
      <style>{`
        .${rootClass} { font-size: 14px; line-height: 20px; }
        .${rootClass} ol { display: flex; align-items: center; margin: 0; padding: 0; list-style: none; white-space: nowrap; }
        .${rootClass} li { display: flex; align-items: center; flex: none; }
        .${rootClass} li[hidden] { display: none; }
        .${rootClass} ol > li:last-child { flex: 0 1 auto; min-width: 4.5rem; }
        .${rootClass} ol > li:last-child [aria-current] { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        .${rootClass} ol > li + li:not(:has(.bt-step))::before,
        .${rootClass} .bt-step::before {
          content: ""; flex: none; width: 1px; height: 13px; margin: 0 5px;
          background: currentColor; opacity: .3; rotate: 18deg;
        }
        .${rootClass} li:first-child[hidden] + .bt-more::before { content: none !important; }
        .${rootClass} a, .${rootClass} [aria-current] { padding: 5px 6px; border-radius: 7px; }
        .${rootClass} a { color: rgb(var(--muted, 140 140 152)); text-decoration: none; }
        .${rootClass} [aria-current] { color: rgb(var(--fg, 242 242 245)); font-weight: 500; }
        .${rootClass} button {
          font: inherit; border: 0; background: none; color: rgb(var(--muted, 140 140 152));
          min-width: 28px; height: 30px; padding: 0 6px; border-radius: 7px; cursor: pointer;
        }
        .${rootClass} .bt-step { min-width: 24px; padding: 0; display: grid; place-items: center; }
        @media (hover: hover) {
          .${rootClass} :is(a, button):hover { background: rgb(255 255 255 / .06); color: rgb(var(--fg, 242 242 245)); }
        }
        .${rootClass} :is(a, button):focus-visible { outline: 2px solid rgb(var(--accent, 167 139 250)); outline-offset: -1px; }
        .${rootClass}-menu {
          position: fixed; inset: auto; z-index: 40; margin: 0; padding: 5px; list-style: none;
          border: 1px solid rgb(255 255 255 / .18); border-radius: 13px; min-width: 180px;
          background: rgb(24 24 32);
          box-shadow: 0 0 0 1px rgb(255 255 255 / .06), 0 18px 40px -12px rgb(0 0 0 / .75);
          transition: opacity 140ms, translate 180ms cubic-bezier(.3,.7,.2,1), display 140ms allow-discrete, overlay 140ms allow-discrete;
        }
        .${rootClass}-menu:not(:popover-open) { opacity: 0; }
        @starting-style { .${rootClass}-menu:popover-open { opacity: 0; translate: 0 -4px; } }
        .${rootClass}-menu a { display: block; padding: 8px 10px; border-radius: 8px; color: rgb(var(--fg, 242 242 245)); text-decoration: none; }
        .${rootClass}-menu a[aria-current] { font-weight: 500; }
        @media (pointer: coarse) {
          .${rootClass} a, .${rootClass} button, .${rootClass} [aria-current] {
            min-height: 44px; display: inline-flex; align-items: center;
          }
          .${rootClass}-menu a { min-height: 44px; display: flex; align-items: center; }
        }
        @media (prefers-reduced-motion: reduce) {
          .${rootClass}-menu { transition: none; }
        }
        @media (forced-colors: active) {
          .${rootClass}-menu { border: 1px solid; }
          .${rootClass} a { color: LinkText; }
        }
      `}</style>

      <ol ref={olRef}>
        {items.flatMap((item, index) => {
          const last = index === items.length - 1;
          const folded = hidden.includes(index);
          const crumb = (
            <li key={`crumb-${index}`} data-crumb="" hidden={folded}>
              {siblings && index > 0 ? (
                <button
                  type="button"
                  className="bt-step"
                  aria-label={`Pages beside ${item.label}`}
                  aria-expanded={menu?.key === `sib-${index}`}
                  aria-haspopup="true"
                  onPointerDown={rememberOpen}
                  onClick={(event) => openSiblings(event, item, index)}
                />
              ) : null}
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined}>{item.label}</span>
              ) : (
                <a href={item.href}>{item.label}</a>
              )}
            </li>
          );

          if (index !== 0) return [crumb];

          return [
            crumb,
            <li key="more" ref={moreRef} className="bt-more" hidden={hidden.length === 0}>
              <button
                ref={moreButtonRef}
                type="button"
                aria-expanded={menu?.key === "more"}
                aria-haspopup="true"
                aria-label={overflowLabel(hidden.length)}
                onPointerDown={rememberOpen}
                onClick={openOverflow}
              >
                …
              </button>
            </li>,
          ];
        })}
      </ol>

      <ul
        ref={menuRef}
        popover="auto"
        className={`${rootClass}-menu`}
        style={menu ? { left: menu.left, top: menu.top } : undefined}
        onKeyDown={onMenuKey}
        onToggle={(event) => {
          if (event.newState === "closed" && openerRef.current) closeMenu(false);
        }}
      >
        {(menu?.links ?? []).map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <a href={link.href} aria-current={link.current ? "page" : undefined}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jsonLd) }} />
    </nav>
  );
}
