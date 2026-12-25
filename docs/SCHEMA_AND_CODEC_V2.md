# `docs/SCHEMA_AND_CODEC_V2.md` — Phase 1 Specification (AU FP Admin Operations Workbench v2.0)

**Status:** Phase 1 Design Specification — Locked & Signed Off (Zero Production Code)  
**Target Compatibility:** Backward-compatible extension of `schemaVersion: 1` (`ticket-01..03`) to `schemaVersion: 2` (`ticket-04..07` + Tier 2 `pf-2turn-01`)  
**Compliance Baseline:** `FY2026–27` Australian Financial Advice Operations (Educational Simulation — Not Financial Advice)

---

## 1. Polymorphic `schemaVersion: 2` TypeScript Contracts

The v2 domain contract extends `src/domain/schema.ts` additively so existing `ticket-01.json`..`ticket-03.json` cartridges remain valid verbatim without modifying a single field, while new v2 cartridges unlock polymorphic Stage 2 primitives, Dual-Label separation, and Tier 2 portfolio 2-turn scenarios.

### 1.1 Schema Versioning, Dual-Label & Competency Pillar Primitives

Every learner-facing label in v2 is decoupled from its machine/rubric identifier via `DualLabel` so internal keys, eval flags, and compliance rubric taxonomy never leak into Learner Mode UIs.

```ts
export const SCHEMA_VERSION_V1 = 1 as const;
export const SCHEMA_VERSION_V2 = 2 as const;
export const SUPPORTED_SCHEMA_VERSIONS = [1, 2] as const;
export type SchemaVersion = (typeof SUPPORTED_SCHEMA_VERSIONS)[number];

/**
 * Strict Dual-Label contract (v2.0):
 * - internalKey: snake_case key for rubrics, eval matrices, and analytics (NEVER rendered in Learner UI)
 * - learnerLabel: plain-English job-action copy shown to novices
 */
export interface DualLabel {
  internalKey: string;
  learnerLabel: string;
}

/**
 * Tier 2 (!isScorm) 6-Pillar Competency Dashboard metadata.
 * Strictly omitted from cmi.suspend_data and hidden in SCORM Learner Mode.
 */
export type CompetencyPillarKey =
  | 'gatekeeping_and_hygiene'
  | 'privacy_and_records'
  | 'product_and_research_prep'
  | 'application_and_insurance_qa'
  | 'specialist_lodgments'
  | 'advice_boundary_and_escalation';
```

### 1.2 Polymorphic `Stage2Spec` Discriminated Union

To preserve 100% compatibility with `ticket-01..03` (whose JSON lacks `stage2.moduleType`), `resolveStage2ModuleType()` defaults `undefined` to `'config_and_sequence'`.

