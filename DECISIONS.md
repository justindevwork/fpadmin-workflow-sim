# Architecture & Product Decisions (`DECISIONS.md`)

**Project:** AU FP Admin Operations Workbench (`v1.0.0`)
**Synthetic Practice Identity:** Harbourview Advice Operations (`FY2026–27` Educational Simulation — Not Financial Advice)
**Active Schema Version:** `schemaVersion: 1` (`src/domain/schema.ts`)

This log records locked architectural, curriculum, scoring, SCORM 1.2, and theming decisions for `v1.0`. Do not modify locked invariants without an explicit schema bump and regression test update.

---

## 1. Identity, Repo Separation & Neutral Public Surface

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-01** | **Standalone Sibling Repository** | Strictly decoupled from sibling simulators. Never reuse manifest IDs, SCO IDs, or `localStorage` prefixes (`fp_admin_wb_v1_<ticketId>`). |
| **DEC-02** | **100% Neutral Public Repository** | Committed files, `src/styles/theme.css`, `README.md`, `docs/FACILITATOR_BRIEF.md`, and default `npm run build` (`dist/`) contain zero company names, logos, internal URLs, or brand files. |
| **DEC-03** | **SCORM-Only Local Brand Override** | `vite.config.ts` resolves virtual module `virtual:scorm-theme` to gitignored `src/styles/theme.scorm.local.css` (`*.local.css` ignored in `.gitignore`) **only** when `VITE_BUILD_TARGET=scorm` and the local file exists; falls back cleanly to neutral `src/styles/theme.css` when absent. |
| **DEC-04** | **Zero-CDN & `$0` Static Hosting** | System font stacks only, zero external scripts/CSS/fonts, zero API keys, and zero server runtime. Enforced by `scripts/check-zero-cdn.mjs` in CI and inside `scripts/package-scorm.mjs`. |

---

## 2. Domain Model, Schema & Scoring Invariants (`src/domain/`)

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-05** | **Schema Version & Short IDs (`schemaVersion: 1`)** | Every cartridge (`src/data/ticket-01.json`..`03.json`) and persisted payload stamps `schemaVersion: 1` (`v: 1`). All internal item IDs (`d*`, `c*`, `o*`, `s*`, `b*`, `f*`, `ch*`) are `<= 4` chars to stay strictly within the SCORM 1.2 suspend-data budget. |
| **DEC-06** | **Deterministic `30 / 45 / 25` Weights & `80%` Pass** | Step 1 = `30` pts (`10` disposition + `20` blockers minus false-positive penalty, clamped at `0`); Step 2 = `45` pts (`25` config fields + `20` exact 4-step order); Step 3 = `25` pts (`8` recipient + `7` boundary rule + `10` mandatory facts minus extras, clamped at `0`). Pass requires `finalScore >= 80` and zero Critical Harm triggers. |
| **DEC-07** | **65% Critical Harm Auto-Cap (`Math.min(raw, 65)`)** | Triggering any serious compliance rule caps `finalScore` at `Math.min(rawScore, 65)` and forces `passed = false`. Scores already below `65` stay at their raw score (never raised to `65`). |
| **DEC-08** | **Progressive Answer Reveal** | Attempt 1 fail renders `attempt1_summary` (stage percentages + hint-only risk pointers; exact answers and sample escalation note locked). Attempt 1 pass or Attempt 2+ unlocks `full` reveal permanently for that ticket. |
| **DEC-09** | **Frozen Submit Gate (`AUD-01`..`AUD-06`)** | Submit requires disposition + `>= 1` defect (Step 1), all config fields valid & within `[min, max]` + 4 distinct sequence steps (Step 2), and recipient + boundary rule + `>= 1` fact point (Step 3). Strict numeric `0` is preserved and never coerced to `null`. |
| **DEC-10** | **Build-Time Cartridge & Compliance Linter** | `src/domain/validateCartridge.ts` enforces 25-pt Stage 2 config sum, shuffled `sequenceSteps` display order (`!== correctSequenceOrder`), `Tab 1/2/3:` evidence anchors, and rejects banned compliance/brand tokens (`Fee Disclosure Statement`, `FDS`, `RITC`, `Xtools+`, `WealthSolver`, `Risk Researcher`). |

---

