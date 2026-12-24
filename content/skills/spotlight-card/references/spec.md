# Spotlight Card: spec

If the project doesn't use React, keep the behaviour and details below and build it in the project's own stack.

Build a React component called SpotlightCard: a dark card with a soft glow that follows the pointer inside it and a border that lights up nearest the cursor.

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
- Use only React and CSS.