```ts
export type Stage2ModuleType =
  | 'config_and_sequence'
  | 'batch_triage_table'
  | 'form_audit_inspector';

/* --- Primitive 1: Existing v1.0 Config & Sequence (ticket-01..03) --- */
export interface Stage2ConfigAndSequenceSpec {
  moduleType?: 'config_and_sequence'; // Optional for v1 JSON parity; explicit on v2 if reused
  sectionTitle: string;
  antiSpoilerNotice: string;
  configFields: Stage2ConfigField[];
  sequencePrompt: string;
  sequenceSteps: [SequenceStepOption, SequenceStepOption, SequenceStepOption, SequenceStepOption];
  correctSequenceOrder: [string, string, string, string];
  sequenceDebrief: string;
}

/* --- Primitive 2: Batch Triage Table (ticket-04, ticket-05) --- */
export interface BatchTriageOption extends DualLabel {
  id: string; // 1..4 chars (e.g., "o1", "k2")
}

export interface BatchTriageColumn extends DualLabel {
  id: string; // 1..4 chars (e.g., "c1", "c2")
  placeholder: string; // Plain-English select prompt (e.g., "Choose action...")
  options: BatchTriageOption[];
}

export interface BatchTriageRow extends DualLabel {
  id: string; // 1..4 chars (e.g., "r1".."r6")
  /** Neutral read-only metadata shown in the left table cell (zero answer cues) */
  itemSubtitle: string;
  sourceTag: string; // e.g., "PDF Upload", "Platform Statement"
  /** Strictly matches [columns[0].id, columns[1].id] */
  correctOptionByCol: Record<string, string>;
  /** Explicit integer points per column; sum across all rows & cols MUST equal 45 */
  pointsByCol: Record<string, number>;
  debriefExplanation: string;
  evidenceAnchor: string; // Must match /^Tab [123]: /
}

export interface Stage2BatchTriageSpec {
  moduleType: 'batch_triage_table';
  sectionTitle: string; // Plain-English heading (e.g., "Sort and Handle Each Item")
  taskInstruction: string; // 1-sentence novice action prompt
  antiSpoilerNotice: string;
  itemColumnHeader: string; // Plain-English row label header (e.g., "File or Item to Review")
  /** Locked to exactly 2 decision columns for 1366x768 zero-horizontal-scroll ergonomics */
  columns: [BatchTriageColumn, BatchTriageColumn];
  /** 4..6 rows enforced by linter to keep suspend_data <= 700 chars */
  rows: BatchTriageRow[];
}

/* --- Primitive 3: Form Audit Inspector (ticket-06, ticket-07) --- */
export interface FormAuditReasonOption extends DualLabel {
  /** 1..4 chars; MUST NOT be "ok" or "f" (reserved suspendCodec wire tokens) */
  id: string;
}

interface FormAuditItemBase extends DualLabel {
  id: string; // 1..4 chars (e.g., "i1".."i7")
  formSectionLabel: string; // Plain-English grouping (e.g., "Insurance Cover Details")
  submittedFormValue: string; // Exact value printed on the draft form
  supportingSnippet?: string; // Neutral secondary detail from the form
  /**
   * Anti-spoiler rule: EVERY item (including clean items) MUST carry >= 3 plausible
   * reasonOptions so clean decoys never telegraph themselves in the DOM or UI.
   */
  reasonOptions: FormAuditReasonOption[];
  debriefExplanation: string;
  evidenceAnchor: string; // Must match /^Tab [123]: /
}

export interface FormAuditDefectItem extends FormAuditItemBase {
  isDefect: true;
  correctReasonId: string;
  detectPoints: number; // Integer > 0: earned for selecting status === 'flag'
  reasonPoints: number; // Integer > 0: earned for status === 'flag' AND correctReasonId
}

export interface FormAuditCleanItem extends FormAuditItemBase {
  isDefect: false;
  cleanPassPoints: number; // Integer > 0: earned for selecting status === 'ok'
}

export type FormAuditItem = FormAuditDefectItem | FormAuditCleanItem;

export interface Stage2FormAuditSpec {
  moduleType: 'form_audit_inspector';
  sectionTitle: string; // Plain-English heading (e.g., "Check Draft Application Details")
  taskInstruction: string;
  antiSpoilerNotice: string;
  passOptionLabel: string; // Default: "Looks good (no issue)"
  flagOptionLabel: string; // Default: "Flag an issue"
  reasonSelectPlaceholder: string; // Default: "Select what needs fixing..."
  /** 5..7 items enforced by linter to keep suspend_data <= 700 chars */
  items: FormAuditItem[];
}

export type Stage2Spec =
  | Stage2ConfigAndSequenceSpec
  | Stage2BatchTriageSpec
  | Stage2FormAuditSpec;
```

### 1.3 Extended `CriticalHarmRule` & `TicketCartridge` (`v1` + `v2`)

