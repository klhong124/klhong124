---
name: magnetic-button
description: Use when a button or link should lean toward the cursor on a spring (a magnetic button), such as a hero call to action or a header link.
license: MIT
---

# Magnetic Button

A pill that leans toward the cursor on a spring. Its label travels a little further than the pill, which gives it depth. [Demo](https://ryankwan.dev/showcase/magnetic-button)

## Add it

1. **React with Tailwind CSS:** copy [assets/magnetic-button.tsx](assets/magnetic-button.tsx) into the project's components folder. It needs `react` and `motion`; install `motion` if it's missing.
2. **Any other stack:** build it from [references/spec.md](references/spec.md).
3. With `href` it's a link. Without it, it's a plain button with no `onClick`, `disabled` or submit type. Add the props the project needs to your copy and pass them to `motion.button`.

```tsx
<MagneticButton href="/contact">Get in touch</MagneticButton>
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `href` | none | Renders a link instead of a button |
| `strength` | `0.3` | How far the pill follows, as a share of the cursor's offset |
| `field` | `16` | How far around the button the pull starts, in pixels. It takes up space in the layout, so use `0` in tight spots such as a header |
| `className` | the default look | Replaces the whole look (radius, border, background, padding, colour), so pass a complete set of classes |

The default look is white on translucent white, made for a dark page. On a light page, pass a `className`.

## Check

- The button works with the keyboard and shows a focus ring.
- It leans only for a mouse. A tap on a touch screen doesn't move it.
- With reduced motion turned on, it stays still.
