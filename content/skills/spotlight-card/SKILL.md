---
name: spotlight-card
description: Use when cards should light up under the cursor, with a soft glow inside and a border that brightens nearest the pointer. Fits dark feature grids, pricing cards and dashboards.
license: MIT
---

# Spotlight Card

A dark card with a soft glow that follows the pointer and a border that lights up nearest to it. [Demo](https://ryankwan.dev/showcase/spotlight-card)

## Add it

1. **React with Tailwind CSS:** copy [assets/spotlight-card.tsx](assets/spotlight-card.tsx) into the project's components folder. It needs only `react`.
2. **Any other stack:** build it from [references/spec.md](references/spec.md).
3. The panel is near-black (`bg-neutral-950`) with `p-6` padding. `className` styles the outer frame only, so change the panel in your copy when the project has its own card colour or padding.

```tsx
<div className="grid gap-4 sm:grid-cols-2">
  <SpotlightCard color="#a78bfa">
    <h3 className="font-medium text-white">Title</h3>
    <p className="mt-2 text-sm text-white/60">Body</p>
  </SpotlightCard>
</div>
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `color` | `"#a78bfa"` | Colour of the light |
| `glowOpacity` | `0.14` | Strength of the glow inside, from 0 to 1 |
| `size` | `220` | Radius of the border light, in pixels |
| `className` | `""` | Added to the outer frame, for example `h-full` |

## Check

- Text stays readable at the brightest point of the glow.
- A card with a link or button in it also lights up when that gets keyboard focus.
- With reduced motion turned on, the light appears without a fade.