```ts
interface CriticalHarmRuleBase {
  id: string; // 1..4 chars (e.g., "ch1")
  stage: 1 | 2 | 3;
  /** Internal compliance category (kept for v1 compatibility & eval matrices) */
  riskCategory: string;
  /** Plain-English learner heading (REQUIRED on schemaVersion: 2; fallback to riskCategory on v1) */
  learnerRiskHeading?: string;
  attempt1Hint: string; // Directional clue pointing to Tab 1/2/3 only — zero spoilers
  fullDebrief: string;
}

export type CriticalHarmRule =
  /* --- Existing v1 triggers (unchanged) --- */
  | (CriticalHarmRuleBase & { triggerType: 'stage1_disposition'; disposition: DispositionCode })
  | (CriticalHarmRuleBase & { triggerType: 'stage1_missed_defect'; defectId: string })
  | (CriticalHarmRuleBase & { triggerType: 'stage2_option'; fieldId: string; optionId: string })
  | (CriticalHarmRuleBase & {
      triggerType: 'stage2_number_bound';
      fieldId: string;
      comparator: 'lt' | 'lte' | 'gt' | 'gte';
      threshold: number;
      whenFieldEquals?: { fieldId: string; optionId: string };
    })
  | (CriticalHarmRuleBase & {
      triggerType: 'stage2_sequence_precedence';
      mustPrecedeStepId: string;
      mustFollowStepId: string;
    })
  | (CriticalHarmRuleBase & { triggerType: 'stage3_recipient'; recipient: RecipientCode })
  | (CriticalHarmRuleBase & { triggerType: 'stage3_fact_selected'; factId: string })
  /* --- New v2 triggers --- */
  | (CriticalHarmRuleBase & {
      triggerType: 'stage2_triage_cell';
      rowId: string;
      colId: string;
      matchMode: 'equals' | 'not_equals';
      optionId: string;
    })
  | (CriticalHarmRuleBase & {
      triggerType: 'stage2_audit_item';
      itemId: string;
      triggerCondition: 'missed_defect' | 'wrong_or_missed_reason' | 'false_flag_clean';
      requiredReasonId?: string; // Mandatory when triggerCondition === 'wrong_or_missed_reason'
    });

/* --- Extended Document & Inbox Channels for ticket-04..07 --- */
export type ComplianceDocCategory =
  | 'Authority / ATP'
  | 'AML/CTF ID'
  | 'Fee Consent (s99FA / OFA)'
  | 'Beneficiary (BDBN)'
  | 'Super / Insurance Statement'
  | 'Underwriting Notice'
  | 'Application Form Summary'
  | 'Product Disclosure Statement (PDS)'
  | 'Client File Upload Queue'
  | 'Registry / Transfer Form'
  | 'Investment Bond Statement';

export interface TicketCartridge {
  schemaVersion: SchemaVersion;
  id: string;
  scormScoId: string; // Frozen: AU_FP_ADMIN_WB_V1_TICKET_01..03 | AU_FP_ADMIN_WB_V2_TICKET_04..07
  tier: TicketTier;
  title: string;
  scenarioBrief: string;
  effectiveFy: 'FY2026–27';
  passThreshold: 80;
  criticalHarmCap: 65;
  /** Optional Tier 2 Competency Dashboard mapping (ignored by SCORM builds) */
  competencyPillars?: CompetencyPillarKey[];
  evidence: {
    tab1WorkOrder: EvidenceTab1WorkOrder;
    tab2ComplianceFile: { documents: ComplianceDocumentItem[] };
    tab3Inbox: { messages: InboxMessageItem[] };
  };
  stages: {
    stage1: Stage1Spec;
    stage2: Stage2Spec;
    stage3: Stage3Spec;
  };
  criticalHarmRules: CriticalHarmRule[];
}
```

### 1.4 Polymorphic `TicketSubmission` & `Stage2Breakdown`

```ts
export type Stage2Submission =
  | {
      moduleType: 'config_and_sequence';
      configValues: Record<string, string | number | null>;
      sequenceOrder: [string | null, string | null, string | null, string | null];
    }
  | {
      moduleType: 'batch_triage_table';
      /** rowId -> { [colId]: optionId | null } */
      cellSelections: Record<string, Record<string, string | null>>;
    }
  | {
      moduleType: 'form_audit_inspector';
      /** itemId -> { status: 'ok' | 'flag' | null; reasonId: string | null } */
      itemDecisions: Record<
        string,
        { status: 'ok' | 'flag' | null; reasonId: string | null }
      >;
    };

export interface TicketSubmission {
  stage1: { disposition: DispositionCode | null; selectedDefectIds: string[] };
  stage2: Stage2Submission;
  stage3: {
    recipient: RecipientCode | null;
    boundaryRuleId: string | null;
    selectedFactIds: string[];
  };
}
```

*(Note: For v1 eval harness backward compatibility, `createEmptySubmission()` stamps `moduleType: 'config_and_sequence'` on v1 tickets, and `evaluateTicket()` accepts either explicit `moduleType` or legacy v1 shape without `moduleType` so all 12 `EVAL-01A`..`EVAL-03D` test fixtures pass untouched.)*

### 1.5 Tier 2 Portfolio-Exclusive Contract: `PortfolioTwoTurnCartridge` (`pf-2turn-01`)

