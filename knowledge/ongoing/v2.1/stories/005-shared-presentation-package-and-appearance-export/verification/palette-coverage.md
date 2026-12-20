# Base palette coverage of Landing's approved mapping

Record required by FR-026 and AC-024 (plan-contracts §3), written by Slice 4 on 2026-12-17. It maps each value of Landing's approved appearance mapping to a key of `basePalette`, or states the gap. Source of the Landing values: `apps/landing/styles/tokens.css` in the Landing repository at `6bab007`, read only. Every "Equal" row and every environment and wash color was compared with the built `basePalette` by script when this record was written.

A palette key is the custom property without its `--rdd-` prefix.

## UI tokens: 19 tokens, day and night

35 values are Studio's and 3 are Landing departures.

| Landing token | When | Landing value | Base palette property | Result |
|---|---|---|---|---|
| `--surface` | day | `#fffaf5` | `--rdd-document-body-background-light` | Equal |
| `--surface` | night | `#25223a` | `--rdd-document-body-background-dark` | Equal |
| `--surface-raised` | day | `#fdf1e8` | `--rdd-document-frame-background-light` | Equal |
| `--surface-raised` | night | `#2d2a45` | `--rdd-document-frame-background-dark` | Equal |
| `--surface-hover` | day | `#f6e8de` | `--rdd-document-code-background-light` | Combines roles: the code background by day, the control hover by night. Landing's mapping to keep |
| `--surface-hover` | night | `#3f3b60` | `--rdd-document-control-hover-dark` | Combines roles: the code background by day, the control hover by night. Landing's mapping to keep |
| `--text` | day | `#2f3150` | `--rdd-document-body-text-light` | Equal |
| `--text` | night | `#ece4f0` | `--rdd-document-body-text-dark` | Equal |
| `--heading` | day | `#3d405b` | `--rdd-document-title-text-light` | Equal |
| `--heading` | night | `#f3e6dc` | `--rdd-document-title-text-dark` | Equal |
| `--muted` | day | `#716773` | gap | Landing's own value, adjusted for contrast. Studio's original `#7a6f7d` is `--rdd-document-muted-light` |
| `--muted` | night | `#b3acc6` | gap | Landing's own value, adjusted for contrast. Studio's original `#a9a2bd` is `--rdd-document-muted-dark` |
| `--accent` | day | `#b4472f` | `--rdd-document-accent-light` | Equal |
| `--accent` | night | `#ffb08f` | `--rdd-document-accent-dark` | Equal |
| `--primary-bg` | day | `#3d405b` | `--rdd-document-active-control-background-light` | Equal |
| `--primary-bg` | night | `#f3e6dc` | `--rdd-document-active-control-background-dark` | Equal |
| `--primary-bg-hover` | day | `#2f3150` | `--rdd-document-body-text-light` | Combines roles. The night value has no dark-theme source: it is the light control hover. Landing's mapping to keep |
| `--primary-bg-hover` | night | `#ffffff` | `--rdd-document-control-hover-light` | Combines roles. The night value has no dark-theme source: it is the light control hover. Landing's mapping to keep |
| `--primary-text` | day | `#fdf1e8` | `--rdd-document-active-control-text-light` | Equal |
| `--primary-text` | night | `#2d2a45` | `--rdd-document-active-control-text-dark` | Equal |
| `--border` | day | `#d9b8ad` | `--rdd-document-frame-border-light` | Equal |
| `--border` | night | `#4a4670` | `--rdd-document-frame-border-dark` | Equal |
| `--border-control` | day | `#93786f` | `--rdd-chrome-cloud-stroke-light` | Equal |
| `--border-control` | night | `#8d87bb` | gap | Landing's own value, adjusted for contrast. Studio's original `#7b75ad` is `--rdd-chrome-cloud-stroke-dark` |
| `--focus` | day | `#b4472f` | `--rdd-document-accent-light` | The same role as `accent` |
| `--focus` | night | `#ffb08f` | `--rdd-document-accent-dark` | The same role as `accent` |
| `--code-bg` | day | `#f6e8de` | `--rdd-document-code-background-light` | Equal |
| `--code-bg` | night | `#322f4d` | `--rdd-document-code-background-dark` | Equal |
| `--status-ok` | day | `#0b6b2c` | `--rdd-status-ok-light` | Equal |
| `--status-ok` | night | `#62d68a` | `--rdd-status-ok-dark` | Equal |
| `--status-warn` | day | `#8a5a00` | `--rdd-status-warn-light` | Equal |
| `--status-warn` | night | `#e8b64c` | `--rdd-status-warn-dark` | Equal |
| `--status-error` | day | `#a11a1a` | `--rdd-status-stopped-light` | Equal |
| `--status-error` | night | `#ff8f8f` | `--rdd-status-stopped-dark` | Equal |
| `--shadow-flat` | day | `#d9b8ad` | `--rdd-shadow-frame-flat-light` | Equal |
| `--shadow-flat` | night | `#1f1c33` | `--rdd-shadow-frame-flat-dark` | Equal |
| `--shadow-ambient` | day | `rgb(120 80 70 / 0.22)` | `--rdd-shadow-frame-ambient-light` | Equal |
| `--shadow-ambient` | night | `rgb(0 0 0 / 0.5)` | `--rdd-shadow-frame-ambient-dark` | Equal |

