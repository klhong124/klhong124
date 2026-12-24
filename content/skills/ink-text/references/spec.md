# Ink Text: spec

If the project doesn't use React, keep the behaviour and details below and build it in the project's own stack.

Build a React component called InkText: an inline SVG word drawn as an outline that the visitor paints with their cursor.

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
- Use only React. No animation libraries.
