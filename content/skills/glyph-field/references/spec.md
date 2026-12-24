# Glyph Field: spec

If the project doesn't use React, keep the behaviour and details below and build it in the project's own stack.

Build a React component called GlyphField that fills its container with a <canvas> showing a grid of random monospace glyphs (A to Z, 0 to 9 and a few symbols), one per cell.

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
- Use only React. No animation libraries.
