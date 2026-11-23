# Design System

F1 token reference for Lilac Office. Tailwind v4 utilities come from `@theme` in `src/index.css:9`; light values live in `:root` (`src/index.css:61`) and dark overrides in `[data-theme="dark"]` (`src/index.css:100`). Components consume the generated utilities; they do not hardcode hex or `rgba()` values. Because every utility resolves through a CSS variable, the same class is dark-mode safe in both themes.

## Color

| Family | Utilities | Source variable | Use |
| --- | --- | --- | --- |
| Canvas | `bg-canvas` | `--canvas` | App background |
| Surfaces | `bg-surface`, `bg-raised`, `bg-soft`, `bg-muted-surface`, `bg-violet-surface` | `--surface`, `--surface-raised`, `--surface-soft`, `--surface-muted`, `--surface-violet` | Cards, popovers, footers, tiles, selected rows |
| Text | `text-ink`, `text-ink-soft`, `text-copy-muted`, `text-copy-faint` | `--ink`, `--ink-soft`, `--muted`, `--faint` | Headings, body, secondary, disabled/placeholder |
| On-color | `text-canvas`, `text-on-primary` | `--canvas` | Contrast on `bg-ink` CTAs and the brand gradient |
| Brand | `bg-brand`, `hover:bg-brand-hover`, `bg-brand-soft`, `from-primary-lilac`, `to-brand`, `primary-50`–`primary-900` | `--primary*`, `--primary-lilac` | Links, active states, hero gradient, focus rings |
| Lines | `border-line`, `border-line-strong`, `divide-line` | `--border`, `--border-strong` | Dividers and control borders |
| Success | `text-ok`, `text-ok-strong`, `bg-ok-soft` | `--success*` | Approved, paid, positive delta |
| Warning | `text-caution`, `text-caution-strong`, `bg-caution-soft` | `--warning*` | Pending, probation, late |
| Critical | `text-critical`, `text-critical-strong`, `bg-critical-soft` | `--danger*` | Rejected, failed, errors |
| Info | `text-inform`, `bg-inform-soft` | `--info*` | Remote/informational badges |
| Scrim | `bg-scrim` | `--overlay` | Modal and drawer backdrops |

`--color-primary-lilac` and `--color-on-primary` are the two mappings added for the F1 migration (`src/index.css:22-23`). Opacity variants (`bg-on-primary/12`, `border-line/60`, `focus:ring-brand/25`) are preferred over new solid shades. Status is never signalled by color alone: badges pair the tint with an icon and text (`src/components/ui/Badge.tsx:65`).

## Radius, shadow, typography, motion

- Radius: `rounded-card` = 24px, `rounded-panel` = 20px (`src/index.css:51-52`); pills and bars use `rounded-full`, small tiles keep arbitrary 8/12/14/16px values.
- Shadow: `shadow-elevated` (`--shadow-card`) for resting panels, `shadow-floating` (`--shadow-float`) for overlays and hover lift (`src/index.css:53-54`).
- Type: Inter via `--font-sans`, IBM Plex Sans via `--font-display` (`src/index.css:10-11`); figures use `tabular-nums`; hierarchy comes from size and color, weights 400–500.
- CSS motion: `--motion-fast` 160ms, `--motion-base` 260ms, `--motion-slow` 420ms, `--ease-soft` (`src/index.css:55-58`); keyframes `shimmer`, `fade-up`, `pop-in`, `toast-in` (`src/index.css:228-286`).
- JS motion: `motionDuration` 0.16/0.26/0.42, `motionEase` `[0.2, 0.8, 0.2, 1]`, `motionSpring.snappy/soft`, and `motionTransition(preset, reduced)` in `src/motion/tokens.ts`.

## Shell primitives

`AppShell` (`src/components/shell/AppShell.tsx`) owns the canvas, skip link, floating `Sidebar` (full/rail/drawer variants), `TopBar`, `RouteTransition`, mobile `SideDrawer`, `CommandPalette`, and the platform-access `Modal`. It focuses `<main>` on route change and opens the palette on Ctrl/Cmd+K. `Sidebar` filters items by permission and marks the active `NavLink` with `aria-current="page"` (`src/components/shell/Sidebar.tsx:106-114`). `TopBar`, `UserMenu`, and `CommandPalette` supply breadcrumb, account, and search surfaces using the same tokens.

## Motion primitives

`MotionProvider` exposes origin coordinates and the reduced-motion flag and wraps the tree in `MotionConfig reducedMotion="user"` (`src/motion/MotionProvider.tsx`). `src/motion/helpers.ts` provides `useOverlayFocus`, `useEscape`, `useOutsideClick`, `useLocalOriginStyle`, and `focusableElements`. `Modal` and `SideDrawer` are portalled, focus-trapped dialogs that scale or slide from the triggering element (`src/motion/Modal.tsx`, `src/motion/SideDrawer.tsx`). `Popover`, `Menu` (arrow-key navigation), `SlidingIndicator` (`aria-selected`), `PresenceList`, `StackedList`, `RouteTransition`, `ExpandFromOrigin`, `CountUp`, and `DrawPath` are exported from `src/motion/index.ts`.

## Accessibility rules

- **Focus return:** overlays capture the trigger, focus the first focusable element, trap Tab, and restore focus on close via `useOverlayFocus` (`src/motion/helpers.ts:43`). Route changes move focus to `<main>`.
- **Escape:** `useEscape` closes overlays; the standalone `Modal`, `Drawer`, and common `Ui.tsx` modal register their own Escape listeners.
- **ARIA:** dialogs use `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`; nav uses `aria-current="page"`; tabs use `role="tab"`/`aria-selected`; decorative icons and scrims use `aria-hidden`; state panels use `role="alert"` or `role="status"`.
- **Reduced motion:** `prefers-reduced-motion` zeroes animation/transition durations globally (`src/index.css:288`), and `motionTransition(preset, reduced)` drops transform offsets to 0.01s.
- **Focus visibility:** `:focus-visible` draws a 2px `--Primary` outline with 2px offset (`src/index.css:199`); buttons add a ring with 2px offset.

## F7 additions

- **Dark mode:** `[data-theme="dark"]` overrides the light palette; headings resolve to `--ink`, surfaces use `bg-surface`/`bg-raised` and light module-colour CTAs use `text-on-brand` instead of `text-white`.
- **Module colour:** retail, school, accounts and admin accents remain tokenized via `--color-*` variables. Do not darken a module token to fix contrast; change the foreground to `text-on-brand`.
- **Touch targets:** mobile controls under 640px get a 44px minimum height; tables scroll inside labelled regions and grid/flex children get `min-width: 0` to prevent page overflow.
- **Fonts:** Inter and IBM Plex Sans use unicode-range subsets; production HTML preloads latin 400/600 woff2 files through the `font-preload` Vite plugin.
- **Live status:** `AppShell` renders a global visually hidden `role="status"` region for mock-action confirmations.
- **404:** `NotFoundPage` is the catch-all route result and uses the same Card, button and token language as the rest of the system.
- **Verification:** F7 evidence is in `docs/reports/STAGE_7_REPORT.md`, `docs/reports/f7-verification.json` and `docs/reports/motion-performance.json`.