Strictly excluded from SCORM builds (`!isScorm` only) and persisted exclusively to `localStorage` under `fp_admin_wb_v2_pf_<scenarioId>`.

```ts
export type ConsequenceFlagId = string; // e.g., "CF1", "CF2", "CF3"

export interface ConsequenceFlagSpec extends DualLabel {
  id: ConsequenceFlagId;
  severity: 'clean_path' | 'operational_fallout' | 'critical_cascade';
  /** Plain-English headline shown in the Day 5 "What Changed Since Day 1" banner */
  learnerBannerTitle: string;
  learnerImpactSummary: string;
}

export type Turn1ConsequencePredicate =
  | { kind: 'disposition_equals'; disposition: DispositionCode }
  | { kind: 'missed_defect'; defectId: string }
  | { kind: 'config_equals'; fieldId: string; optionId: string }
  | { kind: 'sequence_precedence_violated'; mustPrecedeStepId: string; mustFollowStepId: string }
  | { kind: 'recipient_equals'; recipient: RecipientCode };

export interface ConsequenceRule {
  id: string; // e.g., "cr1"
  emitsFlagId: ConsequenceFlagId;
  /** Emits flag when ANY predicate matches (OR) or ALL match (AND) */
  matchMode: 'any' | 'all';
  predicates: Turn1ConsequencePredicate[];
  auditTrailExplanation: string;
}

export interface ConditionalDefectOption extends DefectOption {
  /** If set, this option only renders & scores on Day 5 when the flag is active */
  requiredWhenFlag?: ConsequenceFlagId;
}

export interface ConditionalFactPointOption extends FactPointOption {
  /** If set, this option only renders & scores on Day 5 when the flag is active */
  requiredWhenFlag?: ConsequenceFlagId;
}

export interface Turn2ConditionalEvidenceInjection {
  id: string;
  /** Injected into Day 5 evidence tabs iff this consequence flag is active */
  injectWhenFlag: ConsequenceFlagId;
  /** Optional: inject ONLY when this flag is NOT active (e.g., clean-path status confirmation) */
  invertCondition?: boolean;
  targetTab: 'tab2ComplianceFile' | 'tab3Inbox';
  document?: ComplianceDocumentItem;
  message?: InboxMessageItem;
}

export interface PortfolioTurn1Spec {
  dayLabel: string; // e.g., "Day 1 — Initial Request & Pre-Lodgment"
  turnBrief: string;
  evidence: TicketCartridge['evidence'];
  /** 15 pts: 5 disposition + 10 blockers */
  stepA: Stage1Spec;
  /** 20 pts: 12 configFields + 8 sequence (4 steps x 2 pts) */
  stepB: Stage2ConfigAndSequenceSpec;
  /** 15 pts: 5 recipient + 4 boundary + 6 mandatory facts */
  stepC: Stage3Spec;
}

export interface PortfolioTurn2Spec {
  dayLabel: string; // e.g., "Day 5 — Insurer Counter-Offer & Client Follow-Up"
  /** Mandatory curveball banner & summary shown on EVERY run regardless of Day 1 score */
  curveballHeadline: string;
  curveballSummary: string;
  /** Unconditional Day 5 evidence (e.g., 25% loading + medical exclusion + client advice email) */
  mandatoryEvidenceUpdates: {
    updatedWorkOrderNotes: string[];
    documents: ComplianceDocumentItem[];
    messages: InboxMessageItem[];
  };
  /** Branching Day 5 evidence driven deterministically by Turn 1 consequence flags */
  conditionalInjections: Turn2ConditionalEvidenceInjection[];
  /** 15 pts: 5 disposition + 10 Day 5 risk flags (supports requiredWhenFlag) */
  stepA: Omit<Stage1Spec, 'defects'> & { defects: ConditionalDefectOption[] };
  /** 20 pts: structured remediation/curveball control fields summing to 20 */
  stepB: {
    sectionTitle: string;
    antiSpoilerNotice: string;
    configFields: Stage2ConfigField[]; // Sum strictly === 20
  };
  /** 15 pts: 5 recipient + 4 boundary + 6 mandatory facts (supports requiredWhenFlag) */
  stepC: Omit<Stage3Spec, 'factPoints'> & { factPoints: ConditionalFactPointOption[] };
}

export type PortfolioCriticalHarmRule = CriticalHarmRule & {
  turn: 1 | 2;
};

export interface PortfolioTwoTurnCartridge {
  schemaVersion: typeof SCHEMA_VERSION_V2;
  tier2Only: true; // Hard build/runtime exclusion marker
  id: string; // "pf-2turn-01"
  title: string;
  scenarioBrief: string;
  effectiveFy: 'FY2026–27';
  passThreshold: 80;
  criticalHarmCap: 65;
  /** Locked Phase 1 Decision: 'progressive' by default + 1-click unlock via Reviewer Peek Drawer */
  revealMode: 'progressive' | 'immediate';
  competencyPillars: CompetencyPillarKey[];
  turn1: PortfolioTurn1Spec;
  consequenceFlags: ConsequenceFlagSpec[];
  consequenceRules: ConsequenceRule[];
  turn2: PortfolioTurn2Spec;
  criticalHarmRules: PortfolioCriticalHarmRule[];
}
```

