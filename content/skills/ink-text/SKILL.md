---
name: ink-text
description: Use when a short word or headline should be outlined text that visitors paint with the cursor, leaving gradient ink that fades. Also for requests like hover-fill, paint-on or reveal text effects.
license: MIT
---

# Ink Text

An outlined word that visitors paint with the cursor. Each stroke leaves gradient ink that fades. [Demo](https://ryankwan.dev/showcase/ink-text)

## Add it

1. **React with Tailwind CSS:** copy [assets/ink-text.tsx](assets/ink-text.tsx) into the project's components folder without changing it. It needs only `react`.
2. **Any other stack:** build it from [references/spec.md](references/spec.md).
3. Set the typeface with a font class in `className`; the text inherits it.

```tsx
<h1>
  <InkText text="INK" colors={["#c4b5fd", "#a78bfa", "#38bdf8"]} className="max-w-xl font-display" />
</h1>
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `text` | `"INK"` | The word |
| `colors` | violet to blue | Gradient stops, left to right |
| `outline` | white at 35% | Outline colour. Set a dark one on a light page, or the word can't be seen |
| `brush` | `16` | Brush radius, in viewBox units |
| `fade` | `1000` | Milliseconds for a stroke to fade |
| `fontSize` | `72` | In viewBox units |
| `viewBox` | `"0 0 300 100"` | Widen it for longer words, for example `"0 0 600 100"`, or the ends get cut off |
| `className` | `""` | Added to the SVG |

## Check

- The whole word fits, with no letters cut off at either end.
- The outline is visible before anyone paints it.
- With reduced motion turned on, the word shows filled and doesn't move.
