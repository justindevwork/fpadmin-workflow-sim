export const SCHEMA_VERSION = 1 as const;
export const SCHEMA_VERSION_V1 = 1 as const;
export const SCHEMA_VERSION_V2 = 2 as const;
export const SUPPORTED_SCHEMA_VERSIONS = [1, 2] as const;
export type SchemaVersion = (typeof SUPPORTED_SCHEMA_VERSIONS)[number];

export const PORTFOLIO_STORAGE_PREFIX = 'fp_admin_wb_v2_pf_';

export function getPortfolioStorageKey(scenarioId: string): string {
  return `${PORTFOLIO_STORAGE_PREFIX}${scenarioId}`;
}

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

export type TicketTier = 1 | 2 | 3;
export type DispositionCode = 'EN' | 'PH' | 'FH' | 'RP';
export type RecipientCode = 'CSM' | 'ADV' | 'PP' | 'CL';
export type RevealLevel = 'none' | 'attempt1_summary' | 'full';

export interface KeyValueRow {
  label: string;
  value: string;
  isNumeric?: boolean;
}

export interface PolicyRuleItem {
  ruleCode: string;
  heading: string;
  ruleText: string;
}

export interface EvidenceTab1WorkOrder {
  ticketRef: string;
  receivedAt: string;
  requestedBy: string;
  slaLabel: string;
  workOrderSummary: string;
  requestedTasks: string[];
  crmSnapshot: {
    householdType: 'Individual' | 'Joint';
    clientNames: string[];
    adviserName: string;
    onshoreCsmName: string;
    crmFields: KeyValueRow[];
    accountsTable: { columns: string[]; rows: string[][] };
  };
  opsPolicyCard: {
    cardTitle: string;
    effectiveFy: 'FY2026–27';
    rules: PolicyRuleItem[];
  };
}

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

export interface ComplianceDocumentItem {
  id: string;
  docCategory: ComplianceDocCategory;
  title: string;
  factualStatusLabel: string;
  dated: string;
  fields: KeyValueRow[];
  excerpts?: string[];
}

export interface InboxMessageItem {
  id: string;
  channel:
    | 'Client Email'
    | 'Internal Note'
    | 'Provider Call Note'
    | 'Insurer Portal Notice'
    | 'Provider Notice';
  fromName: string;
  fromRole: string;
  to: string;
  timestamp: string;
  subject: string;
  bodyParagraphs: string[];
  attachments?: string[];
}

export interface DefectOption {
  id: string;
  label: string;
  internalKey?: string;
  learnerLabel?: string;
  isTrueBlocker: boolean;
  debriefExplanation: string;
  evidenceAnchor: string;
}

export interface Stage1Spec {
  prompt: string;
  dispositionOptions: Array<{ code: DispositionCode; label: string; helperText: string }>;
  correctDisposition: DispositionCode;
  dispositionDebrief: string;
  defectsPrompt: string;
  defects: DefectOption[];
}

export interface ChoiceOption {
  id: string;
  label: string;
}

interface Stage2ConfigFieldBase {
  id: string;
  label: string;
  helperText?: string;
  points: number;
  debriefExplanation: string;
  evidenceAnchor: string;
}

export interface Stage2RadioField extends Stage2ConfigFieldBase {
  controlType: 'radio';
  options: ChoiceOption[];
  correctOptionId: string;
}

export interface Stage2SelectField extends Stage2ConfigFieldBase {
  controlType: 'select';
  placeholder: string;
  options: ChoiceOption[];
  correctOptionId: string;
}

export interface Stage2NumberField extends Stage2ConfigFieldBase {
  controlType: 'number';
  prefix?: string;
  suffix?: string;
  min: number;
  max: number;
  step: number;
  correctValue: number;
  tolerance: number;
}

export type Stage2ConfigField = Stage2RadioField | Stage2SelectField | Stage2NumberField;

export interface SequenceStepOption {
  id: string;
  label: string;
}

export type Stage2ModuleType =
  | 'config_and_sequence'
  | 'batch_triage_table'
  | 'form_audit_inspector';

/* --- Primitive 1: Existing v1.0 Config & Sequence (ticket-01..03) --- */
export interface Stage2ConfigAndSequenceSpec {
  moduleType?: 'config_and_sequence';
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
  placeholder: string;
  options: BatchTriageOption[];
}