---

## 2. Deterministic Scoring & Critical Harm Extensions

All Moodle tickets (`ticket-01..07`) retain the locked `30 / 45 / 25` stage weights, `80%` pass mark, and `Math.min(rawScore, 65)` Critical Harm cap.

### 2.1 Stage 2 (`45` pts) — `batch_triage_table` (`ticket-04`, `ticket-05`)

* **Point Allocation:** Every row $r \in \text{rows}$ carries positive integer weights for Column 1 ($c_1$) and Column 2 ($c_2$) such that $\sum_{r} (w_{r,c_1} + w_{r,c_2}) = 45$ (standard 5-row layout: `5 + 4 = 9` pts/row).
* **Cell Scoring (Locked Decision: Independent per-cell scoring):** For each row $r$ and column $c \in \{c_1, c_2\}$:
  $$\text{earned}(r, c) = \begin{cases} w_{r,c} & \text{if } \text{submitted}[r][c] = \text{correctOptionByCol}[r][c] \\ 0 & \text{otherwise} \end{cases}$$
* **Stage 2 Total & Percentage:**
  $$\text{stage2Total} = \sum_{r \in \text{rows}} \left(\text{earned}(r, c_1) + \text{earned}(r, c_2)\right) \in [0, 45], \quad \text{percent} = \text{round}\!\left(\frac{\text{stage2Total}}{45} \times 100\right)$$
* **Submit Gate:** Every row must have a non-null valid `optionId` in both `c1` and `c2`.
* **Critical Harm (`stage2_triage_cell`):** Evaluates `submitted[rowId][colId] === optionId` (for `'equals'`) or `submitted[rowId][colId] !== optionId` (for `'not_equals'`).

### 2.2 Stage 2 (`45` pts) — `form_audit_inspector` (`ticket-06`, `ticket-07`)

* **Point Allocation:** Each inspectable item $i \in \text{items}$ is either a defective field (`isDefect: true`) or a compliant clean field (`isDefect: false`), validated so total maximum points equal `45`:
  $$\sum_{i \in \text{defects}} (i.\text{detectPoints} + i.\text{reasonPoints}) + \sum_{i \in \text{clean}} i.\text{cleanPassPoints} = 45$$
* **Item Scoring (Partial Credit on Defects, Clean-Pass Credit on Decoys):**
  * If `item.isDefect === true`:
    $$\text{earned}(i) = \begin{cases} i.\text{detectPoints} + i.\text{reasonPoints} & \text{if } \text{status} = \text{'flag'} \land \text{reasonId} = i.\text{correctReasonId} \\ i.\text{detectPoints} & \text{if } \text{status} = \text{'flag'} \land \text{reasonId} \neq i.\text{correctReasonId} \\ 0 & \text{if } \text{status} \neq \text{'flag'} \end{cases}$$
  * If `item.isDefect === false`:
    $$\text{earned}(i) = \begin{cases} i.\text{cleanPassPoints} & \text{if } \text{status} = \text{'ok'} \\ 0 & \text{otherwise} \end{cases}$$
* **Stage 2 Total & Percentage:**
  $$\text{stage2Total} = \sum_{i \in \text{items}} \text{earned}(i) \in [0, 45], \quad \text{percent} = \text{round}\!\left(\frac{\text{stage2Total}}{45} \times 100\right)$$
