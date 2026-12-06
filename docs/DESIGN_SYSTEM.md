# CafeFlow — Hospitality SaaS Design System

## 1. Color Palette (CSS Variables in `client/src/styles/index.css`)

| Token | Light Hex | Purpose |
| :--- | :--- | :--- |
| `--brand-primary` | `#243D32` | Forest Green — primary buttons, active sidebar/POS states |
| `--brand-primary-hover` | `#193126` | Deep Forest — primary hover states |
| `--brand-primary-soft` | `#DCE8DA` | Soft Sage — subtle badges, KPI icon backgrounds |
| `--brand-accent` | `#C58B55` | Caramel — restrained highlights & charts |
| `--bg-canvas` | `#F7F5F0` | Warm Cream — main application background |
| `--bg-ivory` | `#FCFBF8` | Soft Ivory — secondary panels, ticket summaries |
| `--bg-surface` | `#FFFFFF` | Pure White — cards, modals, POS product tiles |
| `--text-primary` | `#292D2A` | Charcoal — headings and primary copy |
| `--text-secondary` | `#777B75` | Secondary Text — labels and descriptions |
| `--border-default` | `#E8E5DE` | Subtle warm borders |
| `--status-success` | `#16865A` | Success / Completed / Ready |
| `--status-warning` | `#D49A3D` | Pending / Warning |
| `--status-danger` | `#D65C52` | Error / Low Stock / Rejected |
| `--status-info` | `#5089A7` | Accepted / Informational |

## 2. Typography
- **Application UI:** `Inter` (`font-sans`) with `tabular-nums` on all currency values, counts, and timers.
- **Public Marketing / QR Hero:** `Playfair Display` (`font-serif`) for editorial display headings.

## 3. Shared UI Primitives (`client/src/components/ui/`)
- `Button`, `Input`, `Select`, `SearchInput`, `Card`, `Badge`, `Table`
- `Dialog`, `Drawer` (slide-over right detail panel), `ConfirmDialog`, `Dropdown`
- `Tabs` (`underline` and `pills` variants), `PageHeader` (with breadcrumbs & actions)
- `StatCard` (KPI metric card), `ChartContainer` (Recharts wrapper with loading/empty states)
- `Skeleton`, `EmptyState`, `ErrorState`, `ToastContainer`, `ThemeToggle`

## 4. Module Visual Modes
- **Owner Workspace:** Warm cream canvas + grouped collapsible `Sidebar` (`Workspace`, `Catalog`, `Operations`, `Customers`, `Business`, `Administration`).
- **POS Terminal:** 3-zone speed layout inspired by Green Grounds Coffee POS (category cards, clean white product tiles, right-side Order Ticket & Checkout).
- **Kitchen Display (KDS):** Dedicated high-contrast dark charcoal/forest board (`#151A17`) with elapsed timers and status accent borders.
- **Public Website & Guest QR Menu:** Editorial coffee-house landing page + clean green/white mobile-first QR storefront.
