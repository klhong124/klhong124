export type ShowcaseItem = {
  slug: string;
  title: string;
  /** One line, shown under the title. */
  summary: string;
  /** npm packages the copied file needs. Checked against its imports by the test. */
  deps: string[];
  /** A code-free spec a visitor can paste into an AI agent to rebuild it in their own stack. */
  prompt: string;
  /** Set when the item is based on someone else's work. Its source file then opens with their licence. */
  credit?: { work: string; author: string; licence: string; url: string };
};

/**
 * The showcase library. Order here is the order of the list; the first item is
 * where `/showcase` lands.
 *
 * Each item's source lives at `components/showcase/items/<slug>.tsx` and is
 * self-contained (no `@/` imports), so "Copy code" hands over one file that
 * works on its own. Its live preview and props panel live in
 * `components/showcase/demos.tsx`, because they render in the browser. The
 * registry test keeps all three in step.
 */
export const showcaseItems: ShowcaseItem[] = [
  {
    slug: "glyph-field",
    title: "Glyph Field",
    summary: "A flickering field of glyphs that decodes a hidden logo or word around your cursor.",
    deps: ["react"],
    prompt: `Build a React component called GlyphField that fills its container with a <canvas> showing a grid of random monospace glyphs (A to Z, 0 to 9 and a few symbols), one per cell.

Props: path (SVG path data for a shape such as a logo), pathViewBox (the path's "minX minY width height"), word (default "PIXEL", used when there is no path), color (decoded glyph colour), noiseColor (background glyph colour, hex), cellSize (default 16px), radius (default 140px), className.

Behaviour:
1. Hide the shape in the grid. Rasterise it onto an offscreen canvas at grid resolution (one pixel per cell) and mark every cell whose pixel alpha is over 50% as part of the shape. For a path, scale it to fit about 85% of the grid width and 80% of its height, centre it, and fill it with new Path2D(path). For a word, draw it centred in a heavy sans-serif at about 75% of the grid height, capped at 85% of the width.
2. Give every cell a heat value from 0 to 1. Each frame, cells within radius of the pointer move toward a heat of (1 - distance / radius). Heat rises fast (30% of the gap per frame) and decays slowly (3% per frame), so the reveal lingers behind the cursor.
3. Draw shape cells in color at opacity equal to their heat, and dim the noise by up to 90% as heat rises, so the shape surfaces out of the field near the cursor.
4. Cells with heat below 0.5 swap to a random glyph with a 2% chance per frame. Decoded cells hold still.
5. On pointer down, and once from the centre on mount, send out an expanding ring (6px per frame) that sets heat to 1 for every cell it crosses.

Engineering:
- Scale the canvas for devicePixelRatio and rebuild the grid with a ResizeObserver.
- Read color, noiseColor and radius from a ref each frame, so changing them restyles the running field instead of rebuilding the grid.
- Pause the animation loop with an IntersectionObserver while the canvas is offscreen.
- Clean up every listener, observer and animation frame on unmount.
- Respect prefers-reduced-motion: draw one static frame with the shape fully revealed and start no loop.
- Give the canvas role="img" and an aria-label that describes the hidden logo or word.
- Use only React. No animation libraries.`,
  },
  {
    slug: "ink-text",
    title: "Ink Text",
    summary: "Outlined type you paint with the cursor, leaving gradient ink that fades as you go.",
    deps: ["react"],
    prompt: `Build a React component called InkText: an inline SVG word drawn as an outline that the visitor paints with their cursor.

Props: text (default "INK"), colors (gradient stops, default three cool violets and blues), outline (outline colour), brush (brush radius in viewBox units, default 16), fade (milliseconds for a stroke to fade, default 1000), fontSize (in viewBox units, default 72), viewBox (default "0 0 300 100"), className.

Rendering:
1. Render the text twice, centred, at a large heavy weight. The first copy is the outline: transparent fill with a thin stroke in the outline colour. The second copy is filled with a horizontal linear gradient built from colors, and masked.
2. The mask holds one circle per "dab" of ink. Each circle uses a radial gradient from white to transparent, so the ink has soft edges, and its opacity equals the dab's remaining life.

Painting:
3. On pointer move, convert the pointer from screen pixels to viewBox units with the SVG's getScreenCTM().inverse(), then add a dab there. Skip a dab if it would land within 30% of the brush radius of the previous one, and keep at most about 80 dabs.
4. While any dabs exist, run a requestAnimationFrame loop that lowers each dab's life by elapsed / fade and removes dead ones. Stop the loop when the page is clean.

Details:
- Draw the outline in on mount with a CSS stroke-dashoffset keyframe animation (about 2.4s), defined in a <style> tag inside the SVG, so it works before hydration.
- Generate unique ids for the gradient and mask with useId, because SVG ids are global to the document.
- Respect prefers-reduced-motion: no painting, no draw-in, and the gradient fill shown in full.
- Give the SVG role="img" and an aria-label of the text, and hide the duplicate copy from assistive tech.
- Use only React. No animation libraries.`,
  },
  {
    slug: "magnetic-button",
    title: "Magnetic Button",
    summary: "A pill that leans toward the cursor on a spring, with a label that travels further for depth.",
    deps: ["react", "motion"],
    prompt: `Build a React component called MagneticButton: a rounded pill button that leans toward the mouse cursor on a spring.

Props: children, href (render an <a> when set, otherwise a <button type="button">), strength (default 0.3, the fraction of the cursor's offset the pill follows), field (default 16, pixels of magnetic padding around the button), className.

Behaviour:
1. Wrap the pill in a static inline-block span padded by field pixels. That span is the magnetic field, so the pull starts just before the cursor reaches the button. Listen for pointer move and pointer leave on it. field={0} keeps the button at its natural size, for tight spots like a header.
2. On pointer move, measure the wrapper (not the moving pill, to avoid feedback) and take the cursor's offset from its centre. Move the pill by offset * strength.
3. Move the label inside the pill by a further offset * strength * 0.6, so the label travels further than the pill and reads as depth.
4. On pointer leave, spring everything back to zero.
5. Only react to mouse pointers, so touch taps do not make the button jump.

Details:
- Use the motion library (motion/react): useSpring for the four values (pill x and y, label x and y) with a soft spring around stiffness 170, damping 15, mass 0.5, and motion.a / motion.button / motion.span for the elements.
- Respect prefers-reduced-motion with motion's useReducedMotion: no movement at all.
- Keep a 44px minimum height for touch targets, a subtle translucent background and border, and a hover state that brightens both.
- Split the classes in two: layout that always applies (inline-flex, centring, min height, text size, colour transition), and the look (radius, border, background, padding, text colour). className replaces the look instead of being appended, so an override never fights a built-in class.
- The label should not capture pointer events.`,
  },
  {
    slug: "spotlight-card",
    title: "Spotlight Card",
    summary: "A card that follows its own pointer, with a soft inner glow and a border that lights up nearest the cursor.",
    deps: ["react"],
    prompt: `Build a React component called SpotlightCard: a dark card with a soft glow that follows the pointer inside it and a border that lights up nearest the cursor.

Props: children, color (light colour, hex, default a soft violet), glowOpacity (inner glow strength from 0 to 1, default 0.14), size (border light radius in px, default 220), className.

Structure:
1. An outer wrapper with a 1px padding, a faint translucent background and a 16px radius. That 1px gap around the inner panel is the border.
2. Inside the wrapper, behind the panel, an absolutely positioned layer filling the wrapper with a radial gradient of color (size px) centred on the pointer. This is the light that shows through the 1px gap.
3. The inner panel: solid near-black background, radius of 16px minus 1px, overflow hidden, padded. Inside it, a second absolutely positioned radial gradient (size * 1.5 px) centred on the pointer, coloured with color-mix(in srgb, color glowOpacity%, transparent), and then the children on top.

Behaviour:
4. On pointer move, write the pointer position relative to the card into two CSS custom properties (--x and --y) on the wrapper element. Do not use React state, so tracking never re-renders. Both gradients read the position with "at var(--x) var(--y)". Default both variables to 50%.
5. Both light layers are invisible at rest and fade in on hover and on focus-within, using CSS only (for example Tailwind group-hover and group-focus-within).

Details:
- Only animate opacity, and only when the visitor has not asked for reduced motion.
- Light layers are aria-hidden and ignore pointer events.
- Each card tracks its own pointer. No global mouse listeners or context.
- Use only React and CSS.`,
  },
  {
    slug: "toast-stack",
    title: "Toast Stack",
    summary: "Notifications that stack behind the newest, pause while you read them, and offer Undo instead of a confirmation.",
    deps: ["react"],
    credit: {
      work: "the toast-stack skill",
      author: "Batuhan Karasakal",
      licence: "MIT",
      url: "https://github.com/batuhankarasakal/Skills/tree/d8a6fce388d52d30c88a4e5844d225111c826bb8/skills/toast-stack",
    },
    prompt: `Build a React component called Toaster, plus an imperative API (toast, toast.success, toast.error, toast.loading, promise, undoable, dismiss) for notifications that stack, pause while they are read, and change in place.

Mount <Toaster /> once. It creates the stack on the client. Call the functions from event handlers. Optional props: position ("bottom-right" by default, also bottom-left, bottom-center, top-right, top-left, top-center), max (default 3), contained (pin the stack to a parent instead of the viewport).

The stack:
1. The stack is position:fixed (or absolute when contained) and out of the document flow, so the page never shifts. A new toast slides in from the stack's edge, a full height past its place, and fades in over 440ms on a critically damped spring (no overshoot). Older toasts step back: each one behind is lined up on the front toast's far edge, 14px further out and 5% smaller, its text faded out, and anything taller than the front clipped to the front's height. At most 3 show; a fourth waits, hidden and inert, and comes back as the front ones leave.
2. Hovering or focusing the stack fans it out into a list, newest nearest the edge, 10px apart, full size, all text visible. The gaps belong to the hit area, so moving across them never folds it. Leaving folds it back. On touch, a tap fans it out and a tap elsewhere folds it.
3. When a toast leaves, the front one slides back toward its edge (60% of its height), shrinks to 0.97 and fades over 260ms. One behind it fades where it is. The rest close the gap on the same spring.

Time:
4. Duration comes from the text: 1.8s + 55ms per character of title and description, never under 4s, never over 10s. Errors and warnings last half again, up to 15s. Anything with an action lasts at least 6s. An error with an action, and a loading toast, stay until they are dealt with.
5. Only the front toast's clock runs. It pauses on hover, on focus anywhere in the stack, on a tap, and while the tab is hidden. Back from a pause, at least 1s remains.

Change in place:
6. promise(work, { loading, success, error }) shows one toast. When the work settles, the same toast morphs: the old content leaves (140ms) before the new arrives (240ms after 120ms), the spinner turns into a coloured disc and the glyph draws itself, and the height follows on the stack's spring. A result faster than 600ms still shows loading first.
7. The same toast again does not add a second one. A ×2 badge grows in, then the number rolls to ×3, the clock restarts, and the toast comes to the front.
8. undoable(message, { undo, commit }) performs the action at once and shows an Undo toast with a countdown ring that drains. Undo, or Cmd/Ctrl+Z when the user is not typing in a field, restores it and the toast becomes "Restored" for 2.4s. If the toast leaves without Undo (time, swipe, close, or the page being left), commit runs. Undo lasts at least 6s. Merging is off for undo toasts.

Dismiss and motion:
9. Swipe toward the stack's edge to dismiss: right for right-hand stacks, left for left, down for bottom-center, up for top-center. Past 35% of the toast (80px at most), or a flick, dismisses it. The other way gives at most 24px, like a rubber band.
10. Under prefers-reduced-motion, toasts fade in place in 150ms: nothing slides, scales, fans out or grows. Check matchMedia before any element.animate() call. The spinner and the countdown ring still turn.

Accessibility:
11. Two live regions exist from the start: role="status" (aria-live polite) for success, info and loading; role="alert" (aria-live assertive) for errors and warnings. Write into them about 120ms after they exist. Announce the text, with the count for repeats.
12. Never move focus to a toast when it appears. F8 focuses the newest toast and fans the stack out; Tab reaches its action; Escape returns focus to where it was. A toast that closes while focused hands focus to the next toast, or back, never to the body. Toasts beyond the third, and leaving toasts, are inert and aria-hidden.
13. Severity has a colour and a glyph. Colour is never the only cue. A toast has a short title, an optional description, and at most one action named with a verb.

Use React for mounting and cleanup. Drive the stack with DOM measurement, CSS transitions and the Web Animations API. No toast library.`,
  },
  {
    slug: "odometer",
    title: "Odometer",
    summary: "A mechanical-counter number: when the value changes, each digit rolls on its own to its new value.",
    deps: ["react", "motion"],
    prompt: `Build a React component called Odometer that shows a number like a mechanical counter. When the value changes, every digit rolls vertically to its new digit on its own. It does not count through the numbers in between.

Props: to (the number), from (optional start value), duration (seconds per roll, default 1.2), delay (seconds before the rightmost digit starts, default 0), stagger (extra seconds per digit counted from the right, default 0.06), separator (thousands separator, default ","), format (optional function from number to display text), prefix, suffix, className.

What it looks like:
1. Format the number to text. By default use Intl.NumberFormat with the same number of decimal places as \`to\`, and grouping only when separator is not empty.
2. Split the text into characters. Symbols and separators render as plain, still text. Each digit renders as its own column.
3. A column is a one-line window over a vertical strip of the digits 0 to 9. To show digit n, move the strip with translateY(-n * 10%), since each digit is 10% of the strip's height. Animate it with a CSS transition on transform (an ease-out curve such as cubic-bezier(0.22, 1, 0.36, 1)), so no JavaScript runs per frame.
4. The rightmost digit starts first, and each digit to its left starts stagger seconds later, so the change ripples right to left.
5. Let each window reach about 0.15em above and below its line, pulled back with an equal negative margin so the line does not grow, and fade that band with a top-to-bottom mask-image gradient. Give every strip item the same 0.15em vertical padding, so each item is exactly one window tall: at rest the neighbouring digits sit just outside the window and nothing peeks into the fade band. Digits fade softly as they pass the edges, and a digit at rest is never dimmed.

Layout details:
- Use tabular-nums so digits never change width mid-roll.
- Keep an invisible copy of the digit in flow so the column takes its width, height and text baseline, and lines up with the symbols around it.
- Clip the strip with clip-path: inset(0), not overflow: hidden, because overflow moves an inline-block's baseline.
- Key each column by its position from the right, so units stay over units when the figure gains or loses a digit. A column that did not exist before appears at its digit without rolling.

Modes and accessibility:
- Without from, the first render shows the value as it is and only later changes roll.
- With from, hold at from until about 10% of the element scrolls into view (motion's useInView, once), then roll to the value.
- Under reduced motion (motion's useReducedMotion), set the transition to none so the value just changes.
- Hide the rolling digits from assistive tech and add a visually hidden copy of the final formatted value, so screen readers never hear a half-rolled number.
      - Known trade-off: the strip is linear, so 9 to 0 rolls back through every digit instead of wrapping forward. Mention this in a code comment.`,
  },
  {
    slug: "breadcrumb-trails",
    title: "Breadcrumb Trails",
    summary: "A trail that always keeps the parent in view, and folds the middle into a menu when space runs out.",
    deps: ["react"],
    prompt: `Build a React component called BreadcrumbTrails that shows where a page sits in a hierarchy. It is the place in the structure, not the pages someone visited.

Props: items (array of { label, href }, root first and current page last), siblings (optional async function from item and index to [{ label, href, current }]), overflowLabel (optional function from hidden count to the overflow button's accessible name), className.

What it looks like:
1. Render a <nav aria-label="Breadcrumb"> around an ordered list. Ancestors are links. The current page is a <span aria-current="page">, not a link.
2. Draw each separator as a thin rotated line in CSS. Do not put "/", "›" or similar characters in the markup, so a screen reader never hears them.
3. Links and buttons are 30px tall with a mouse and 44px with a finger. Hover lightens the background. Focus rings stay visible.

Folding:
4. Measure each crumb's width once when the trail is built and again after fonts load. Watch the nav with a ResizeObserver; resizing only redoes the fold sum from those cached widths.
5. Always keep the parent and the current page. When the row is too wide, fold the second level first, then the next ones down, and the root last. Folded levels go into a "…" button whose accessible name is "Show N hidden level(s)".
6. If everything that can fold has folded and the current name is still too long, ellipsis that name. Never scroll the trail sideways.
7. A trail of two levels never folds: the parent stays a link.

Menus:
8. The overflow menu opens under the "…" in 180ms. Enter or click opens it, arrow keys move through the hidden links, Escape closes it and returns focus to the button.
9. When siblings is set, each separator after the root becomes a button named "Pages beside {level}" and opens the pages beside that level in the same kind of menu. Leave plain separators when siblings is omitted.
10. Only one menu is open at a time. A second press on the same button closes it.

Details:
- Place the trail above the page heading.
- Include a BreadcrumbList JSON-LD block with every level, including folded ones.
- Respect prefers-reduced-motion: menus appear with no transition.
- Without JavaScript the whole trail is still there and every link works.
- Use only React. No animation libraries.`,
  },
];

export const getShowcaseItem = (slug: string) => showcaseItems.find((item) => item.slug === slug);

/** Just what the list needs, so the prompts stay out of the client bundle. */
export const showcaseLinks = showcaseItems.map(({ slug, title }) => ({ slug, title }));