* **Submit Gate:** Every item must satisfy `status === 'ok'` OR (`status === 'flag'` AND `reasonId` is a valid ID in `item.reasonOptions`).
* **Critical Harm (`stage2_audit_item`):**
  * `'missed_defect'`: triggers when `status !== 'flag'` on a critical defect.
  * `'wrong_or_missed_reason'`: triggers when `status !== 'flag' || reasonId !== requiredReasonId`.
  * `'false_flag_clean'`: triggers when `status === 'flag'` on a designated clean item (optional).

### 2.3 Unified `100`-Point Scoring & Consequence Lifecycle — `pf-2turn-01`

| Turn & Component | Exact Formula | Max Pts |
| :--- | :--- | :---: |
| **Turn 1 — Step A (Day 1 Gate)** | Disposition (`5` pts) + Issues: $\max\!\left(0, \frac{TP - FP}{\text{totalTrue}}\right) \times 10$ | **15** |
| **Turn 1 — Step B (Day 1 Execution)** | Config fields (sum = `12` pts) + 4 distinct exact sequence slots (`2` pts each = `8` pts) | **20** |
| **Turn 1 — Step C (Day 1 Escalation)** | Recipient (`5` pts) + Boundary rule (`4` pts) + Facts: $\max\!\left(0, \frac{TP - FP}{\text{totalMandatory}}\right) \times 6$ | **15** |
| **Turn 1 Subtotal** | Locked (read-only) once learner advances to Day 5; emits `activeFlags[]` | **50** |
| **Turn 2 — Step A (Day 5 Triage)** | Disposition (`5` pts) + Active Day 5 Risks: $\max\!\left(0, \frac{TP - FP}{\text{activeTrueCount}}\right) \times 10$ | **15** |
| **Turn 2 — Step B (Curveball Controls)** | Remediation / Revised Terms config fields (sum = `20` pts) | **20** |
| **Turn 2 — Step C (Day 5 Boundary)** | Recipient (`5` pts) + Boundary rule (`4` pts) + Active Facts: $\max\!\left(0, \frac{TP - FP}{\text{activeMandatoryCount}}\right) \times 6$ | **15** |
| **Turn 2 Subtotal** | Evaluated on final submission after Turn 2 is complete | **50** |
| **Unified Raw Score** | `rawScore = clamp(0, 100, Math.round(turn1Exact + turn2Exact))` | **100** |

* **Branch-Invariant Math Guarantee:** Conditional Day 5 defects (`requiredWhenFlag`) and facts only enter the visible list and denominator (`activeTrueCount`, `activeMandatoryCount`) when their emitting Turn 1 consequence flag is active. Because the linter enforces at least one unconditional true item in every pool, every branch sums strictly to `100` with zero divide-by-zero edge cases.
* **Unified Critical Harm Cap & Pass Rule:** Critical Harm rules evaluate across both Turn 1 and Turn 2 (`turn: 1 | 2`). Any trigger caps `finalScore = Math.min(rawScore, 65)` and forces `passed = false`. Otherwise `passed = finalScore >= 80`.

---

## 3. Backward-Compatible `suspendCodec` (`v: 1` + `v: 2`) & Byte-Budget Proofs

### 3.1 Wire Format & Zero-Quarantine `v: 1` Compatibility

* **Zero-Touch `v: 1` Preservation (`ticket-01..03`):** `encodeSuspendData()` continues to emit `v: 1` (exact v1.0 wire layout, zero `m` key) whenever `cartridge.schemaVersion === 1`. `decodeSuspendData()` inspects `obj.v` against `cartridge.schemaVersion` and decodes all existing `v: 1` Moodle `cmi.suspend_data` strings on `ticket-01..03` with zero false quarantine.
* **`v: 2` Envelope (`ticket-04..07`):** Adds a single top-level 2-char module tag `m` (`'cs' | 'bt' | 'fa'`) verified against `resolveStage2ModuleType(cartridge.stages.stage2)` on decode (fail-closed quarantine if mismatched).

