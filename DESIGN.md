# DESIGN.md: Singkong Keju LCQ Draft Studio

Design direction for the **Esports Broadcast Desk** visual system.

## Identity & Dials

- **Design Read**: Competitive Pokémon UNITE draft console for Singkong Keju analysts and coaches, in a matte **Esports Broadcast Desk** style, dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.
- **Why dark matte surfaces**: Coaches use this screen live during scrims and tournament lobbies alongside stream captures; low-glare slate-graphite prevents eye fatigue and lets Pokémon avatars and role tiles carry the color load.
- **Why sharp broadcast corners**: `rounded-md` (6px) panels, `rounded` (4px) controls and hero slots, and `rounded-[3px]` micro-tags replace soft uniform SaaS pills and create crisp grid alignment.
- **Why flat `1px` hairlines**: Removing nested drop shadows and multi-layer boxes keeps dense draft data readable at a single glance without competing container borders.
- **Identity motif**: Top team edge bar (`#6d3be8` Purple Left / `#e58632` Orange Right), tabular Barlow Condensed telemetry numerals, and crisp dot-separated helper metadata.

## Color Tokens (WCAG AA Verified)

### Surfaces & Borders

| Token | Hex | Purpose |
|---|---|---|
| `--surface-canvas` | `#090b0f` | Viewport backdrop and base app shell |
| `--surface-desk` | `#10131a` | Primary console panels, navbar, draft columns |
| `--surface-slot` | `#141821` | Hero pick/ban slots, recommendation rows, inputs |
| `--surface-elevated` | `#1b212e` | Active tabs, hover states, modals |
| `--border-hairline` | `#1f2533` | Structural panel dividers and inactive slots |
| `--border-control` | `#5c6882` | Interactive control border (`3.32:1` on Desk, `3.18:1` on Slot) |
| `--border-control-strong` | `#64748b` | Elevated interactive borders (`3.39:1` on Elevated) |

### Typography

| Token | Hex | Contrast |
|---|---|---|
| `--text-body` | `#d4dce8` | `13.45:1` on Desk, `12.86:1` on Slot |
| `--text-muted` | `#9aa5b8` | `7.48:1` on Desk, `7.15:1` on Slot |
| `--text-strong` | `#f8fafc` | Primary headings, active hero names, scores |

### Team & Semantic Accents (Calibrated Matte)

| Token | Hex | Usage & Verified Contrast |
|---|---|---|
| `--team-purple` | `#6d3be8` | Tim Ungu solid primary (`#ffffff` text: `6.10:1`; hover `#7b4df0`: `5.05:1`) |
| `--team-purple-text` | `#b794ff` | Tim Ungu labels on dark (`7.69:1` on Desk, `7.35:1` on Slot) |
| `--team-orange` | `#e58632` | Tim Oren solid primary (`#090b0f` text: `7.30:1`; hover `#ef9748`: `8.62:1`) |
| `--team-orange-text` | `#f2a866` | Tim Oren labels on dark (`9.35:1` on Desk, `8.94:1` on Slot) |
| `--ban-crimson` | `#c82d42` | Ban action fill (`#ffffff` text: `5.37:1`) |
| `--ban-rose-text` | `#f88996` | Ban alerts and `S+` meta text (`7.97:1` on Desk) |
| `--status-emerald` | `#4ade80` | Positive score deltas and synced state (`10.66:1` on Desk) |
| `--status-cyan` | `#38bdf8` | Pinned routes and What-If preview (`8.67:1` on Desk) |
| `--status-amber` | `#f5b951` | Warnings and unsaved indicators (`10.57:1` on Desk) |

## Radii & Elevation

- **Panels / Cards**: `6px` (`rounded-md`), flat `1px` `--border-hairline`.
- **Buttons / Inputs / Hero Slots**: `4px` (`rounded`), `1px` `--border-control` when interactive.
- **Micro-Tags (Tier square, Route pill)**: `3px` (`rounded-[3px]`).
- **Shadows**: None on resting cards; reserved strictly for floating modals, sheets, and toast notifications.
- **Glass / Glow**: None (`backdrop-blur` removed for crisp matte readability and GPU smoothness).

## Typography

- **Display / Telemetry**: `Barlow Condensed` (600/700, `tabular-nums`) for scores, team headers, and draft turn indicators.
- **UI / Body**: `Plus Jakarta Sans` (400/500/600/700) for compact Indonesian/English labels, move dropdowns, and tactical prose.

## Locked Layout Invariants

- Desktop DraftBoard fits inside 1 viewport (`lg:grid-cols-[290px_minmax(0,1fr)_290px] xl:grid-cols-[310px_minmax(0,1fr)_310px]`).
- Every `1fr` CSS grid track uses `minmax(0,1fr)` and every direct grid child uses `min-w-0`.
- Live Draft Helper maintains **0px height delta** between `Saran Pick` and `Saran Ban` (`sm:h-[48px]` banner, `sm:h-[48px]` card, `xl:min-h-[102px]` card grid).
- Desktop Ban slots stay `h-[60px] overflow-hidden`; Pick slots stay `h-[78px]`.
- Role-tinted Pokédex tiles (`ROLE_META`) and `PokemonAvatar` role borders remain preserved for instant visual scanning.
