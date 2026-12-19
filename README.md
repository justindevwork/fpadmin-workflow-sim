# AU FP Admin Operations Workbench

Interactive Australian financial planning operations simulation for pre-advice file verification, superannuation rollover sequencing, and implementation compliance QA (**Harbourview Advice Operations** — Synthetic FY2026–27 Educational Simulation).

Zero external CDNs, zero API keys, and zero server runtime requirements. Supports two build targets from the same codebase:
- **Standalone 3-Ticket Hub (GitHub Pages / Local Browser):** Default build (`npm run build`), 100% neutral palette, persisting progress to `localStorage` (`fp_admin_wb_v1_<ticketId>`).
- **Moodle 4.5 SCORM 1.2 Packages:** Generated via `npm run package:scorm` into `release/`:
  - 3 graded Single-SCO learner ZIPs (`au-fp-admin-wb-v1-ticket-01.zip`..`03.zip`) booting straight into each assigned ticket with zero Hub UI and 100% `window.API` persistence isolation.
  - 1 ungraded Trainer Walkthrough Hub ZIP (`au-fp-admin-wb-v1-hub-demo.zip`) exposing all 3 cases with clean completion-only SCORM handshaking and in-memory session state.

---

## Prerequisites

- Node.js `20+` (verified on Node `22.13.1`)
- `zip` and `unzip` CLI utilities on macOS / Linux / WSL (for SCORM 1.2 packaging)

## Common Commands

```bash
# Install dependencies
npm install

# Run local dev server (Standalone 3-Ticket Hub)
npm run dev

# Type-check (strict tsc --noEmit)
npx tsc --noEmit

# Run unit tests, cartridge/compliance linter, SCORM isolation tests & 12-case eval matrix
npm test

# Build neutral Standalone Hub bundle into dist/
npm run build

# Verify zero external CDN/script/font URLs in dist/
node scripts/check-zero-cdn.mjs

# Build & validate all 4 Moodle 4.5 SCORM 1.2 ZIPs (3 learner Single-SCO + 1 trainer Hub Demo) into release/
npm run package:scorm

# Same as above, but fail closed unless local branded override (src/styles/theme.scorm.local.css) is present
npm run package:scorm:branded
```

---

## Build Targets & Local SCORM Theme Override

| Variable | Values | Effect |
| :--- | :--- | :--- |
| `VITE_SCO_TICKET` | `ticket-01` \| `ticket-02` \| `ticket-03` (unset = Hub) | Boots directly into the assigned ticket with no Hub UI or `← All Cases` button. |
| `VITE_SCO_DEMO_HUB` | `true` (unset = normal mode) | Used for `au-fp-admin-wb-v1-hub-demo.zip`: runs the 3-Ticket Hub inside Moodle as an ungraded, completion-only walkthrough with in-memory per-case state and zero `localStorage` usage. |
| `VITE_BUILD_TARGET` | `scorm` (unset = neutral public build) | When set to `scorm` and a gitignored `src/styles/theme.scorm.local.css` file exists locally, overrides `:root` tokens in the SCORM bundles; falls back cleanly to neutral `src/styles/theme.css` when absent. Pass `--require-brand` (`npm run package:scorm:branded`) to enforce that the local brand file exists and is non-empty. |

---

## Documentation & Governance

- **Architecture & Locked Decisions:** [`DECISIONS.md`](DECISIONS.md)
- **Facilitator Guide & Moodle 4.5 Settings:** [`docs/FACILITATOR_BRIEF.md`](docs/FACILITATOR_BRIEF.md)
- **GitHub Pages CI Workflow:** [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
- **Disclaimer:** Synthetic FY2026–27 Educational Simulation — Not Financial Advice.
