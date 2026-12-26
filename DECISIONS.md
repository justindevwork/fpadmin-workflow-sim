# Architecture & Product Decisions (`DECISIONS.md`)

**Project:** PaperTrail — Australian Financial Planning Admin Simulator (`v2.0.0`) *(formerly AU FP Admin Operations Workbench)*
**Synthetic Practice Identity:** Harbourview Advice Operations (`FY2026–27` Educational Simulation — Not Financial Advice)
**Active Schema Versions:** `schemaVersion: 1` (frozen `ticket-01..03`) & `schemaVersion: 2` (`ticket-04..07` + Tier 2 `pf-2turn-01`)

This log records locked architectural, curriculum, scoring, SCORM 1.2, dual-brand theming, and Tier 2 isolation decisions through `v2.0`. Do not modify locked invariants without an explicit schema bump and regression test update.

---

## 1. Identity, Repo Separation & Dual-Brand Token Architecture

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-01** | **Standalone Sibling Repository** | Strictly decoupled from sibling simulators. Never reuse manifest IDs, SCO IDs, or `localStorage` prefixes (`fp_admin_wb_v1_<ticketId>`, `fp_admin_wb_v2_pf_<scenarioId>`). |
| **DEC-02** | **100% Public-Safe Repository & Portfolio Identity** | Committed files, `README.md`, `docs/FACILITATOR_BRIEF.md`, and default `npm run build` (`dist/`) contain zero company names, logos, internal URLs, or company brand hexes. Public/GitHub Pages builds load committed `src/styles/theme.portfolio.css` (*Editorial Midnight & Champagne*: `#1E1B2E`, `#43307A`, `#6D4CC2`, `#FDE68A` on dark surfaces only, `#A78BFA`, `#5B586E`, 90/10 paper surfaces). |
| **DEC-03** | **SCORM-Only Local Brand Override (Branded Safety Default)** | `vite.config.ts` resolves virtual module `virtual:scorm-theme` to gitignored `src/styles/theme.scorm.local.css` (`*.local.css` ignored in `.gitignore`) **only** when `VITE_BUILD_TARGET=scorm` and the local file is present and non-empty. `scripts/package-scorm.mjs` enforces branded safety **by default** (rejecting missing/empty/markdown-fenced `theme.scorm.local.css` and failing closed if `#43307A`, `#6D4CC2`, or `#FDE68A` leak into SCORM CSS/JS assets); pass `--allow-unbranded` only for an explicit neutral fallback. |
| **DEC-04** | **Zero-CDN & `$0` Static Hosting** | System font stacks only, zero external scripts/CSS/fonts, zero API keys, and zero server runtime. Enforced by `scripts/check-zero-cdn.mjs` in CI and inside `scripts/package-scorm.mjs`. |
| **DEC-19** | **Token-Only UI Chrome & Protected Status Palette** | Zero hardcoded decorative brand hexes in `.tsx` components—all chrome consumes `var(--brand-*)` CSS custom properties. `--brand-highlight` is restricted strictly to dark `--brand-ink` / `--brand-primary` surfaces. Protected semantic status colors (`#15803D`, `#B45309`, `#B91C1C`) remain invariant across both themes, always paired with text/icons. Enforce `tabular-nums` and `@media (prefers-reduced-motion: reduce)`. |

---