```ts
type CompactModuleCode = 'cs' | 'bt' | 'fa';

type CompactStage2V2 =
  | [Record<string, string | number | null>, [string | null, string | null, string | null, string | null]] // 'cs'
  | Record<string, [string | null, string | null]> // 'bt': rowId -> [col1OptId, col2OptId] (untouched [null,null] rows omitted)
  | Record<string, string>; // 'fa': itemId -> 'ok' | 'f' | reasonId (untouched null items omitted)

interface CompactSuspendPayloadV2 {
  v: 2;
  m: CompactModuleCode;
  tid: string;
  a: number;
  b: number | null;
  p: 0 | 1;
  r: 0 | 1 | 2;
  d: {
    s1: [DispositionCode | null, string[]];
    s2: CompactStage2V2;
    s3: [RecipientCode | null, string | null, string[]];
  };
  ls?: {
    s1: [DispositionCode | null, string[]];
    s2: CompactStage2V2;
    s3: [RecipientCode | null, string | null, string[]];
  };
}
```

### 3.2 Exact Worst-Case Character-Count Proofs (`<= 700` Target / `< 1,500` Ceiling)

All proofs assume **maximum worst-case saturation**: `a: 99`, `b: 100`, `p: 1`, `r: 2`, **BOTH `d` (draft) AND `ls` (lastSubmitted) 100% populated**, all `6` Stage 1 defects checked, all `6` Stage 3 facts checked, `"CSM"` recipient, and every Stage 2 row/item filled.

* **Shared `v: 2` Envelope Overhead:** **`72` chars**.
* **Snapshot Wrapper:** **`3` chars** per snapshot.

| Ticket Family & ID Length Profile | `s1` (6 defects) | `s2` (Max rows/items) | `s3` (6 facts) | 1 Snapshot (`d`) | Full Payload (`72 + 2×d`) | Margin vs `700` Target | Margin vs `1,500` Ceiling |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`ticket-01..03` (v1 baseline, frozen)** | — | — | — | — | **373–409** | **+291 to +327** | **+1,091 to +1,127** |
| **`batch_triage_table` — Standard 2-char IDs** (`r1..r6`, `o1`, `k2`, `d1..d6`, `f1..f6`) | `44` | `108` *(6 rows × 16 + 5 + 7)* | `49` | `204` | **480 chars** | **+220 chars** | **+1,020 chars** |
| **`batch_triage_table` — Max 4-char IDs** (`r101..r106`, `o101`, `k101`, `d101..d106`, `f101..f106`, `b101`) | `56` | `144` *(6 rows × 22 + 5 + 7)* | `63` | `266` | **604 chars** | **+96 chars** | **+896 chars** |
| **`form_audit_inspector` — Standard 2-char IDs** (`i1..i7`, `a1..a4`, `d1..d6`, `f1..f6`) | `44` | `76` *(7 items × 9 + 6 + 7)* | `49` | `172` | **416 chars** | **+284 chars** | **+1,084 chars** |
| **`form_audit_inspector` — Max 4-char IDs** (`i101..i107`, `a101`, `d101..d106`, `f101..f106`, `b101`) | `56` | `104` *(7 items × 13 + 6 + 7)* | `63` | `226` | **524 chars** | **+176 chars** | **+976 chars** |

**Proof Verdict:** Even at absolute 4-character ID saturation with maximum row/item limits and full dual snapshots (`d` + `ls`), `batch_triage_table` peaks at **`604` chars** and `form_audit_inspector` peaks at **`524` chars**—well inside the `700`-char target and `< 1,500`-char Moodle ceiling.

---

## 4. Updated `validateCartridge.ts` Linter Rules & SCORM Isolation Boundaries

### 4.1 Build-Time Linter Invariants (`src/domain/validateCartridge.ts`)