export interface BatchTriageRow extends DualLabel {
  id: string; // 1..4 chars (e.g., "r1".."r6")
  itemSubtitle: string;
  sourceTag: string;
  correctOptionByCol: Record<string, string>;
  pointsByCol: Record<string, number>;
  debriefExplanation: string;
  evidenceAnchor: string; // Must match /^Tab [123]: /
}

export interface Stage2BatchTriageSpec {
  moduleType: 'batch_triage_table';
  sectionTitle: string;
  taskInstruction: string;
  antiSpoilerNotice: string;
  itemColumnHeader: string;
  columns: [BatchTriageColumn, BatchTriageColumn];
  rows: BatchTriageRow[];
}

/* --- Primitive 3: Form Audit Inspector (ticket-06, ticket-07) --- */
export interface FormAuditReasonOption extends DualLabel {
  /** 1..4 chars; MUST NOT be "ok" or "f" (reserved suspendCodec wire tokens) */
  id: string;
}

interface FormAuditItemBase extends DualLabel {
  id: string; // 1..4 chars (e.g., "i1".."i7")
  formSectionLabel: string;
  submittedFormValue: string;
  supportingSnippet?: string;
  reasonOptions: FormAuditReasonOption[];
  debriefExplanation: string;
  evidenceAnchor: string; // Must match /^Tab [123]: /
}

export interface FormAuditDefectItem extends FormAuditItemBase {
  isDefect: true;
  correctReasonId: string;
  detectPoints: number;
  reasonPoints: number;
}

export interface FormAuditCleanItem extends FormAuditItemBase {
  isDefect: false;
  cleanPassPoints: number;
}

export type FormAuditItem = FormAuditDefectItem | FormAuditCleanItem;

export interface Stage2FormAuditSpec {
  moduleType: 'form_audit_inspector';
  sectionTitle: string;
  taskInstruction: string;
  antiSpoilerNotice: string;
  passOptionLabel: string;
  flagOptionLabel: string;
  reasonSelectPlaceholder: string;
  items: FormAuditItem[];
}

export type Stage2Spec =
  | Stage2ConfigAndSequenceSpec
  | Stage2BatchTriageSpec
  | Stage2FormAuditSpec;

export interface BoundaryRuleOption {
  id: string;
  label: string;
}

export interface FactPointOption {
  id: string;
  label: string;
  isMandatory: boolean;
  debriefExplanation: string;
}

export interface Stage3Spec {
  prompt: string;
  recipientOptions: Array<{ code: RecipientCode; label: string }>;
  correctRecipient: RecipientCode;
  recipientDebrief: string;
  boundaryRulePrompt: string;
  boundaryRules: BoundaryRuleOption[];
  correctBoundaryRuleId: string;
  boundaryRuleDebrief: string;
  factPointsPrompt: string;
  factPoints: FactPointOption[];
  modelEscalationNote: string;
}

interface CriticalHarmRuleBase {
  id: string;
  stage: 1 | 2 | 3;
  riskCategory: string;
  learnerRiskHeading?: string;
  attempt1Hint: string;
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
      requiredReasonId?: string;
    });

