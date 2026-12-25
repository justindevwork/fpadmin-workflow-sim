# Phase 1 → Phase 2/3 Handoff Contract (`HANDOFF_P1_TO_P2.md`)

**Project:** AU FP Admin Operations Workbench (`v2.0.0`)
**Synthetic Practice Identity:** Harbourview Advice Operations (`FY2026–27` Educational Simulation — Not Financial Advice)
**Status:** Phase 1 Complete & Signed Off (6/6 Acceptance Gates Passed)
**Transition:** Phase 1 (Locked Schemas, Codec Math, Rubrics, Dual-Brand Spec & 32-Case Eval Matrix) → **Phase 2/3 (Antigravity Vertical-Slice Implementation, Automated QA & SCORM 1.2 Packaging)**

---

## 1. Frozen Phase 1 Specification Artifacts

All implementation must conform verbatim to these frozen Phase 1 specs:

1. `DECISIONS.md` (`DEC-01`..`DEC-19`, including updated Dual-Brand `DEC-02`, `DEC-03`, and new `DEC-19`)
2. `docs/SCHEMA_AND_CODEC_V2.md` (Polymorphic `schemaVersion: 2`, `PortfolioTwoTurnCartridge`, `v: 1` + `v: 2` `suspendCodec`, worst-case byte proofs `<= 700` chars, updated `validateCartridge.ts` linter)
3. `docs/RUBRICS_V2.md` (`ticket-04`..`ticket-07` complete FY2026–27 rubrics + 9 new `AuTermsDrawer` definitions)
4. `docs/RUBRICS_PF_2TURN.md` (`pf-2turn-01` Turn 1 → Turn 2 consequence matrix, mandatory Day 5 counter-offer curveball, Turn-by-Turn Audit Trail)
5. `docs/EVAL_MATRIX_V2.md` (`20` new eval cases + `12` frozen v1.0 cases = `32` deterministic tests + Novice Cold-Start Jargon Scrub)
6. `docs/portfolio-brand-guide.md` (Committed Public Portfolio Brand — *Editorial Midnight & Champagne*)

---

## 2. Locked v2.0 Non-Negotiables (Antigravity Must NOT Violate)

* **Backward Compatibility (`v1.0` Frozen):**
  * Never alter `<item identifier="...">` on `AU_FP_ADMIN_WB_V1_TICKET_01..03` or `AU_FP_ADMIN_WB_V1_HUB_DEMO`.
  * Keep `ticket-01.json`..`ticket-03.json` at `schemaVersion: 1` and all 12 v1.0 eval cases (`EVAL-01A`..`EVAL-03D`) passing verbatim.
  * `decodeSuspendData()` must decode legacy `v: 1` payloads on `ticket-01..03` with zero false quarantine and keep `fp_admin_wb_v1_<ticketId>` `localStorage` keys intact.
* **Dual-Brand Split & Token-Only Styling (`DEC-02`, `DEC-03`, `DEC-19`):**
  * **Public / GitHub Pages Build (`npm run build`):** Uses committed *Editorial Midnight & Champagne* tokens (`src/styles/theme.portfolio.css` — `#1E1B2E`, `#43307A`, `#6D4CC2`, `#FDE68A` on dark surfaces only, `#A78BFA`, `#5B586E`, `#FFFFFF` / `#F9F8FC` / `#F3F2F7` / `#E4E2EC`). Contains zero company names, logos, or company brand hexes.
  * **Branded SCORM 1.2 Build (`npm run package:scorm:branded`):** Swaps the active token module at build time via `VITE_BUILD_TARGET=scorm` to gitignored `src/styles/theme.scorm.local.css`. Fails closed if the local file is missing/empty OR if portfolio brand hexes (`#43307A`, `#6D4CC2`, `#FDE68A`) leak into branded SCORM CSS/JS assets.
  * **Zero Hardcoded Brand Hexes in JSX:** Components must reference CSS custom properties (`var(--brand-*)` / semantic theme classes) exclusively—never inline hex Tailwind classes like `bg-[#43307A]`—so token swapping re-themes 100% of the UI automatically.
  * **Protected Semantic Status Colors:** Preserve `#15803D` (Success/Pass), `#B45309` (Warning/Partial), and `#B91C1C` (Error/Fail) across both themes. Always pair color with explicit text labels/icons.
* **SCORM 1.2 & Moodle 4.5 Guardrails (`DEC-11`..`DEC-15`):**
  * Emit **8 SCORM 1.2 ZIPs** in `release/`: `7` graded Single-SCOs (`AU_FP_ADMIN_WB_V1_TICKET_01..03`, `AU_FP_ADMIN_WB_V2_TICKET_04..07`) + `1` ungraded Trainer Walkthrough Hub (`AU_FP_ADMIN_WB_V1_HUB_DEMO` expanded in-memory to all 7 Moodle tickets, zero `localStorage`, zero Tier 2).
  * Omit `<adlcp:masteryscore>` on all 8 ZIPs (`masteryScore: null`). Never emit `lesson_status = "failed"` (keep `'incomplete'` until passed). Retain pre-Attempt-1 `score.raw` suppression, two-layer monotonic gradebook latching, draft-only SCORM `Start Over`, `lesson_mode === 'review'` warning, and synchronous unload flush.
  * Worst-case saturated `cmi.suspend_data` must stay `<= 700` chars (`< 1,500` ceiling), verified programmatically inside `validateCartridge.ts`.
