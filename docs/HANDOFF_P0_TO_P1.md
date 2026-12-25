# Phase 0 → Phase 1 Handoff Contract (`HANDOFF_P0_TO_P1.md`)

**Project:** AU FP Admin Operations Workbench (v2.0)
**Synthetic Practice Identity:** Harbourview Advice Operations (`FY2026–27` — Educational Simulation, Not Financial Advice)
**Status:** Phase 0 Grounding Complete & Locked
**Transition:** Phase 0 (Scope, Multi-Expert Stress-Test & Risk Gating) → **Phase 1 (Schema v2, Codec Math, Compliance Rubrics, Novice Copy & Deterministic Eval Matrix)**

---

## 1. Locked Decisions & Non-Negotiables

The receiving Phase 1 session is forbidden to alter these invariants:

* **Single Neutral Repo & `$0` Static Hosting:** Extend `au-fp-admin-operations-workbench` with zero external CDNs, zero API keys, zero server runtime, and zero company/client brand strings in committed files or `dist/`. Keep local branding strictly in gitignored `src/styles/theme.scorm.local.css` (`VITE_BUILD_TARGET=scorm`).
* **Frozen v1.0 Backward Compatibility:**
  * Never modify `<item identifier="...">` on `AU_FP_ADMIN_WB_V1_TICKET_01..03` or `AU_FP_ADMIN_WB_V1_HUB_DEMO`.
  * Keep all 12 v1.0 eval cases (`EVAL-01A`..`EVAL-03D`) passing verbatim.
  * Keep `fp_admin_wb_v1_<ticketId>` `localStorage` keys intact for standard tickets and ensure `decodeSuspendData()` decodes legacy `v: 1` payloads cleanly without false quarantine.
* **SCORM 1.2 & Moodle 4.5 Guardrails (DEC-11..DEC-15):**
  * New graded Single-SCO IDs: `AU_FP_ADMIN_WB_V2_TICKET_04` through `AU_FP_ADMIN_WB_V2_TICKET_07`.
  * Omit `<adlcp:masteryscore>` on all SCORM packages (`masteryScore: null`). Never emit `lesson_status = "failed"` (keep `"incomplete"` until passed to prevent Moodle Review Mode lockouts under `Force new attempt = No`).
  * Preserve two-layer read-before-write monotonic gradebook latching, draft-only `Start Over` in SCORM, zero `localStorage` when `window.API` is active, and `cmi.suspend_data` worst-case length `<= 700` chars (`< 1,500` hard ceiling).
* **Scoring & Instructional Invariants:**
  * Retain `30 / 45 / 25` stage weights, `80%` pass threshold, `65%` Critical Harm cap (`Math.min(rawScore, 65)`), and Progressive Answer Reveal (`attempt1_summary` vs. `full`) across all Moodle tickets (`ticket-01..07`).
  * Enforce `1366×768` keyboard-first desktop ergonomics (zero drag-and-drop) and Dual-Label separation (`internalKey` decoupled from plain-English `learnerLabel`) before freezing Phase 1 schemas.
  * Keep `CaseBriefingModal`, `AuTermsDrawer`, workflow strip, and visited-tab cues strictly transient (never serialized to `cmi.suspend_data`).
* **Strict Tier 1 vs. Tier 2 Boundary:**
  * **Tier 1 (Moodle + GitHub Pages):** Polymorphic `stage2.moduleType` (`config_and_sequence`, `batch_triage_table`, `form_audit_inspector`) powering `ticket-01..07`.
  * **Tier 2 (`!isScorm` GitHub Pages Only — excluded from SCORM bundles):** Dedicated 2-Turn Consequence Scenario (`pf-2turn-01`, stored under `fp_admin_wb_v2_pf_pf-2turn-01`), 6-Pillar Competency Dashboard, and Reviewer Peek Drawer (with *Load Sample Progress*).
* **FY2026–27 Compliance Linter Floor:** Retain banned tokens (`Fee Disclosure Statement`, `FDS`, `RITC`, `Xtools+`, `WealthSolver`, `Risk Researcher`) and add consumer `"Duty of Disclosure"` (use **Duty to Take Reasonable Care Not to Make a Misrepresentation**, s20B *Insurance Contracts Act*).