export interface TicketCartridge {
  schemaVersion: SchemaVersion;
  id: string;
  scormScoId: string;
  tier: TicketTier;
  title: string;
  scenarioBrief: string;
  effectiveFy: 'FY2026–27';
  passThreshold: 80;
  criticalHarmCap: 65;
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

/* --- Polymorphic Stage 2 Submissions --- */

export interface Stage2ConfigAndSequenceSubmission {
  moduleType?: 'config_and_sequence';
  configValues: Record<string, string | number | null>;
  sequenceOrder: [string | null, string | null, string | null, string | null];
}

export interface Stage2BatchTriageSubmission {
  moduleType: 'batch_triage_table';
  cellSelections: Record<string, Record<string, string | null>>;
}

export interface FormAuditItemDecision {
  status: 'ok' | 'flag' | null;
  reasonId: string | null;
}

export interface Stage2FormAuditSubmission {
  moduleType: 'form_audit_inspector';
  itemDecisions: Record<string, FormAuditItemDecision>;
}

export type Stage2Submission =
  | Stage2ConfigAndSequenceSubmission
  | Stage2BatchTriageSubmission
  | Stage2FormAuditSubmission;

export interface TicketSubmission<S2 extends Stage2Submission = Stage2Submission> {
  stage1: { disposition: DispositionCode | null; selectedDefectIds: string[] };
  stage2: S2;
  stage3: {
    recipient: RecipientCode | null;
    boundaryRuleId: string | null;
    selectedFactIds: string[];
  };
}

/* --- Tier 2 Portfolio-Exclusive Contract: PortfolioTwoTurnCartridge --- */

export type ConsequenceFlagId = string;

export interface ConsequenceFlagSpec extends DualLabel {
  id: ConsequenceFlagId;
  severity: 'clean_path' | 'operational_fallout' | 'critical_cascade';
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
  id: string;
  emitsFlagId: ConsequenceFlagId;
  matchMode: 'any' | 'all';
  predicates: Turn1ConsequencePredicate[];
  auditTrailExplanation: string;
}

export interface ConditionalDefectOption extends DefectOption {
  requiredWhenFlag?: ConsequenceFlagId;
}

export interface ConditionalFactPointOption extends FactPointOption {
  requiredWhenFlag?: ConsequenceFlagId;
}

export interface Turn2ConditionalEvidenceInjection {
  id: string;
  injectWhenFlag: ConsequenceFlagId;
  invertCondition?: boolean;
  targetTab: 'tab2ComplianceFile' | 'tab3Inbox';
  document?: ComplianceDocumentItem;
  message?: InboxMessageItem;
}

export interface PortfolioTurn1Spec {
  dayLabel: string;
  turnBrief: string;
  evidence: TicketCartridge['evidence'];
  stepA: Stage1Spec;
  stepB: Stage2ConfigAndSequenceSpec;
  stepC: Stage3Spec;
}

export interface PortfolioTurn2Spec {
  dayLabel: string;
  curveballHeadline: string;
  curveballSummary: string;
  mandatoryEvidenceUpdates: {
    updatedWorkOrderNotes: string[];
    documents: ComplianceDocumentItem[];
    messages: InboxMessageItem[];
  };
  conditionalInjections: Turn2ConditionalEvidenceInjection[];
  stepA: Omit<Stage1Spec, 'defects'> & { defects: ConditionalDefectOption[] };
  stepB: {
    sectionTitle: string;
    antiSpoilerNotice: string;
    configFields: Stage2ConfigField[];
  };
  stepC: Omit<Stage3Spec, 'factPoints'> & { factPoints: ConditionalFactPointOption[] };
}

export type PortfolioCriticalHarmRule = CriticalHarmRule & {
  turn: 1 | 2;
};

export interface PortfolioTwoTurnCartridge {
  schemaVersion: typeof SCHEMA_VERSION_V2;
  tier2Only: true;
  id: string;
  title: string;
  scenarioBrief: string;
  effectiveFy: 'FY2026–27';
  passThreshold: 80;
  criticalHarmCap: 65;
  revealMode: 'progressive' | 'immediate';
  competencyPillars: CompetencyPillarKey[];
  turn1: PortfolioTurn1Spec;
  consequenceFlags: ConsequenceFlagSpec[];
  consequenceRules: ConsequenceRule[];
  turn2: PortfolioTurn2Spec;
  criticalHarmRules: PortfolioCriticalHarmRule[];
}

export interface PortfolioTurn1Submission {
  stepA: { disposition: DispositionCode | null; selectedDefectIds: string[] };
  stepB: {
    configValues: Record<string, string | number | null>;
    sequenceOrder: [string | null, string | null, string | null, string | null];
  };
  stepC: {
    recipient: RecipientCode | null;
    boundaryRuleId: string | null;
    selectedFactIds: string[];
  };
}

export interface PortfolioTurn2Submission {
  stepA: { disposition: DispositionCode | null; selectedDefectIds: string[] };
  stepB: {
    configValues: Record<string, string | number | null>;
  };
  stepC: {
    recipient: RecipientCode | null;
    boundaryRuleId: string | null;
    selectedFactIds: string[];
  };
}

export interface PortfolioTwoTurnSubmission {
  turn1: PortfolioTurn1Submission;
  turn2: PortfolioTurn2Submission;
}

/* --- Additive Pure Domain Evaluation & Persistence Types --- */

export interface SubmissionValidation {
  isComplete: boolean;
  stage1: {
    isComplete: boolean;
    hasDisposition: boolean;
    hasAtLeastOneDefect: boolean;
  };
  stage2: {
    moduleType: Stage2ModuleType;
    isComplete: boolean;
    missingOrInvalidFieldIds: string[];
    outOfBoundsNumberFieldIds: string[];
    hasAllFourSteps: boolean;
    hasDuplicateSteps: boolean;
    duplicateStepIds: string[];
    missingTriageCells: Array<{ rowId: string; colId: string }>;
    unansweredAuditItemIds: string[];
    unreasonedFlaggedItemIds: string[];
  };
  stage3: {
    isComplete: boolean;
    hasRecipient: boolean;
    hasBoundaryRule: boolean;
    hasAtLeastOneFact: boolean;
  };
  missingReasons: string[];
}

export interface Stage1Breakdown {
  dispositionCorrect: boolean;
  dispositionPoints: number;
  dispositionMax: 10;
  truePositives: number;
  falsePositives: number;
  totalTrueBlockers: number;
  defectsPoints: number;
  defectsMax: 20;
  totalPoints: number;
  maxPoints: 30;
  percent: number;
}

export interface Stage2ConfigFieldBreakdown {
  fieldId: string;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
  submittedValue: string | number | null;
}

export interface Stage2ConfigAndSequenceBreakdown {
  moduleType: 'config_and_sequence';
  configFields: Stage2ConfigFieldBreakdown[];
  configPoints: number;
  configMax: 25;
  sequenceSlotCorrect: [boolean, boolean, boolean, boolean];
  sequencePoints: number;
  sequenceMax: 20;
  totalPoints: number;
  maxPoints: 45;
  percent: number;
}

export interface Stage2TriageCellBreakdown {
  colId: string;
  submittedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
}

export interface Stage2TriageRowBreakdown {
  rowId: string;
  cells: Record<string, Stage2TriageCellBreakdown>;
  earnedPoints: number;
  maxPoints: number;
}

export interface Stage2BatchTriageBreakdown {
  moduleType: 'batch_triage_table';
  rows: Stage2TriageRowBreakdown[];
  totalPoints: number;
  maxPoints: 45;
  percent: number;
}

export interface Stage2AuditItemBreakdown {
  itemId: string;
  isDefect: boolean;
  submittedStatus: 'ok' | 'flag' | null;
  submittedReasonId: string | null;
  detectedCorrectly: boolean;
  reasonCorrect: boolean;
  earnedPoints: number;
  maxPoints: number;
}

export interface Stage2FormAuditBreakdown {
  moduleType: 'form_audit_inspector';
  items: Stage2AuditItemBreakdown[];
  totalPoints: number;
  maxPoints: 45;
  percent: number;
}

export type Stage2Breakdown =
  | Stage2ConfigAndSequenceBreakdown
  | Stage2BatchTriageBreakdown
  | Stage2FormAuditBreakdown;

export interface Stage3Breakdown {
  recipientCorrect: boolean;
  recipientPoints: number;
  recipientMax: 8;
  boundaryRuleCorrect: boolean;
  boundaryRulePoints: number;
  boundaryRuleMax: 7;
  truePositives: number;
  falsePositives: number;
  totalMandatoryFacts: number;
  factPoints: number;
  factPointsMax: 10;
  totalPoints: number;
  maxPoints: 25;
  percent: number;
}

export interface TriggeredCriticalHarm {
  id: string;
  stage: 1 | 2 | 3;
  riskCategory: string;
  learnerRiskHeading?: string;
  attempt1Hint: string;
  fullDebrief: string;
}

export interface EvaluationResult {
  rawScoreExact: number;
  rawScore: number;
  finalScore: number;
  criticalHarmTriggered: boolean;
  criticalHarmCapApplied: boolean;
  triggeredCriticalHarms: TriggeredCriticalHarm[];
  passed: boolean;
  stage1: Stage1Breakdown;
  stage2: Stage2Breakdown;
  stage3: Stage3Breakdown;
}

export interface PortfolioTriggeredCriticalHarm extends TriggeredCriticalHarm {
  turn: 1 | 2;
}

export interface PortfolioTurn1Breakdown {
  stepA: {
    dispositionCorrect: boolean;
    dispositionPoints: number;
    dispositionMax: 5;
    truePositives: number;
    falsePositives: number;
    totalTrueBlockers: number;
    defectsPoints: number;
    defectsMax: 10;
    totalPoints: number;
    maxPoints: 15;
    percent: number;
  };
  stepB: {
    configFields: Stage2ConfigFieldBreakdown[];
    configPoints: number;
    configMax: 12;
    sequenceSlotCorrect: [boolean, boolean, boolean, boolean];
    sequencePoints: number;
    sequenceMax: 8;
    totalPoints: number;
    maxPoints: 20;
    percent: number;
  };
  stepC: {
    recipientCorrect: boolean;
    recipientPoints: number;
    recipientMax: 5;
    boundaryRuleCorrect: boolean;
    boundaryRulePoints: number;
    boundaryRuleMax: 4;
    truePositives: number;
    falsePositives: number;
    totalMandatoryFacts: number;
    factPoints: number;
    factPointsMax: 6;
    totalPoints: number;
    maxPoints: 15;
    percent: number;
  };
  totalPoints: number;
  maxPoints: 50;
  percent: number;
}

export interface PortfolioTurn2Breakdown {
  stepA: {
    dispositionCorrect: boolean;
    dispositionPoints: number;
    dispositionMax: 5;
    activeDefectIds: string[];
    truePositives: number;
    falsePositives: number;
    activeTrueBlockers: number;
    defectsPoints: number;
    defectsMax: 10;
    totalPoints: number;
    maxPoints: 15;
    percent: number;
  };
  stepB: {
    configFields: Stage2ConfigFieldBreakdown[];
    configPoints: number;
    configMax: 20;
    totalPoints: number;
    maxPoints: 20;
    percent: number;
  };
  stepC: {
    recipientCorrect: boolean;
    recipientPoints: number;
    recipientMax: 5;
    boundaryRuleCorrect: boolean;
    boundaryRulePoints: number;
    boundaryRuleMax: 4;
    activeFactIds: string[];
    truePositives: number;
    falsePositives: number;
    activeMandatoryFacts: number;
    factPoints: number;
    factPointsMax: 6;
    totalPoints: number;
    maxPoints: 15;
    percent: number;
  };
  totalPoints: number;
  maxPoints: 50;
  percent: number;
}

export interface PortfolioEvaluationResult {
  rawScoreExact: number;
  rawScore: number;
  finalScore: number;
  criticalHarmTriggered: boolean;
  criticalHarmCapApplied: boolean;
  triggeredCriticalHarms: PortfolioTriggeredCriticalHarm[];
  passed: boolean;
  activeFlags: ConsequenceFlagId[];
  turn1: PortfolioTurn1Breakdown;
  turn2: PortfolioTurn2Breakdown;
}

export interface PersistedTicketState {
  schemaVersion: SchemaVersion;
  ticketId: string;
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  revealLevel: RevealLevel;
  draft: TicketSubmission;
  lastSubmitted: TicketSubmission | null;
}

export interface PersistedPortfolioState {
  schemaVersion: typeof SCHEMA_VERSION_V2;
  scenarioId: string;
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  revealLevel: RevealLevel;
  turn1Locked: boolean;
  activeFlags: ConsequenceFlagId[];
  draft: PortfolioTwoTurnSubmission;
  lastSubmitted: PortfolioTwoTurnSubmission | null;
}

/* --- Module Type Resolvers & Type Guards --- */

export function resolveStage2ModuleType(
  stage2: Stage2Spec | Stage2Submission | Stage2Breakdown,
): Stage2ModuleType {
  return stage2.moduleType ?? 'config_and_sequence';
}

export function isConfigAndSequenceSpec(
  stage2: Stage2Spec,
): stage2 is Stage2ConfigAndSequenceSpec {
  return resolveStage2ModuleType(stage2) === 'config_and_sequence';
}

export function isBatchTriageSpec(stage2: Stage2Spec): stage2 is Stage2BatchTriageSpec {
  return resolveStage2ModuleType(stage2) === 'batch_triage_table';
}

export function isFormAuditSpec(stage2: Stage2Spec): stage2 is Stage2FormAuditSpec {
  return resolveStage2ModuleType(stage2) === 'form_audit_inspector';
}

export function isConfigAndSequenceSubmission(
  stage2: Stage2Submission,
): stage2 is Stage2ConfigAndSequenceSubmission {
  return resolveStage2ModuleType(stage2) === 'config_and_sequence';
}

export function isBatchTriageSubmission(
  stage2: Stage2Submission,
): stage2 is Stage2BatchTriageSubmission {
  return resolveStage2ModuleType(stage2) === 'batch_triage_table';
}

export function isFormAuditSubmission(
  stage2: Stage2Submission,
): stage2 is Stage2FormAuditSubmission {
  return resolveStage2ModuleType(stage2) === 'form_audit_inspector';
}

export function hasStage2DraftInput(stage2: Stage2Submission): boolean {
  if (isConfigAndSequenceSubmission(stage2)) {
    const hasConfigValue = Object.values(stage2.configValues).some(
      (val) => val !== null && val !== undefined,
    );
    const hasSequenceValue = stage2.sequenceOrder.some((val) => val !== null);
    return hasConfigValue || hasSequenceValue;
  }
  if (isBatchTriageSubmission(stage2)) {
    return Object.values(stage2.cellSelections).some((row) =>
      Object.values(row).some((val) => val !== null && val !== undefined),
    );
  }
  return Object.values(stage2.itemDecisions).some(
    (dec) => dec.status !== null || dec.reasonId !== null,
  );
}

/* --- Factory Helpers --- */

export function createEmptySubmission(cartridge: TicketCartridge): TicketSubmission {
  const s2 = cartridge.stages.stage2;
  let stage2: Stage2Submission;

  if (isConfigAndSequenceSpec(s2)) {
    const configValues: Record<string, string | number | null> = {};
    for (const field of s2.configFields) {
      configValues[field.id] = null;
    }
    if (cartridge.schemaVersion === SCHEMA_VERSION_V1) {
      // Preserve exact v1 shape (no moduleType key) for frozen v1 deepEqual assertions
      stage2 = {
        configValues,
        sequenceOrder: [null, null, null, null],
      };
    } else {
      stage2 = {
        moduleType: 'config_and_sequence',
        configValues,
        sequenceOrder: [null, null, null, null],
      };
    }
  } else if (isBatchTriageSpec(s2)) {
    const cellSelections: Record<string, Record<string, string | null>> = {};
    const [col0, col1] = s2.columns;
    for (const row of s2.rows) {
      cellSelections[row.id] = {
        [col0.id]: null,
        [col1.id]: null,
      };
    }
    stage2 = {
      moduleType: 'batch_triage_table',
      cellSelections,
    };
  } else {
    const itemDecisions: Record<string, FormAuditItemDecision> = {};
    for (const item of s2.items) {
      itemDecisions[item.id] = { status: null, reasonId: null };
    }
    stage2 = {
      moduleType: 'form_audit_inspector',
      itemDecisions,
    };
  }

  return {
    stage1: {
      disposition: null,
      selectedDefectIds: [],
    },
    stage2,
    stage3: {
      recipient: null,
      boundaryRuleId: null,
      selectedFactIds: [],
    },
  };
}

export function createInitialPersistedState(cartridge: TicketCartridge): PersistedTicketState {
  return {
    schemaVersion: cartridge.schemaVersion,
    ticketId: cartridge.id,
    attempts: 0,
    bestScore: null,
    bestPassed: false,
    revealLevel: 'none',
    draft: createEmptySubmission(cartridge),
    lastSubmitted: null,
  };
}

export function createEmptyPortfolioSubmission(
  cartridge: PortfolioTwoTurnCartridge,
): PortfolioTwoTurnSubmission {
  const t1ConfigValues: Record<string, string | number | null> = {};
  for (const field of cartridge.turn1.stepB.configFields) {
    t1ConfigValues[field.id] = null;
  }
  const t2ConfigValues: Record<string, string | number | null> = {};
  for (const field of cartridge.turn2.stepB.configFields) {
    t2ConfigValues[field.id] = null;
  }

  return {
    turn1: {
      stepA: { disposition: null, selectedDefectIds: [] },
      stepB: { configValues: t1ConfigValues, sequenceOrder: [null, null, null, null] },
      stepC: { recipient: null, boundaryRuleId: null, selectedFactIds: [] },
    },
    turn2: {
      stepA: { disposition: null, selectedDefectIds: [] },
      stepB: { configValues: t2ConfigValues },
      stepC: { recipient: null, boundaryRuleId: null, selectedFactIds: [] },
    },
  };
}

export function createInitialPortfolioState(
  cartridge: PortfolioTwoTurnCartridge,
): PersistedPortfolioState {
  return {
    schemaVersion: SCHEMA_VERSION_V2,
    scenarioId: cartridge.id,
    attempts: 0,
    bestScore: null,
    bestPassed: false,
    revealLevel: 'none',
    turn1Locked: false,
    activeFlags: [],
    draft: createEmptyPortfolioSubmission(cartridge),
    lastSubmitted: null,
  };
}
