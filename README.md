# AU FP Admin Operations Workbench (`v2.0.0`)

Interactive Australian financial planning operations simulation for pre-advice file verification, privacy/NDB quarantine, product research prep, retail insurance & investment application QA, specialist lodgments, and a linked 2-turn underwriting cascade (**Harbourview Advice Operations** — Synthetic FY2026–27 Educational Simulation).

Zero external CDNs, zero API keys, and zero server runtime requirements. Supports two isolated build targets from one codebase:
- **Standalone Portfolio Showcase (GitHub Pages / Local Browser):** Default build (`npm run build`) themed with committed *Editorial Midnight & Champagne* tokens (`src/styles/theme.portfolio.css`). Includes all **7 practice cases** (`ticket-01..07`), the Tier 2 **2-Turn Day 1 → Day 5 Capstone** (`pf-2turn-01`, persisted exclusively to `fp_admin_wb_v2_pf_pf-2turn-01`), the 6-pillar **Skills Progress Overview**, and **Reviewer Mode (Portfolio Demo)** with one-click *Load Sample Progress*.
- **Moodle 4.5 SCORM 1.2 Packages (`release/`):** Built via `npm run package:scorm` (or `npm run package:scorm:branded` to enforce local company token override via gitignored `src/styles/theme.scorm.local.css`):
  - **7 graded Single-SCO learner ZIPs:** frozen v1.0 (`au-fp-admin-wb-v1-ticket-01..03.zip`) and v2.0 (`au-fp-admin-wb-v2-ticket-04..07.zip`), zero Hub UI, zero Tier 2 code, and 100% `window.API` persistence isolation.
  - **1 ungraded Trainer Walkthrough Hub ZIP:** `au-fp-admin-wb-v1-hub-demo.zip` covering all 7 Moodle cases in session memory only (completion-only handshake, zero `localStorage`, zero Tier 2).

---

## Prerequisites

- Node.js `20+` (verified on Node `22.13.1`)
- `zip` and `unzip` CLI utilities on macOS / Linux / WSL (for SCORM 1.2 packaging)

## Common Commands

```bash
# Install dependencies
npm install

# Run local dev server (Standalone Portfolio Showcase)
npm run dev

# Type-check (strict tsc --noEmit)
npx tsc --noEmit

# Run unit tests, compliance/cartridge linter, SCORM isolation tests & full 32-case eval matrix (12 v1 + 20 v2)
npm test

# Build public Portfolio Showcase bundle into dist/
npm run build

# Verify zero external CDN/script/font URLs in dist/
node scripts/check-zero-cdn.mjs

# Build & validate all 8 Moodle 4.5 SCORM 1.2 ZIPs (7 Single-SCOs + 1 Trainer Hub Demo) into release/
# Includes automated Zero-CDN and Tier-2 sentinel leak checks
npm run package:scorm

# Same as above, failing closed unless local gitignored src/styles/theme.scorm.local.css is present
# and zero portfolio brand hexes (#43307a, #6d4cc2, #fde68a) appear in SCORM CSS/JS assets
npm run package:scorm:branded
```

---

## Build Targets & Dual-Brand Token Swap

| Variable | Values | Effect |
| :--- | :--- | :--- |
| `VITE_SCO_TICKET` | `ticket-01`..`ticket-07` (unset = Hub) | Boots directly into the assigned Single-SCO ticket with zero Hub UI or `← All Cases` button. |
| `VITE_SCO_DEMO_HUB` | `true` (unset = normal mode) | Builds `au-fp-admin-wb-v1-hub-demo.zip`: runs the 7-case Walkthrough Hub inside Moodle as an ungraded, completion-only SCO with in-memory state and zero `localStorage` usage. |
| `VITE_BUILD_TARGET` | `scorm` (unset = public portfolio build) | Tree-shakes all Tier 2 modules (`src/features/portfolio/`, `pf-2turn-01.json`) out of SCORM bundles and swaps `virtual:scorm-theme` to gitignored `src/styles/theme.scorm.local.css` (falling back to `src/styles/theme.portfolio.css` only when absent and `--require-brand` is not set). |

---

## Documentation & Governance

- **Architecture & Locked Decisions:** [`DECISIONS.md`](DECISIONS.md)
- **Facilitator Guide & Moodle 4.5 Settings:** [`docs/FACILITATOR_BRIEF.md`](docs/FACILITATOR_BRIEF.md)
- **GitHub Pages CI Workflow:** [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
- **Disclaimer:** Synthetic FY2026–27 Educational Simulation — Not Financial Advice.
