---
name: odometer
description: "Use when a number should roll digit by digit to its value, like a mechanical counter: stats that appear on scroll, prices, totals, KPIs, scores or any figure that changes live. Also for count-up or animated number requests."
license: MIT
---

# Odometer

A number whose digits each roll to their new value. It doesn't count through the numbers in between. [Demo](https://ryankwan.dev/showcase/odometer)

## Add it

1. **React with Tailwind CSS:** copy [assets/odometer.tsx](assets/odometer.tsx) into the project's components folder without changing it. It needs `react` and `motion`; install `motion` if it's missing.
2. **Any other stack:** build it from [references/spec.md](references/spec.md). The copied file isn't enough without Tailwind: its `sr-only` text would show as a second number.
3. Decide how it starts. With `from`, it waits until it scrolls into view and rolls once. Without `from`, it shows the value and rolls only on later changes.
4. Pick a `from` that makes every digit roll: as many digits as `to`, each one different, such as `98765` for `12400`. Only digits that differ roll, and a digit that wasn't there before just appears, so `from={0}` shows no roll at all.

```tsx
<Odometer to={12400} from={98765} className="text-6xl font-semibold" />
<Odometer to={98.5} from={10} suffix="%" />
<Odometer to={total} format={(n) => n.toLocaleString("en-GB", { style: "currency", currency: "GBP" })} />
```

## Props

| Prop | Default | What it does |
|---|---|---|
| `to` | required | The number to show |
| `from` | none | Where the first roll starts. Same number of digits as `to` |
| `duration` | `1.2` | Seconds each digit rolls |
| `delay` | `0` | Seconds before the last digit starts |
| `stagger` | `0.06` | Extra seconds per digit, from right to left |
| `separator` | `","` | Thousands separator. `""` for none |
| `format` | same decimals as `to` | Turns the number into text. Use it for currencies and other locales |
| `prefix`, `suffix` | none | Text on either side that never rolls |
| `className` | `""` | Added to the wrapper |

## Check

- Every digit rolls when the number first scrolls into view.
- A screen reader reads the final number once.
- The row doesn't shift while the digits roll.
- With reduced motion turned on, the number changes with no roll.
- 9 to 0 rolls back through every digit. That's how it's built, not a bug.