* **Tier 2 (`!isScorm`) Isolation Boundaries:**
  * Isolate `pf-2turn-01` (`localStorage` key `fp_admin_wb_v2_pf_pf-2turn-01`, `revealMode: 'progressive'` + 1-click unlock in Reviewer Peek), **Skills Progress Overview** (6-Pillar Competency Dashboard), and **Reviewer Mode (Portfolio Demo)** (with *Load Sample Progress*) strictly inside `src/features/portfolio/` and `src/data/portfolio/pf-2turn-01.json`.
  * Gate all Tier 2 imports behind `import.meta.env.VITE_BUILD_TARGET !== 'scorm'` AND runtime `!isScorm`.
  * Extend `scripts/package-scorm.mjs` to fail closed if any SCORM `dist/` file contains Tier 2 sentinels (`pf-2turn-01`, `fp_admin_wb_v2_pf_`, `ReviewerPeek`, `Load Sample Progress`, `CompetencyDashboard`).
* **Compliance Linter & Novice UX Invariants:**
  * Ban `/\bDuty of Disclosure\b/i` across full serialized cartridge JSON alongside v1 banned tokens (`Fee Disclosure Statement`, `FDS`, `RITC`, `Xtools+`, `WealthSolver`, `Risk Researcher`, brand tokens). Use **Duty to Take Reasonable Care Not to Make a Misrepresentation** (s20B *Insurance Contracts Act*) affirmatively.
  * Enforce Dual-Label separation (`internalKey` vs. plain-English `learnerLabel`) and zero drag-and-drop (`1366×768` keyboard-first desktop layout, `.wb-select-shell` wrappers).
  * Keep `CaseBriefingModal`, `AuTermsDrawer` (`33` terms), workflow strip, and visited-tab checkmarks strictly transient (zero persistence).

---

## 3. Target Repository Architecture (Additive Map)

```text
src/
  domain/
    schema.ts                  # Extend with schemaVersion: 2, DualLabel, polymorphic Stage2Spec, PortfolioTwoTurnCartridge
    evaluator.ts               # Extend Stage 2 scoring (batch_triage_table, form_audit_inspector) + evaluatePortfolioTwoTurn()
    suspendCodec.ts            # Backward-compatible v: 1 + v: 2 ('cs' | 'bt' | 'fa') codec + quarantine checks
    validateCartridge.ts       # Add v2 linter rules, Duty of Disclosure ban, reserved 'ok'/'f' check, <=700-char test, portfolio validator
  data/
    ticket-01.json..03.json    # FROZEN (schemaVersion: 1 — zero edits)
    ticket-04.json..07.json    # NEW (schemaVersion: 2 per docs/RUBRICS_V2.md)
    auTerms.ts                 # Add 9 new plain-English glossary terms (24 -> 33)
    portfolio/
      pf-2turn-01.json         # NEW Tier 2 only (per docs/RUBRICS_PF_2TURN.md)
  styles/
    theme.css                  # Base semantic CSS structure consuming var(--brand-*) tokens (zero hardcoded brand hexes)
    theme.portfolio.css        # NEW committed Personal Portfolio tokens (Editorial Midnight & Champagne)
    theme.scorm.local.css      # GITIGNORED local company SCORM tokens (swapped in on VITE_BUILD_TARGET=scorm)
  components/
    stage2/
      BatchTriageTable.tsx     # NEW 2-column keyboard-first table inside .wb-select-shell
      FormAuditInspector.tsx   # NEW stacked radio + conditional inline reason dropdown
  features/
    portfolio/                 # STRICTLY !isScorm (tree-shaken out of SCORM builds)
      TwoTurnWorkbench.tsx     # Day 1 lock -> Day 5 fallout banner -> Turn-by-Turn Audit Trail
      CompetencyDashboard.tsx  # 6-Pillar "Skills Progress Overview"
      ReviewerPeekDrawer.tsx   # "Reviewer Mode (Portfolio Demo)" + Load Sample Progress + 1-click reveal
      sampleProgress.ts        # Deterministic sample data for portfolio reviewers
scripts/
  package-scorm.mjs            # Emit 8 ZIPs + Zero-CDN + Tier-2 Sentinel Leak Check + Brand-Swap Check (--require-brand)
  check-zero-cdn.mjs           # Retain zero-CDN enforcement
tests/
  eval-v1.test.ts              # FROZEN 12 cases (EVAL-01A..EVAL-03D)
  eval-v2.test.ts              # NEW 20 cases (EVAL-04A..EVAL-07D, EVAL-PF1A..EVAL-PF1D) + linter & codec proofs