---

## 2. Explicit Out-of-Scope Cuts (v2.0 — Do NOT Add)

* No 4–5 bespoke one-off Stage 2 UIs (consolidate strictly to the 2 new primitives + existing `config_and_sequence`).
* No multi-turn time-jumps inside Moodle Single-SCO packages (`ticket-01..07` remain single-submission).
* No linked cross-ticket prerequisites (all tickets and `pf-2turn-01` launch independently with zero login walls).
* No drag-and-drop interactions (Citrix/VDI & accessibility ban).
* No live LLM calls, free-text grading, backend APIs, or authentication (deferred to Tier 3 backlog).
* No `ticket-08` (NOI Variation + DBFO 10-Day Fee Cessation) and no *Workday Triage Shift* mini-mode in v2.0 (deferred to `v2.1` backlog in `docs/ROADMAP_BACKLOG.md`).
* No paraplanning modelling workflows (`Xtools+`, `WealthSolver`, `Risk Researcher`).

---

## 3. Frozen Artifacts, Upload Manifest & Skill Parity

### Inherited v1.0 Frozen Artifacts
* `DECISIONS.md` (`DEC-01`..`DEC-18`)
* `docs/RUBRICS_V1.md` (`ticket-01`..`ticket-03`, `schemaVersion: 1`)
* `docs/EVAL_MATRIX_V1.md` (`EVAL-01A`..`EVAL-03D`)
* `scripts/package-scorm.mjs` & `scripts/check-zero-cdn.mjs`

### Phase 1 Upload Manifest (Gemini Chat — Fresh Phase 1 Thread)

| Filename | Exists as File or Inline-Only? | Must Upload to Phase 1? | Purpose |
| :--- | :--- | :---: | :--- |
| `docs/HANDOFF_P0_TO_P1.md` | File *(save from Phase 0)* | **Yes** | Primary contract locking v2.0 scope, cuts & gates |
| `DECISIONS.md` | File *(in repo)* | **Yes** | Inherited v1.0 invariants (`DEC-01`..`DEC-18`) |
| `src/domain/schema.ts` | File *(in repo)* | **Yes** | Exact v1.0 TypeScript types to extend cleanly to `schemaVersion: 2` |
| `src/domain/suspendCodec.ts` | File *(in repo)* | **Yes** | Exact v1.0 compact JSON codec to keep backward-compatible |
| `src/domain/evaluator.ts` | File *(in repo)* | **Yes** | Exact v1.0 scoring & Critical Harm engine to extend polymorphically |
| `docs/RUBRICS_V1.md` | File *(in repo)* | Optional | Reference tone/structure for matching v1.0 rubric style |
| `docs/ROADMAP_BACKLOG.md` | File *(save from Phase 0)* | No | Keep in repo; do not pull into v2.0 scope |

### Manual Skill Parity (For Later Surface Switch to Antigravity in Phase 2/3)
* **In Gemini Chat (Phase 1):** Invoke saved skills `au-senior-paraplanner`, `instructional-design-architect`, and `moodle-lms-expert` jointly.
* **When switching to Antigravity (Phase 2/3):** Copy only `product-development-playbook/SKILL.md`, `instructional-design-architect/SKILL.md`, and `moodle-lms-expert/SKILL.md` (+ `references/onboarding-and-lms-workflows.md`) into a gitignored `.local-context/` folder before starting implementation.

---

## 4. Next-Phase Scope Only (Phase 1 Deliverables & Model Routing)

Strictly produce the following 4 Phase 1 design artifacts (zero production app code yet):

1. **`docs/SCHEMA_AND_CODEC_V2.md`** — Polymorphic `schemaVersion: 2` TypeScript contracts for `batch_triage_table`, `form_audit_inspector`, and `PortfolioTwoTurnCartridge` (`pf-2turn-01`), deterministic Stage 2 scoring formulas (`45` pts each), `v1`/`v2` backward-compatible `suspendCodec` layout with worst-case byte-count proofs (`<= 700` chars), and updated `validateCartridge.ts` linter rules.
   * **Recommended Model + Thinking Level:** `Neon + High`.
