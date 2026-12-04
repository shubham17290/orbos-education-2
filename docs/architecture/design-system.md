# Design System Foundation

Source of truth: [`src/app/globals.css`](../../src/app/globals.css).
Tailwind CSS v4 is configured CSS-first: tokens are CSS custom properties,
and `@theme inline` exposes them as Tailwind utilities.

## 1. Color tokens

Components **must** use semantic tokens, never raw palette classes such as `bg-indigo-600`.
This keeps light/dark mode and any future Orb OS re-theming automatic.

| Token (utility)                          | Use                                         |
| ---------------------------------------- | ------------------------------------------- |
| `background` / `foreground`              | Page surface and default text               |
| `card` / `card-foreground`               | Raised surfaces (cards, panels)             |
| `popover` / `popover-foreground`         | Menus, popovers, dialogs                    |
| `primary` / `primary-foreground`         | Brand actions (Orb indigo)                  |
| `secondary` / `secondary-foreground`     | Secondary actions, subtle fills             |
| `muted` / `muted-foreground`             | De-emphasised surfaces, helper text         |
| `accent` / `accent-foreground`           | Hover/selected states                       |
| `destructive` / `-foreground`            | Destructive actions, errors                 |
| `success` / `warning` / `info` (+ `-foreground`) | Status: completed, due soon, informational |
| `border`, `input`, `ring`                | Lines, form borders, focus rings            |
| `domain-courses`, `domain-planner`, `domain-exams`, `domain-assignments` | Domain identity accents |

**Domain accents** identify a domain through icons, tags, chart series and small
indicators. They are never used as large background fills. Bind them through
`DomainDefinition.accentClassName` in `src/config/modules.ts`.

All colors are OKLCH for perceptually even light/dark pairs. Translucent
tints use Tailwind's opacity modifier, for example `bg-success/15`.

## 2. Light / dark theme readiness

- Dark tokens are defined under the `.dark` class. Dark mode is class-based:
  `@custom-variant dark (&:where(.dark, .dark *))`.
- `color-scheme` is set for each theme, so native controls and scrollbars match.
- No theme switcher exists yet. A later phase adds it (for example `next-themes`
  with `attribute="class"`, plus `suppressHydrationWarning` on `<html>`).
- Rule: if a component looks right in light mode using only semantic tokens, it
  is already correct in dark mode. Use `dark:` overrides only as an exception.

## 3. Typography

Font families are Geist Sans (`font-sans`, the default) and Geist Mono
(`font-mono`, for code, IDs and tabular figures). Both are self-hosted.

| Role                 | Classes                                         |
| -------------------- | ----------------------------------------------- |
| Page title (h1)      | `text-3xl sm:text-4xl font-semibold`            |
| Section title (h2)   | `text-xl sm:text-2xl font-semibold`             |
| Card / panel title   | `font-semibold leading-snug` (CardTitle)        |
| Eyebrow / overline   | `text-sm font-medium uppercase tracking-wide text-muted-foreground` |
| Body                 | `text-base` (default), lead text `text-lg text-muted-foreground` |
| Secondary / helper   | `text-sm text-muted-foreground`                 |
| Caption / meta       | `text-xs text-muted-foreground`                 |
| Numbers in tables    | add `tabular-nums`                              |

Headings get `tracking-tight text-balance` and paragraphs get `text-pretty` from
the base layer. Use only the weights `font-medium` and `font-semibold`. Reserve
`font-bold` for rare emphasis.

## 4. Spacing

Use the Tailwind 4px scale exclusively. Avoid arbitrary values like `p-[13px]`.

| Context                         | Value                          |
| ------------------------------- | ------------------------------ |
| Inline gap (icon + label)       | `gap-1.5` – `gap-2`            |
| Within a component              | `gap-3` – `gap-4`              |
| Card padding                    | `px-6 py-6` (Card primitive)   |
| Between related blocks          | `gap-4` – `gap-6`              |
| Between page sections           | `gap-10` – `gap-12`            |
| Page vertical padding           | `py-8 sm:py-12` (app), `py-16 sm:py-24` (landing) |
| Page horizontal gutters         | **only** via `<Container>` (`px-4 sm:px-6 lg:px-8`) |

Prefer `gap-*` on flex/grid parents over margins on children.

## 5. Borders & radius

- The default border color is applied globally (`border-border`), so a plain
  `border` class is enough.
- Radius derives from a single `--radius` (0.625rem):

| Utility       | Value                | Use                        |
| ------------- | -------------------- | -------------------------- |
| `rounded-sm`  | radius − 4px         | Small chips, checkboxes    |
| `rounded-md`  | radius − 2px         | Buttons, inputs, badges    |
| `rounded-lg`  | radius               | Popovers, menus            |
| `rounded-xl`  | radius + 4px         | Cards, panels              |
| `rounded-2xl` | radius + 8px         | Hero / large surfaces      |
| `rounded-full`| —                    | Avatars, progress rings    |

- Shadows stay subtle (`shadow-xs` on controls and cards). Hierarchy comes from
  borders and surface tokens, not heavy shadows.

## 6. Responsive conventions

- Design mobile-first. Unprefixed classes target mobile, and `sm:`/`md:`/`lg:`/`xl:` enhance from there.
- Breakpoints are Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536.
- Containers: `narrow` (`max-w-3xl`, for reading and forms), `default` (`max-w-6xl`)
  and `wide` (`max-w-screen-2xl`, for data-dense views).
- Grids start at one column and expand: `grid gap-4 sm:grid-cols-2 lg:grid-cols-3`.
- Touch targets are at least 36px tall (`h-9`, the default Button size).

## 7. Reusable component standards

1. **Location.** shadcn primitives go in `src/components/ui`, structural pieces in
   `src/components/layout`, composed domain-agnostic pieces in
   `src/components/shared`, and domain UI in `src/features/<x>/components`.
2. **API shape.** Accept `className` and spread native props
   (`React.ComponentProps<"element">`). Merge classes with `cn()`.
3. **Variants.** Use `class-variance-authority`, export `xVariants` and always set `defaultVariants`.
4. **Composition.** Support `asChild` (Radix `Slot`) when a component may render as a link.
5. **`data-slot` attribute** on root elements, to allow parent-aware styling (shadcn convention).
6. **Server first.** Add `"use client"` only for state, effects or event handlers,
   and keep client components as leaves.
7. **Accessibility.** Use semantic HTML, a visible focus ring (`focus-visible:ring`),
   `aria-hidden` on decorative icons, labels on all form controls, and colour
   that is never the only signal. Motion respects `prefers-reduced-motion`
   (global rule).
8. **Icons.** Use Lucide only. Default size is `size-4` in controls and `size-5`
   for standalone icons.
9. **Adding shadcn components.** Run `npx shadcn@latest add <component>` (configured
   by `components.json`), then review the generated code against these tokens.
