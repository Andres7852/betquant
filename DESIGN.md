# BetQuant — DESIGN.md

## Visual Direction
**Institutional Sports-Quant Terminal** (inspired by Pinnacle / Bloomberg / Linear dark, plus modern web references from `https://lovable.dev/es/templates/websites`). Zero generic AI SaaS clichés: no radial background glows, no gradient buttons, no box-shadow halos, and no repetitive 4-box floating KPI cards.

> **Template Reference Saved:** `https://lovable.dev/es/templates/websites` (including `paymark-template` for subtle frosted-glass surfaces, ambient lighting, and staggered micro-interactions) — consult for layout inspiration on future web apps and adapt into this repo's clean design tokens.

## Color Roles (Flat Slate Gray + Cobalt Blue)
- Canvas: `#0c111b` (solid flat slate-navy)
- Surface / Rail: `#111827`
- Raised / Hover: `#1a2234`
- Hairline Border: `#1f2937` (strong: `#334155`)
- Ink Primary: `#f1f5f9` · Secondary: `#94a3b8` · Muted: `#64748b`
- Accent (strictly flat): `#2563eb` fill / `#3b82f6` active border & bar / `#60a5fa` text
- Semantic: `#10b981` (+EV) · `#f59e0b` (fair) · `#ef4444` (LIVE / -EV)

## Composition & Radius
- Crisp `4px–6px` radii, hairline `1px` dividers instead of nested boxes.
- Single horizontal summary strip replacing floating KPI boxes.
- High-density interactive **Odds & Probability Ledger** (table rows on desktop, compact stacked rows on mobile) so the eye scans teams, local time, win probabilities, odds, and +EV edge immediately.

## Typography
- Display: `Space Grotesk` (`-0.025em` tracking)
- UI Body: `DM Sans`
- Numbers / Odds / Scores / EV: `JetBrains Mono` (`tabular-nums`)
