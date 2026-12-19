export const SCHEMA_VERSION = 1 as const;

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

export interface ComplianceDocumentItem {
  id: string;
  docCategory:
    | 'Authority / ATP'
    | 'AML/CTF ID'
    | 'Fee Consent (s99FA / OFA)'
    | 'Beneficiary (BDBN)'
    | 'Super / Insurance Statement'
    | 'Underwriting Notice'
    | 'Application Form Summary';
  title: string;
  factualStatusLabel: string;
  dated: string;
  fields: KeyValueRow[];
  excerpts?: string[];
}

export interface InboxMessageItem {
  id: string;
  channel: 'Client Email' | 'Internal Note' | 'Provider Call Note' | 'Insurer Portal Notice';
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

export interface Stage2Spec {
  sectionTitle: string;
  antiSpoilerNotice: string;
  configFields: Stage2ConfigField[];
  sequencePrompt: string;
  sequenceSteps: [SequenceStepOption, SequenceStepOption, SequenceStepOption, SequenceStepOption];
  correctSequenceOrder: [string, string, string, string];
  sequenceDebrief: string;
}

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
  attempt1Hint: string;
  fullDebrief: string;
}

export type CriticalHarmRule =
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
  | (CriticalHarmRuleBase & { triggerType: 'stage3_fact_selected'; factId: string });

export interface TicketCartridge {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  scormScoId: string;
  tier: TicketTier;
  title: string;
  scenarioBrief: string;
  effectiveFy: 'FY2026–27';
  passThreshold: 80;
  criticalHarmCap: 65;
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

export interface TicketSubmission {
  stage1: { disposition: DispositionCode | null; selectedDefectIds: string[] };
  stage2: {
    configValues: Record<string, string | number | null>;
    sequenceOrder: [string | null, string | null, string | null, string | null];
  };
  stage3: {
    recipient: RecipientCode | null;
    boundaryRuleId: string | null;
    selectedFactIds: string[];
  };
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
    isComplete: boolean;
    missingOrInvalidFieldIds: string[];
    outOfBoundsNumberFieldIds: string[];
    hasAllFourSteps: boolean;
    hasDuplicateSteps: boolean;
    duplicateStepIds: string[];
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

export interface Stage2Breakdown {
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

export interface PersistedTicketState {
  schemaVersion: typeof SCHEMA_VERSION;
  ticketId: string;
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  revealLevel: RevealLevel;
  draft: TicketSubmission;
  lastSubmitted: TicketSubmission | null;
}

export function createEmptySubmission(cartridge: TicketCartridge): TicketSubmission {
  const configValues: Record<string, string | number | null> = {};
  for (const field of cartridge.stages.stage2.configFields) {
    configValues[field.id] = null;
  }
  return {
    stage1: {
      disposition: null,
      selectedDefectIds: [],
    },
    stage2: {
      configValues,
      sequenceOrder: [null, null, null, null],
    },
    stage3: {
      recipient: null,
      boundaryRuleId: null,
      selectedFactIds: [],
    },
  };
}

export function createInitialPersistedState(cartridge: TicketCartridge): PersistedTicketState {
  return {
    schemaVersion: SCHEMA_VERSION,
    ticketId: cartridge.id,
    attempts: 0,
    bestScore: null,
    bestPassed: false,
    revealLevel: 'none',
    draft: createEmptySubmission(cartridge),
    lastSubmitted: null,
  };
}