| Category | Enforced Invariant (Build / Test Fails Closed on Any Violation) |
| :--- | :--- |
| **Schema & Thresholds** | `schemaVersion` in `{1, 2}`; `passThreshold === 80`; `criticalHarmCap === 65`. Cartridges using `batch_triage_table` or `form_audit_inspector` must declare `schemaVersion: 2`; `ticket-01..03` remain `schemaVersion: 1`. |
| **Compliance Token Ban** | Retain all v1 patterns (`/\bFee Disclosure Statement\b/i`, `/\bFDS\b/`, `/\bRITC\b/`, `/Xtools\+/i`, `/\bWealthSolver\b/i`, `/\bRisk Researcher\b/i`) and **add whole-JSON ban on `/\bDuty of Disclosure\b/i`**. Use **Duty to Take Reasonable Care Not to Make a Misrepresentation** (s20B *Insurance Contracts Act*) affirmatively. |
| **Brand Token Ban** | Retain `/\bVA Platinum\b/i` and `/\bVAP\b/` across all committed cartridges and `dist/` outputs. |
| **Dual-Label & Jargon Guard** | On `schemaVersion: 2`, every `DualLabel` object must have non-empty `internalKey` (`/^[a-z0-9_]+$/`) and `learnerLabel` (`learnerLabel !== internalKey`). Reject leaked internal terms (`isTrueBlocker`, `clean decoy`, `disposition`, `post-clearance`) inside `learnerLabel` fields. |
| **Stage 2: `batch_triage_table`** | Exactly `2` columns; `4..6` rows; all row/col/option IDs `1..4` chars & unique; every `correctOptionByCol[colId]` valid; positive integer `pointsByCol` summing strictly to `45`; every row `evidenceAnchor` matches `/^Tab [123]: /`. |
| **Stage 2: `form_audit_inspector`** | `5..7` items; all item/reason IDs `1..4` chars & unique; **ban reserved IDs `'ok'` and `'f'`** (case-insensitive) on `reasonOptions`; every item (including `isDefect: false` clean items) must have `>= 3` `reasonOptions` (anti-spoiler parity); `>= 1` defect and `>= 1` clean item; total points strictly sum to `45`; every item `evidenceAnchor` matches `/^Tab [123]: /`. |
| **Critical Harm Integrity** | Validate all v1 and new v2 (`stage2_triage_cell`, `stage2_audit_item`) references against declared Stage 2 primitives; forbid mismatched trigger types; require `learnerRiskHeading` on all `schemaVersion: 2` rules. |
| **Automated Byte-Budget Gate** | Synthesize a worst-case saturated `PersistedTicketState` (full `d` + full `ls`), run `encodeSuspendData()`, and fail validation if `suspendData.length > 700`. |
| **Portfolio 2-Turn Validator** | Separate `validatePortfolioTwoTurnCartridge()`: asserts `tier2Only === true`, Turn 1 max = `50` (`15+20+15`), Turn 2 base max = `50` (`15+20+15`), `>= 1` unconditional true defect and mandatory fact on Turn 2, valid `ConsequenceRule` references, valid `injectWhenFlag` / `requiredWhenFlag` IDs, and zero banned compliance/brand tokens. |

### 4.2 Tier 2 (`!isScorm`) Isolation & Dual-Brand Build Boundaries

1. **Directory & Module Boundary:** Isolate all Tier 2 UI, state, and data inside `src/features/portfolio/` and `src/data/portfolio/pf-2turn-01.json`.
2. **Build-Time Tree-Shaking (`VITE_BUILD_TARGET=scorm`):** Gate Tier 2 mounts strictly behind `import.meta.env.VITE_BUILD_TARGET !== 'scorm'`. Emit 8 SCORM 1.2 ZIPs (`AU_FP_ADMIN_WB_V1_TICKET_01..03`, `AU_FP_ADMIN_WB_V2_TICKET_04..07`, and `AU_FP_ADMIN_WB_V1_HUB_DEMO` expanded in-memory to all 7 Moodle tickets) with `masteryScore: null` and lowercase `adlcp:scormtype="sco"`.
3. **Dual-Brand Token Swap (`DEC-02`, `DEC-03`, `DEC-19`):** Default `npm run build` loads committed `src/styles/theme.portfolio.css` (*Editorial Midnight & Champagne*). `VITE_BUILD_TARGET=scorm` swaps in gitignored `src/styles/theme.scorm.local.css`. Zero hardcoded brand hexes in `.tsx` components.
4. **Packager Automated Leak Check (`scripts/package-scorm.mjs`):** Fail closed if any SCORM `dist/` asset contains Tier 2 sentinels (`pf-2turn-01`, `fp_admin_wb_v2_pf_`, `ReviewerPeek`, `Load Sample Progress`, `CompetencyDashboard`) or (under `--require-brand`) portfolio brand hexes (`#43307A`, `#6D4CC2`, `#FDE68A`).
5. **Runtime Fallback Guard (`!isScorm`):** Whenever `findScorm12Api()` detects `window.API`, suppress all Tier 2 modules and enforce zero `localStorage` access.