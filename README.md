# AU FP Admin Operations Workbench

[![Live Demo](https://img.shields.io/badge/Launch-Live%20Demo-0A66C2?style=for-the-badge)](https://justindevwork.github.io/fpadmin-workflow-sim/)
[![SCORM 1.2](https://img.shields.io/badge/LMS-SCORM%201.2%20Ready-2E7D32?style=for-the-badge)](#)
[![FY2026-27](https://img.shields.io/badge/Ruleset-AU%20FY2026--27-455A64?style=for-the-badge)](#)

An interactive 3-stage workflow simulator built for remote Australian Financial Planning Administrators (FP Admins) to practice day-1 execution gate checks, transaction sequencing, and onshore/offshore escalation boundaries.

> **For Recruiters & Hiring Managers:** Click **Launch Live Demo** above to try the workbench directly in your browser. No login or setup is required. All client records, figures, and tickets are 100% fictional and unbranded.

<!-- Optional: Save a screenshot of the workbench at docs/preview.png and uncomment the line below -->
<!-- ![AU FP Admin Operations Workbench Preview](docs/preview.png) -->

---

### The Training Problem It Solves
Financial planning administration errors rarely come from not knowing how to click a portal button — they happen when an admin misses a prerequisite gate check, triggers an irreversible transaction out of sequence, or crosses an onshore/offshore compliance boundary. This workbench lets trainees practice those judgment calls safely before handling live client requests.

### Included Operational Scenarios (FY2026-27)
1. **Pre-Advice Execution Gate Checks:** Verifying CRM records, client ID, binding death benefit nominations (BDBN), and legacy insurance flags before processing.
2. **Superannuation Rollover & Sequencing:** Navigating underwriting holds and Section 290-170 Notice of Intent sequencing to prevent irreversible client harm.
3. **Wrap, Fee Consent & Boundary Triage:** Identifying fee-consent requirements and distinguishing tasks an offshore FP Admin can execute from items requiring onshore adviser or client-services escalation.

### Instructional & Technical Design Highlights
- **Critical-Harm Scoring Safeguards:** Deterministic rubric requiring an 80% pass mark with a 65% score cap if a critical-harm compliance error is committed.
- **Plain-English, Learner-First UX:** Built with clear orientation cues and anti-spoiler progressive feedback so novice trainees are never cold-dropped into dense jargon.
- **Moodle 4.5 Single-SCO SCORM 1.2 Ready:** Built with Vite and React as a zero-CDN static bundle featuring compact `suspend_data` persistence (<1,500 characters) and best-score-wins tracking.

### Built By
**Justin Carlo Yebes** — Training Specialist, Moodle LMS Admin & Australian Paraplanner  
[Portfolio Hub](https://github.com/justindevwork) | [LinkedIn](https://www.linkedin.com/in/justincarloyebes/)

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
