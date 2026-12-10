# Brand assets

City landmark icons follow the approved Rome architectural line style. See [City logos](city-logos.md) for drawing, color, and verification guidance.

The shared `MiraLogo` component supplies the bird and Fraunces wordmark in the home and map headers and the home footer. Set `tone="light"` for a light surface (black bird, yellow wing) or `tone="dark"` for a dark surface (yellow bird, black wing); choose the tone from the actual surface rather than the operating system preference. The SVG browser icon adapts its palette to the browser color scheme.

Typography uses two bundled families: Inter (`font-sans`) for body text and controls, and Fraunces (`font-serif`) for the wordmark and display titles. Both are configured once in the root layout with `next/font/google`, which self-hosts only the Latin subset. Public screens share these roles using standard Tailwind utilities:

| Role                          | Utilities                                            |
| ----------------------------- | ---------------------------------------------------- |
| Section title                 | `font-serif text-3xl tracking-tight sm:text-4xl`     |
| Card, panel, and detail title | `font-serif text-2xl/7 tracking-tight`               |
| Map popover title             | `font-serif text-xl/6 tracking-tight`                |
| Body and Story text           | `text-base/7`                                        |
| Supporting copy and metadata  | `text-sm/6`                                          |
| Caption                       | `text-xs/5`                                          |
| Section label                 | `text-xs/5 font-semibold tracking-[0.2em] uppercase` |

The home hero and wordmark keep their larger display sizes. Controls retain Inter and their compact sizing.

Markdown in Stories and biographies uses Tailwind Typography (`prose prose-zinc`) in `StoryText/Markdown.tsx`. The plugin owns paragraph, list, quote, and link spacing; local modifiers retain Mira's fonts and accent colors. Keep `prose` scoped to rendered Markdown so it does not restyle the surrounding cards, metadata, or controls.

The [Mira color palette](product/color-palette.md) lists the brand, content, feedback, and map category colors and explains where to use them.

The short yellow stroke below the detail drawer title is an approved Mira brand motif. Reuse it sparingly below important page, panel, or section titles to give them emphasis on a neutral background. Prefer this restrained accent over a full-width tinted title band; do not add it to every heading. Match the drawer reference: `mt-3 block h-1 w-10 rounded-full bg-brand`, left-aligned with the title, with `aria-hidden="true"` because it is decorative.