## 3. Persistence, SCORM 1.2 Runtime & Moodle 4.5 Packaging

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-11** | **Strict SCORM vs. `localStorage` Isolation** | `src/storage/runtimeStore.ts` detects `window.API` (via `findScorm12Api`). When SCORM is active, **100%** of persistence routes through SCORM with **zero** `localStorage` reads/writes. When absent (GitHub Pages / local browser), **100%** routes to `localStorage` (`fp_admin_wb_v1_<ticketId>`). |
| **DEC-12** | **Compact `cmi.suspend_data` & Cross-Ticket Quarantine** | `src/domain/suspendCodec.ts` serializes compact JSON (`v`, `tid`, `a`, `b`, `p`, `r`, `d`, `ls?`) with worst-case lengths of `401` (`ticket-01`), `373` (`ticket-02`), and `409` (`ticket-03`) chars (`<= 700` design target; `<= 1,500` hard ceiling). Corrupt JSON or mismatched `tid` fails closed and quarantines safely without throwing. |
| **DEC-13** | **Pre-Attempt-1 Suppression, Incomplete-Until-Passed & Best-Score-Wins Latch** | Before Attempt 1 submission, `cmi.core.lesson_status = 'incomplete'` and `cmi.core.score.raw` is omitted (never writes `0` prematurely). Failed attempts keep `lesson_status = 'incomplete'` (never `'failed'`) to prevent Moodle 4.5 Review Mode lockouts on cross-session retries under `Force new attempt = No`. On load, `scormAdapter.ts` hydrates `bestScore`/`bestPassed`/`revealLevel` from `cmi.core.score.raw` + `cmi.core.lesson_status` even when `cmi.suspend_data` is empty or quarantined, and warns when `cmi.core.lesson_mode === 'review'`. On submission, it enforces a two-layer best-score-wins latch and re-encodes `cmi.suspend_data` with latched `bestScore`/`bestPassed`/`revealLevel` before commit so neither retries nor corruption can downgrade a prior higher score or `passed` status. |
| **DEC-14** | **SCORM `Start Over` Preserves Grade Latch** | Under Moodle's `Force new attempt = No`, `Start Over` in graded SCORM mode clears only `draft` while preserving `attempts`, `bestScore`, `bestPassed`, `revealLevel`, and `lastSubmitted`. Standalone `localStorage` mode performs a full per-ticket reset. |
| **DEC-15** | **Dual-Target Builds + 4 SCORM 1.2 ZIPs (`masteryScore: null`)** | Default `npm run build` ships the neutral Standalone 3-Ticket Hub. `npm run package:scorm` (`scripts/package-scorm.mjs`) builds 4 isolated Moodle 4.5 SCORM 1.2 ZIPs in `release/` (`base: './'`, lowercase `adlcp:scormtype="sco"`, `<adlcp:masteryscore>` omitted on all 4 packages so Moodle cannot flip `'incomplete'` to `'failed'`): 3 graded learner Single-SCOs (`VITE_SCO_TICKET=ticket-01..03`, `AU_FP_ADMIN_WB_V1_TICKET_01..03`, zero Hub UI) + 1 trainer-only ungraded Walkthrough Hub (`VITE_SCO_DEMO_HUB=true`, `AU_FP_ADMIN_WB_V1_HUB_DEMO`, `completed` handshake, in-memory per-ticket state). Use `npm run package:scorm:branded` (`--require-brand`) to fail closed if `src/styles/theme.scorm.local.css` is missing or empty. |

---

## 4. UX Craft & Explicit Out-of-Scope Cuts

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-16** | **Novice Cold-Start Onboarding (Transient Only)** | `CaseBriefingModal` (auto-opens only when `attempts === 0` and draft is blank), `AuTermsDrawer` (`24` zero-spoiler AU terms across 3 categories), dismissible workflow strip, and visited-tab checkmarks live strictly in transient React state (never persisted to `cmi.suspend_data` or `localStorage`). |
| **DEC-17** | **Accessibility & Plain-English Anti-Spoiler UX** | Hide internal enum codes (`EN/PH/FH/RP`, `CSM/ADV/PP/CL`) from visible radio cards; resolve human-readable labels in `ResultsPanel`. Never apply `background-color` directly to native `<select>` elements (use `.wb-select-shell`). Target `1366×768` desktop split-pane with zero horizontal overflow. |
| **DEC-18** | **Permanent Out-of-Scope Cuts (v1.0)** | No drag-and-drop step sequencing (Citrix/VDI & accessibility ban — dropdowns + up/down buttons only); no free-text grading or live LLM calls; no pixel-cloned 40-field provider PDFs; no licensee-specific GST/RITC traps or pre-2025 FDS terminology; no paraplanning modelling tools; no Moodle REST API auto-provisioning hooks. |