## 2. Domain Model, Polymorphic Schema & Scoring Invariants (`src/domain/`)

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-05** | **Dual Schema Versions, Polymorphic Stage 2 & Dual-Label Separation** | Frozen `ticket-01..03` remain `schemaVersion: 1` (`config_and_sequence`). New `ticket-04..07` stamp `schemaVersion: 2` with polymorphic Stage 2 primitives (`batch_triage_table` for `ticket-04..05`; `form_audit_inspector` for `ticket-06..07`) and `DualLabel` (`internalKey` vs. plain-English `learnerLabel`). Tier 2 `pf-2turn-01` uses `PortfolioTwoTurnCartridge` (`schemaVersion: 2`, `tier2Only: true`). All internal IDs are `1..4` chars. |
| **DEC-06** | **Deterministic `30 / 45 / 25` Moodle Weights & `50 / 50` Portfolio Capstone** | Moodle `ticket-01..07`: Step 1 = `30` pts (`10` disposition + `20` blockers minus false positives, clamped at `0`); Step 2 = `45` pts (`config_and_sequence`: `25` config + `20` exact 4-step order; `batch_triage_table`: independent per-cell scoring summing to `45`; `form_audit_inspector`: detect + reason partial credit on defects, clean-pass credit on clean items, summing to `45`); Step 3 = `25` pts (`8` recipient + `7` boundary rule + `10` mandatory facts minus extras, clamped at `0`). Capstone `pf-2turn-01`: Turn 1 (`50` pts: `15+20+15`) + Turn 2 (`50` pts: `15+20+15`, branch-invariant denominators) = `100` pts. Pass requires `finalScore >= 80` and zero Critical Harm triggers. |
| **DEC-07** | **65% Critical Harm Auto-Cap (`Math.min(raw, 65)`)** | Triggering any serious compliance rule caps `finalScore` at `Math.min(rawScore, 65)` and forces `passed = false`. Scores already below `65` stay at their raw score (never raised to `65`). |
| **DEC-08** | **Progressive Answer Reveal** | Attempt 1 fail renders `attempt1_summary` (stage percentages + zero-spoiler Tab hints; exact answers and sample escalation note locked). Attempt 1 pass or Attempt 2+ unlocks `full` reveal permanently. On standalone `pf-2turn-01`, **Reviewer Mode** also offers a 1-click audit-trail unlock without altering grading logic. |
| **DEC-09** | **Frozen Submit Gate** | Submit requires disposition + `>= 1` defect (Step 1), completed/valid Step 2 inputs (all config fields within `[min, max]` + 4 distinct steps; OR every triage cell selected; OR every audit item `'ok'` or `'flag'` with valid `reasonId`), and recipient + boundary rule + `>= 1` fact point (Step 3). Strict numeric `0` is preserved and never coerced to `null`. |
| **DEC-10** | **Build-Time Cartridge & Compliance Linter** | `src/domain/validateCartridge.ts` enforces 45-pt Stage 2 totals, shuffled `sequenceSteps` (`!== correctSequenceOrder`), `Tab 1/2/3:` anchors, Dual-Label hygiene, reserved form-audit reason ID ban (`'ok'`, `'f'`), `>= 3` `reasonOptions` anti-spoiler parity across every item (including clean items), automated worst-case `<= 700`-char `cmi.suspend_data` check, and bans compliance/brand tokens including **`/\bDuty of Disclosure\b/i`** (use affirmative s20B **Duty to Take Reasonable Care Not to Make a Misrepresentation**). |

---

