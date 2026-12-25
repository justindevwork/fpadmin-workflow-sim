# Future Upgrades & Post-v2.0 Roadmap (`docs/ROADMAP_BACKLOG.md`)

**Purpose:** Durable backlog of deferred `v2.1` static expansions and `Tier 3` AI sandbox upgrades screened during v2.0 Phase 0. Do **not** pull items below into v2.0 execution; revisit via a lightweight Phase 0 refresh once v2.0 is shipped and validated in Moodle 4.5 staging.

---

## Track A — `v2.1` Static & Content Expansion (`$0`, Zero New Backend)

Low-effort upgrades that plug directly into the v2.0 engine with minimal or zero architectural risk:

### 1. `ticket-08` — Post-Lodgment Remediation: NOI Variation & DBFO Fee Cessation
* **Target:** Both Moodle 4.5 (`AU_FP_ADMIN_WB_V2_TICKET_08`) & GitHub Pages.
* **Engine Required:** Zero new engine code (runs on `config_and_sequence` or `form_audit_inspector`).
* **FY2026–27 Traps to Test:**
  * Client requests varying an earlier `s290-170` Notice of Intent: test ATO rules that a variation can only **reduce** (never increase) a valid prior notice, and is **invalid** after a partial rollover, pension commencement, or tax return lodgment.
  * Ongoing Fee Consent cessation/withdrawal under post-10 Jan 2025 DBFO rules: enforce the **10-business-day** written notification window to the product provider to stop fee deductions (never referencing superseded FDS rules).
* **Eval Requirement:** 4 deterministic cases (`EVAL-08A`..`EVAL-08D`).

### 2. Workday Triage Shift (Fast 2-Minute Portfolio Mini-Mode)
* **Target:** `!isScorm` GitHub Pages Portfolio only (optional classroom demo toggle if trainers request it later).
* **Concept:** 5 realistic concurrent queue alerts with competing SLA cut-offs (e.g., 2:00 PM wrap trade deadline, urgent wrong-client PII breach, pending underwriting update, pre-rollover NOI hold, routine filing). User sets **Priority Tier** + **First Action** for instant deterministic scoring—built as a sub-2-minute recruiter hook.

### 3. Annual Statutory & Policy Refresh (`FY2027–28`)
* **Cadence:** Every June/July ahead of the new Australian financial year.
* **Checklist:** Review super contribution caps, DBFO / ASIC updates, SIS Act insurance/beneficiary rules, and update `effectiveFy` + synthetic document dates while keeping SCORM `<item identifier="...">` strings frozen.

---

## Track B — `Tier 3` Portfolio AI Sandbox (Post-v2.x, Loosens `$0` / Zero-Backend Constraints)

High-impact portfolio showcase features strictly **excluded from company Moodle SCORM builds** (`!isScorm` only) and gated behind a dedicated Phase 0 FinOps & security review before building:

### 1. Free-Text Escalation & File-Note Grader
* **Concept:** Instead of ticking Stage 3 fact-point checkboxes, the user writes the actual Xplan file note or escalation email to the Onshore CSM / Financial Adviser. An LLM grades mandatory facts, professional tone, and **unlicensed-advice leaks** against a strict JSON rubric schema.
* **Fallback:** Graceful fallback to deterministic Stage 3 checkboxes if API quota is exhausted or user opts out.

### 2. Bounded 3-Turn Roleplay (Adviser / Provider Call Simulation)
* **Concept:** Learner asks up to 3 targeted clarifying questions to a simulated rushed Adviser or Super Fund Call Centre Rep to uncover hidden blockers (e.g., frozen investment option, active legacy Group cover, or missing medical disclosure) before completing Stage 2.

### 3. Mandatory Pre-Build Gates Before Starting Tier 3
Do **not** write Tier 3 code until these four Phase 0 gates are locked:
1. **Cost-Bearing Model:** Choose explicitly between **(a) BYOK (Bring Your Own Key)** (zero owner billing risk, higher visitor friction, client-side ephemeral key handling with clear privacy notice) or **(b) Owner-Absorbed Serverless Proxy** (Cloudflare Worker / Vercel Edge Function with server-side key isolation, per-IP rate limits, input character caps, and a hard monthly billing kill-switch). Never embed a paid API key in GitHub Pages client bundles.
2. **FinOps Unit Economics:** Model cost per completed run including retries and `2x–3x` hidden reasoning-token multipliers (`thoughtsTokenCount`) at **1x**, **3x**, and **10x** monthly traffic spikes; route classification/grading to fast, low-cost models with structured JSON outputs.
3. **OWASP Agentic Security (`ASI01` / `ASI02` / `ASI08`):** Treat all user free-text inputs as untrusted data (defend against prompt injection attempting to force a `"score": 100` pass), enforce hard `429` fast-fail with zero retry loops, cap max turns (`<= 3`), and validate all LLM outputs against strict deterministic JSON schemas before rendering.
4. **Compliance & Starter Eval Gate:** Enforce outbound PII warning/redaction ("Do not enter real client names, TFNs, or account numbers"), keep prominent `"Educational Simulation — Not Financial Advice"` banners, and validate the LLM grader against a **10–15 sample gold eval set** (including adversarial subtle unlicensed-advice traps and prompt-injection attempts) before public launch.