# PaperTrail — Australian Financial Planning Admin Simulator (`v2.0.0`)

[![Live Demo](https://img.shields.io/badge/Launch-Live%20Demo-43307A?style=for-the-badge)](https://justindevwork.github.io/fpadmin-workflow-sim/)
[![SCORM 1.2](https://img.shields.io/badge/LMS-SCORM%201.2%20Ready-15803D?style=for-the-badge)](#)
[![FY2026-27](https://img.shields.io/badge/Ruleset-AU%20FY2026--27-1E1B2E?style=for-the-badge)](#)

Interactive operations simulator for pre-advice file checks, super rollovers, and implementation compliance QA. Built for remote Australian Financial Planning Administrators (FP Admins) to practice day-1 execution gate checks, privacy/NDB quarantine, product research prep, retail insurance & investment QA, specialist lodgments, transaction sequencing, and onshore/offshore escalation boundaries (**Harbourview Advice Operations** — Synthetic FY2026–27 Educational Simulation).

> **For Recruiters & Hiring Managers:** Click **Launch Live Demo** above to try PaperTrail directly in your browser. No login or setup is required. Open **Reviewer Mode (Portfolio Demo)** on the Hub to seed deterministic sample progress across all 7 practice cases + the 2-Turn Day 1 → Day 5 Capstone and inspect the 6-pillar **Skills Progress Overview** immediately. All client records, figures, and tickets are 100% fictional and unbranded.

<!-- Optional: Save a screenshot of PaperTrail at docs/preview.png and uncomment the line below -->
<!-- ![PaperTrail Preview](docs/preview.png) -->

---

### The Training Problem It Solves
Financial planning administration errors rarely come from not knowing how to click a portal button — they happen when an admin misses a prerequisite gate check, fails to quarantine misfiled PII, triggers an irreversible transaction out of sequence, or crosses an onshore/offshore compliance boundary. This workbench lets trainees practice those judgment calls safely before handling live client requests.

### Included Operational Scenarios (`FY2026–27`)
**7 Moodle 4.5 Single-SCO Practice Cases (`ticket-01`..`07`):**
1. **Pre-Advice Execution Gate Checks (`ticket-01`):** Verifying CRM records, certified ID, binding death benefit nominations (BDBN), and legacy super insurance flags before advice starts.
2. **Superannuation Rollover & Sequencing (`ticket-02`):** Navigating underwriting holds, retention floors, and Section 290-170 Notice of Intent sequencing to prevent irreversible client harm.
3. **Wrap, Fee Consent & Boundary Triage (`ticket-03`):** Identifying written ongoing fee consent requirements, wrap cash reserves, and onshore adviser escalation boundaries.
4. **Document Filing, Naming Hygiene & Wrong-Client PII Quarantine (`ticket-04`):** Batch-triaging portal uploads, holding uncertified IDs and unwitnessed BDBNs, and quarantining third-party personal data under Australian Privacy Act / NDB rules.
5. **Pre-Advice Product Research & Data Pack Prep (`ticket-05`):** Compiling verified current PDS facts, flagging frozen illiquid property funds and expired ATOIs, and escalating direct client switching-advice emails.
6. **Investment & Retail Insurance Application QA (`ticket-06`):** Auditing draft applications against a signed SOA — catching super Own-Occupation TPD SIS breaches, premium/waiting-period mismatches, superseded PDSs, and blank health questions under the **Duty to Take Reasonable Care Not to Make a Misrepresentation (s20B *Insurance Contracts Act*)**.
7. **Specialist Lodgments (`ticket-07`):** Auditing an Off-Market ASX share transfer (beneficial ownership/CGT parity, active DRP, 2019 cost base) and a Year 4 Investment Bond top-up against the **s26AH 125%** rule.

**Standalone Portfolio Capstone (`!isScorm` only):**
- **Day 1 → Day 5 Linked 2-Turn Cascade (`pf-2turn-01`):** Day 1 pre-lodgment rollover & SuperStream USI decisions lock read-only and deterministically inject fallout (or clean-path confirmations) into a mandatory Day 5 underwriting counter-offer curveball (+25% loading, spinal exclusion, and direct client advice email), with a full Turn-by-Turn Audit Trail.

### Instructional & Technical Design Highlights
- **Critical-Harm Scoring Safeguards:** Deterministic rubric (`30 / 45 / 25` Moodle; `50 / 50` Capstone) requiring an `80%` pass mark with a `65%` auto-cap (`Math.min(raw, 65)`) if any serious compliance mistake is triggered.
- **Plain-English, Learner-First UX:** Built with clear orientation cues, a transient **33-term AU Financial Planning Glossary**, polymorphic keyboard-first Stage 2 primitives (zero drag-and-drop), and anti-spoiler progressive feedback.
- **Dual-Brand Token Architecture & Moodle 4.5 SCORM 1.2 Isolation:** Zero-CDN static Vite + React bundle using *Editorial Midnight & Champagne* tokens on GitHub Pages (`src/styles/theme.portfolio.css`) and swapping to a gitignored local SCORM theme on `VITE_BUILD_TARGET=scorm`. Emits **8 SCORM 1.2 ZIPs** (`7` Single-SCOs + `1` Trainer Walkthrough Hub) with compact `cmi.suspend_data` (`<= 700` chars), best-score-wins latching, and automated Tier-2 sentinel & brand-leak checks.

### Built By
**Justin Carlo Yebes** — Training Specialist, Moodle LMS Admin & Australian Paraplanner  
[Portfolio Hub](https://github.com/justindevwork) | [LinkedIn](https://www.linkedin.com/in/justincarloyebes/)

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
# Enforces Zero-CDN, Tier-2 sentinel leak checks, CSS fence guard, and branded safety by default
# (pass --allow-unbranded only if intentionally building without src/styles/theme.scorm.local.css)
npm run package:scorm
npm run package:scorm:branded
```

---

## Build Targets & Dual-Brand Token Swap

| Variable | Values | Effect |
| :--- | :--- | :--- |
| `VITE_SCO_TICKET` | `ticket-01`..`ticket-07` (unset = Hub) | Boots directly into the assigned Single-SCO ticket with zero Hub UI or `← All Cases` button. |
| `VITE_SCO_DEMO_HUB` | `true` (unset = normal mode) | Builds `au-fp-admin-wb-v1-hub-demo.zip`: runs the 7-case Walkthrough Hub inside Moodle as an ungraded, completion-only SCO with in-memory state and zero `localStorage` usage. |
| `VITE_BUILD_TARGET` | `scorm` (unset = public portfolio build) | Tree-shakes all Tier 2 modules (`src/features/portfolio/`, `pf-2turn-01.json`) out of SCORM bundles, enforces a fail-closed blocking banner if launched without `window.API` (zero silent `localStorage` fallback), and swaps `virtual:scorm-theme` to gitignored `src/styles/theme.scorm.local.css` (enforced by default in `package-scorm.mjs` unless `--allow-unbranded` is passed). |

---

## Documentation & Governance

- **Architecture & Locked Decisions:** [`DECISIONS.md`](DECISIONS.md)
- **Facilitator Guide & Moodle 4.5 Settings:** [`docs/FACILITATOR_BRIEF.md`](docs/FACILITATOR_BRIEF.md)
- **GitHub Pages CI Workflow:** [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
- **Disclaimer:** Synthetic FY2026–27 Educational Simulation — Not Financial Advice.

---

## Part of the Advice Ops Training Suite

- **PaperTrail** *(this repo)* — *Australian Financial Planning Admin Simulator*
  - Interactive operations simulator for pre-advice file checks, super rollovers, and implementation compliance QA. ([Live Demo](https://justindevwork.github.io/fpadmin-workflow-sim/))
- **PlanCheck** — *Australian Paraplanning QA Simulator*
  - Interactive pre-vetting simulator for spotting strategy, modelling, and compliance flaws before advice sign-off. ([Live Demo](https://justindevwork.github.io/advice-qa-simulator/))
- **RuleShift** *(upcoming)* — *Annual Regulatory Rollover & Safety-Check Tool*
  - Zero-install browser utility for rolling over financial year dates, statutory caps, and validated Moodle SCORM packs.
