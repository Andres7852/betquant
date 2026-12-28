# BetQuant — DESIGN.md

## Visual Direction
Precision quantitative sports-analytics terminal inspired by institutional fintech dashboards. Clean **Slate Gray + Electric Blue** hierarchy — crisp depth without harsh pure black or generic glowing gradients.

## Color Tokens
| Role | Token | Value |
| --- | --- | --- |
| Canvas Background | `--bg` | `#0d1321` (rich slate-navy) |
| Surface | `--surface` | `#141c2e` |
| Surface Raised | `--surface-raised` | `#1b253b` |
| Surface Hover | `--surface-hover` | `#222e49` |
| Border Subtle | `--border` | `#27344e` |
| Border Strong | `--border-strong` | `#364769` |
| Primary Ink | `--fg` | `#f8fafc` |
| Secondary Ink | `--fg-muted` | `#9fb0c7` |
| Subtle Ink | `--fg-subtle` | `#6c7f99` |
| Primary Accent | `--accent` | `#3b82f6` (Electric Blue) |
| Accent Strong | `--accent-strong` | `#2563eb` (Cobalt) |
| Accent Light | `--accent-text` | `#60a5fa` |
| Edge / +EV | `--success` | `#10b981` (Emerald) |
| Caution / Fair | `--warn` | `#f59e0b` (Amber) |
| Live / -EV | `--danger` | `#ef4444` (Rose) |

## Typography
- Display / Headings: `Space Grotesk` (600–700, `-0.025em` tracking)
- Body UI: `DM Sans` (400–600)
- Data / Odds / Scores: `JetBrains Mono` (`tabular-nums`)

## Motion
- Staggered card entrance (`fadeSlideUp`, 340ms `cubic-bezier(0.22, 1, 0.36, 1)`)
- Subtle hover lift (`translateY(-2px)` + crisp `#3b82f6` border tint)
- View crossfade (`viewEnter`, 220ms)
- Full `prefers-reduced-motion` support.
