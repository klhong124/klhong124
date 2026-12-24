# Odometer: spec

If the project doesn't use React, keep the behaviour and details below and build it in the project's own stack.

Build a React component called Odometer that shows a number like a mechanical counter. When the value changes, every digit rolls vertically to its new digit on its own. It does not count through the numbers in between.

Props: to (the number), from (optional start value), duration (seconds per roll, default 1.2), delay (seconds before the rightmost digit starts, default 0), stagger (extra seconds per digit counted from the right, default 0.06), separator (thousands separator, default ","), format (optional function from number to display text), prefix, suffix, className.

What it looks like:
1. Format the number to text. By default use Intl.NumberFormat with the same number of decimal places as `to`, and grouping only when separator is not empty.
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
- Known trade-off: the strip is linear, so 9 to 0 rolls back through every digit instead of wrapping forward. Mention this in a code comment.