2. **`docs/RUBRICS_V2.md` (Standard Moodle Tickets `ticket-04`..`ticket-07`)** — Complete FY2026–27 synthetic rubrics with short IDs (`<= 4` chars), evidence anchors (`Tab 1/2/3:`), Critical Harm triggers, and novice plain-English copy:
   * `ticket-04` (Foundational · `batch_triage_table`): Document Filing, Naming Hygiene & Wrong-Client PII Quarantine (Privacy Act / NDB).
   * `ticket-05` (Intermediate · `batch_triage_table`): Pre-Advice Product Research & Data Pack Prep (PDS facts, frozen/illiquid fund flag, zero product advice).
   * `ticket-06` (Intermediate · `form_audit_inspector`): Investment & Retail Insurance Application QA (Own-Occ TPD inside Super SIS breach, stepped/level, IP wait period, outdated PDS, blank health question under Duty to Take Reasonable Care).
   * `ticket-07` (Advanced · `form_audit_inspector`): Specialist Lodgments — Off-Market ASX In-Specie Transfer (registration/CGT parity, DRP, cost base) & Year 4 Investment Bond Top-Up (s26AH 125% clock-reset rule).
   * **Recommended Model + Thinking Level:** `Neon + High` for compliance traps & scoring parity; `Neon + Medium` for drafting synthetic document bodies & plain-English `AuTermsDrawer` additions.
3. **`docs/RUBRICS_PF_2TURN.md` (Portfolio-Exclusive `pf-2turn-01`)** — Complete 2-turn deterministic rubric (*Day 1 → Day 5: Underwriting Revised Terms Counter-Offer & SuperStream Rejection Cascade*) specifying exact Turn 1 → Turn 2 consequence flags, Turn 2 mandatory curveball (25% loading + medical exclusion + client email asking Admin whether to accept), unified scoring (`80%` pass / `65%` Critical Harm cap), and Turn-by-Turn Audit Trail debrief.
   * **Recommended Model + Thinking Level:** `Neon + High`.
4. **`docs/EVAL_MATRIX_V2.md` & Novice Cold-Start Audit** — `20` new deterministic eval cases (`EVAL-04A`..`EVAL-07D` + `EVAL-PF1A`..`EVAL-PF1D`) with exact inputs and expected scores/caps/SCORM statuses, plus a Before → After plain-English jargon scrub across all new UI labels, controls, and hints.
   * **Recommended Model + Thinking Level:** `Neon + High`.

---

## 5. Acceptance Gate (Required to Advance Phase 1 → Phase 2/3)

Phase 1 is complete ONLY when all 6 checks pass:

1. **Schema & Byte-Budget Proof:** Every `ticket-04..07` worst-case `cmi.suspend_data` string is mathematically verified at `<= 700` chars (`< 1,500` ceiling), with explicit `v1` decode fallback verified for `ticket-01..03`.
2. **Compliance & Linter Zero-Violation Check:** All 5 new cartridges (`ticket-04..07`, `pf-2turn-01`) pass an `au-senior-paraplanner` FY2026–27 technical check with zero banned tokens and zero unlicensed-advice ambiguity.
3. **Novice Cold-Start & Anti-Spoiler Pass:** Every new UI heading, column header, button, and Attempt-1 hint passes an `instructional-design-architect` plain-English check (zero leaked schema keys, zero Attempt-1 spoilers).
4. **Deterministic Math Parity:** Stage 1 (`30`) + Stage 2 (`45`) + Stage 3 (`25`) = `100` across all 4 Moodle tickets, and `pf-2turn-01` scoring sums cleanly to `100` with strict `Math.min(rawScore, 65)` Critical Harm capping.
5. **Eval Matrix Coverage:** `20` new cases (`16` Moodle + `4` Portfolio 2-Turn) specify exact inputs, raw scores, caps, reveal states, and quarantine cases (bringing total suite to `32` cases).
6. **SCORM Isolation Spec:** Tier 2 modules (`pf-2turn-01`, Competency Dashboard, Reviewer Peek) have explicit build-time/runtime `!isScorm` exclusion boundaries documented before Antigravity writes any UI code.