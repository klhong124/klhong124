---
name: glyph-field
description: "Use when a hero, header, empty state or 404 page needs an interactive background: a canvas field of flickering characters that reveals a hidden word or logo around the cursor. Also for requests like Matrix text, ASCII or decode effects."
license: MIT
---

# Glyph Field

A field of flickering characters that hides a word or a logo. It surfaces around the cursor, and a click sends out a ripple that reveals everything it crosses. [Demo](https://ryankwan.dev/showcase/glyph-field)

## Add it

1. **React with Tailwind CSS:** copy [assets/glyph-field.tsx](assets/glyph-field.tsx) into the project's components folder without changing it. It needs only `react`.
2. **Any other stack:** build it from [references/spec.md](references/spec.md).
3. Put it in a container that has a height and a dark background. The canvas fills its container and is transparent, so without a height it doesn't show.

```tsx
<div className="h-96 w-full overflow-hidden rounded-xl bg-black">
  <GlyphField word="HELLO" cellSize={12} radius={160} />
</div>
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `word` | `"PIXEL"` | The hidden word. 3 to 6 letters read best |
| `path` | none | SVG path data for a logo. Wins over `word` |
| `pathViewBox` | `"0 0 100 100"` | The path's viewBox. Crop it tight to the shape, or the logo comes out small |
| `color` | `"#a78bfa"` | Revealed characters |
| `noiseColor` | `"#3a3a40"` | Background characters |
| `cellSize` | `16` | Grid size in pixels. Smaller is sharper and draws more characters per frame |
| `radius` | `140` | How far from the cursor the reveal starts, in pixels |
| `className` | `""` | Added to the canvas |

## Check

- The word or logo is readable when the cursor crosses it. If it isn't, use a smaller `cellSize`, a taller container or a shorter word.
- Text placed over the field still has enough contrast.
- With reduced motion turned on, one still frame shows the whole shape.
