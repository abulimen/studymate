# Design System

## Color Strategy

Restrained, warm paper-and-ink palette tuned for long study sessions in both daylight and late-night rooms.

### Light Theme
- **Canvas (`bg`)**: `#F7F5F0` (warm paper)
- **Surface (`card`)**: `#FFFFFF`
- **Muted Surface (`inputBg`)**: `#EFECE5`
- **Border (`border`)**: `#E4E0D8`
- **Ink (`text`)**: `#18181B`
- **Muted Ink (`muted`)**: `#57534E` (WCAG AA+ on `#F7F5F0` and `#EFECE5`)
- **Primary Accent (`primary`)**: `#0F766E` (deep academic teal; `#FFFFFF` onPrimary >= 5.4:1)
- **Primary Soft (`primarySoft`)**: `#E6F4F1`
- **Semantic**: `success: #15803D`, `warning: #B45309`, `danger: #B91C1C`

### Dark Theme
- **Canvas (`bg`)**: `#121312`
- **Surface (`card`)**: `#1B1D1B`
- **Muted Surface (`inputBg`)**: `#252825`
- **Border (`border`)**: `#2E322E`
- **Ink (`text`)**: `#F4F3EF`
- **Muted Ink (`muted`)**: `#A8A29E`
- **Primary Accent (`primary`)**: `#2DD4BF` (`#042F2E` onPrimary)
- **Primary Soft (`primarySoft`)**: `#13332F`
- **Semantic**: `success: #22C55E`, `warning: #FBBF24`, `danger: #F87171` (solid danger button uses `#DC2626` with `#FFFFFF`)

## Typography & Scale

- Native system sans (`System`), `tabular-nums` for timers and countdowns.
- `hero`: 28px / 800, `title`: 21px / 700, `heading`: 16.5px / 700, `body`: 15px / 400 (lineHeight 21), `label`: 13.5px / 600, `caption`: 12.5px / 400.

## Layout & Responsiveness

- `Screen` adapts horizontal padding to viewport width (`14px` for `<360px`, `18px` for `360–679px`, `24px` with `maxWidth: 680` centered for tablets `>=680px`).
- Zero 5px left-stripe `accent` bars on cards; use `Dot` + course code for color identity.
- Zero `Card` wrappers around `EmptyState` or grouped settings lists.
- All `Row` metadata and multi-column grids wrap or stack cleanly below `380px`.
- Minimum `44x44` effective touch targets and `accessibilityRole`/`accessibilityLabel` on interactive controls.