## 3. Persistence, SCORM 1.2 Runtime, Tier 2 Isolation & Moodle 4.5 Packaging

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-11** | **Strict SCORM Fail-Closed Isolation & `localStorage` Boundaries** | When `window.API` is detected (`findScorm12Api`), **100%** of persistence routes through SCORM with **zero** `localStorage` reads/writes and all Tier 2 modules suppressed. When `VITE_BUILD_TARGET=scorm` is launched without `window.API` (e.g., broken/timed-out LMS popup), `runtimeStore.ts` enters `scorm_unavailable` and `App.tsx` renders a fail-closed blocking banner with **zero** silent `localStorage` fallback. Tier 2 code (`src/features/portfolio/`, `src/data/portfolio/pf-2turn-01.json`) is gated behind both `import.meta.env.VITE_BUILD_TARGET !== 'scorm'` and runtime `!isScorm`, persisting exclusively to `fp_admin_wb_v2_pf_<scenarioId>` with an automatic in-memory fallback if `localStorage` throws. |
| **DEC-12** | **Compact `cmi.suspend_data` (`v: 1` + `v: 2`) & Quarantine** | `src/domain/suspendCodec.ts` preserves legacy `v: 1` verbatim on `ticket-01..03` (zero false quarantine, no `m` key) and emits `v: 2` with `m: 'cs' \| 'bt' \| 'fa'` on `ticket-04..07`. Worst-case saturated lengths across all 7 Moodle tickets stay `373–446` chars (`<= 700` target; `<= 1,500` ceiling). Corrupt JSON, mismatched `tid`, mismatched `m`, or invalid reason IDs fail closed and quarantine safely. |
| **DEC-13** | **Pre-Attempt-1 Suppression, Incomplete-Until-Passed & Best-Score-Wins Latch** | Before Attempt 1 submission, `cmi.core.lesson_status = 'incomplete'` and `cmi.core.score.raw` is omitted (never writes `0` prematurely). Failed attempts keep `lesson_status = 'incomplete'` (never `'failed'`) to prevent Moodle 4.5 Review Mode lockouts under `Force new attempt = No`. On load, `scormAdapter.ts` hydrates `bestScore`/`bestPassed`/`revealLevel` from LMS `score.raw` + `lesson_status`, warns on `lesson_mode === 'review'`, and enforces a two-layer read-before-write best-score-wins latch re-encoding latched values into `cmi.suspend_data`. |
| **DEC-14** | **SCORM `Start Over` Preserves Grade Latch** | Under Moodle's `Force new attempt = No`, `Start Over` in graded SCORM mode clears only `draft` while preserving `attempts`, `bestScore`, `bestPassed`, `revealLevel`, and `lastSubmitted`. Standalone `localStorage` mode performs a full per-ticket reset. |
| **DEC-15** | **Dual-Target Builds + 8 SCORM 1.2 ZIPs (`masteryScore: null`)** | Default `npm run build` ships the Standalone Portfolio Showcase (7 Moodle cases + Tier 2 `pf-2turn-01` Capstone + 6-pillar Skills Progress Overview + Reviewer Mode). `npm run package:scorm` / `npm run package:scorm:branded` (`scripts/package-scorm.mjs`) builds **8 isolated Moodle 4.5 SCORM 1.2 ZIPs** in `release/` (`base: './'`, lowercase `adlcp:scormtype="sco"`, `<adlcp:masteryscore>` omitted, automated zero-CDN + Tier 2 sentinel leak checks + default-on branded CSS fence & portfolio-hex leak checks): `3` frozen v1.0 Single-SCOs (`AU_FP_ADMIN_WB_V1_TICKET_01..03`), `4` v2.0 Single-SCOs (`AU_FP_ADMIN_WB_V2_TICKET_04..07`), and `1` ungraded Trainer Walkthrough Hub (`AU_FP_ADMIN_WB_V1_HUB_DEMO`, covering all 7 Moodle cases in memory). Pass `--allow-unbranded` only if an unbranded SCORM fallback is explicitly desired. |

---

## 4. UX Craft & Explicit Out-of-Scope Cuts

| ID | Decision | Rationale & Guardrail |
| :--- | :--- | :--- |
| **DEC-16** | **Novice Cold-Start Onboarding & 33-Term Glossary (Transient Only)** | `CaseBriefingModal` (auto-opens only when `attempts === 0` and draft is blank), `AuTermsDrawer` (`33` plain-English AU terms in `src/data/auTerms.ts`), dismissible workflow strip, and visited-tab checkmarks live strictly in transient React state (never persisted to `cmi.suspend_data` or `localStorage`). |
| **DEC-17** | **Accessibility & Plain-English Anti-Spoiler UX** | Hide internal enum codes (`EN/PH/FH/RP`, `CSM/ADV/PP/CL`, `CF1/CF2/CF3`, `snake_case` pillar keys) from visible cards/labels. Never apply `background-color` directly to native `<select>` elements (use `.wb-select-shell`). Target `1366×768` desktop split-pane with zero horizontal overflow. |
| **DEC-18** | **Permanent Out-of-Scope Cuts** | No drag-and-drop step sequencing (Citrix/VDI & accessibility ban — dropdowns + up/down buttons only); no free-text grading or live LLM calls; no pixel-cloned 40-field provider PDFs; no licensee-specific GST/RITC traps or pre-2025 FDS terminology; no paraplanning modelling tools; no Moodle REST API auto-provisioning hooks. |