## Environment: 16 values, all Studio's

Spring's accent is Studio's blossom tone (`treeAlt.mid`); the other seasons' accents are the trees' middle tone (`tree.mid`).

| Season | Landing role | Value | Base palette property |
|---|---|---|---|
| winter | `sky-day` | `#dbe6ef` | `--rdd-sky-base-day-winter` |
| winter | `sky-night` | `#232a40` | `--rdd-sky-base-night-winter` |
| winter | `accent-day` | `#7eaba7` | `--rdd-accent-day-winter` |
| winter | `accent-night` | `#4d7a77` | `--rdd-accent-night-winter` |
| spring | `sky-day` | `#f1dce5` | `--rdd-sky-base-day-spring` |
| spring | `sky-night` | `#2b2843` | `--rdd-sky-base-night-spring` |
| spring | `accent-day` | `#f09cb5` | `--rdd-accent-day-spring` |
| spring | `accent-night` | `#b47894` | `--rdd-accent-night-spring` |
| summer | `sky-day` | `#f4d9d0` | `--rdd-sky-base-day-summer` |
| summer | `sky-night` | `#2a2740` | `--rdd-sky-base-night-summer` |
| summer | `accent-day` | `#6f9d7e` | `--rdd-accent-day-summer` |
| summer | `accent-night` | `#58856a` | `--rdd-accent-night-summer` |
| autumn | `sky-day` | `#f3d3b9` | `--rdd-sky-base-day-autumn` |
| autumn | `sky-night` | `#2e2639` | `--rdd-sky-base-night-autumn` |
| autumn | `accent-day` | `#e5914a` | `--rdd-accent-day-autumn` |
| autumn | `accent-night` | `#b3733c` | `--rdd-accent-night-autumn` |

`--environment-dark` (`#2a2740`), Landing's always-dark region, equals `--rdd-sky-base-night-summer`.

## Dawn and dusk wash

Landing departs in rendering only (a fixed ellipse with plain alpha). The geometry is Landing's and has no property.

| Value | Studio | Base palette property |
|---|---|---|
| First stop, color | `#ffb27a` | `--rdd-wash-glow` |
| Second stop, color | `#ff8f86` | `--rdd-wash-rose` |
| Third and fourth stops, color | `#c96aa0` | `--rdd-wash-dusk` |
| Flat veil, color | `#ff9a78` | `--rdd-wash-veil` |
| Stop 1, offset | `0` | `--rdd-wash-stop-1` |
| Stop 1, opacity | `0.95` | `--rdd-wash-alpha-1` |
| Stop 2, offset | `0.4` | `--rdd-wash-stop-2` |
| Stop 2, opacity | `0.6` | `--rdd-wash-alpha-2` |
| Stop 3, offset | `0.75` | `--rdd-wash-stop-3` |
| Stop 3, opacity | `0.24` | `--rdd-wash-alpha-3` |
| Stop 4, offset | `1` | `--rdd-wash-stop-4` |
| Stop 4, opacity | `0` | `--rdd-wash-alpha-4` |
| Gradient layer, opacity per unit of twilight | `0.95` | `--rdd-wash-alpha-layer` |
| Veil, opacity per unit of twilight | `0.14` | `--rdd-wash-alpha-veil` |

## Outside the approved mapping

Landing's documentation tokens (code headers, terminal blocks, callouts, figures, the drawer and the scrim) and its type, spacing and motion tokens are Landing's own and have no Studio source. The base palette invents no value for them.
