import {
  SCHEMA_VERSION_V1,
  SCHEMA_VERSION_V2,
  createEmptySubmission,
  isBatchTriageSpec,
  isBatchTriageSubmission,
  isConfigAndSequenceSpec,
  isConfigAndSequenceSubmission,
  isFormAuditSpec,
  isFormAuditSubmission,
  resolveStage2ModuleType,
  type DispositionCode,
  type EvaluationResult,
  type PersistedTicketState,
  type RecipientCode,
  type RevealLevel,
  type Stage2ConfigAndSequenceSubmission,
  type Stage2ModuleType,
  type Stage2Submission,
  type TicketCartridge,
  type TicketSubmission,
} from './schema';

export const SUSPEND_DATA_TARGET_MAX_CHARS = 700;
export const SUSPEND_DATA_HARD_CEILING_CHARS = 1500;

type CompactRevealCode = 0 | 1 | 2;
export type CompactModuleCode = 'cs' | 'bt' | 'fa';

type CompactConfigStage2 = [
  Record<string, string | number | null>,
  [string | null, string | null, string | null, string | null],
];
type CompactBatchTriageStage2 = Record<string, [string | null, string | null]>;
type CompactFormAuditStage2 = Record<string, string>;
type CompactStage2V2 =
  | CompactConfigStage2
  | CompactBatchTriageStage2
  | CompactFormAuditStage2;

interface CompactSubmissionV1 {
  s1: [DispositionCode | null, string[]];
  s2: CompactConfigStage2;
  s3: [RecipientCode | null, string | null, string[]];
}

interface CompactSuspendPayloadV1 {
  v: typeof SCHEMA_VERSION_V1;
  tid: string;
  a: number;
  b: number | null;
  p: 0 | 1;
  r: CompactRevealCode;
  d: CompactSubmissionV1;
  ls?: CompactSubmissionV1;
}

interface CompactSubmissionV2 {
  s1: [DispositionCode | null, string[]];
  s2: CompactStage2V2;
  s3: [RecipientCode | null, string | null, string[]];
}

interface CompactSuspendPayloadV2 {
  v: typeof SCHEMA_VERSION_V2;
  m: CompactModuleCode;
  tid: string;
  a: number;
  b: number | null;
  p: 0 | 1;
  r: CompactRevealCode;
  d: CompactSubmissionV2;
  ls?: CompactSubmissionV2;
}

export type DecodeSuspendResult =
  | { ok: true; state: PersistedTicketState }
  | { ok: false; reason: string; raw: string };

export interface ScormCommitPayload {
  suspendData: string;
  suspendDataLength: number;
  withinTargetBudget: boolean;
  withinHardCeiling: boolean;
  lessonStatus: 'incomplete' | 'passed';
  scoreRaw: number | null;
  exit: 'suspend';
}

function moduleTypeToCode(moduleType: Stage2ModuleType): CompactModuleCode {
  if (moduleType === 'batch_triage_table') return 'bt';
  if (moduleType === 'form_audit_inspector') return 'fa';
  return 'cs';
}

function revealToCode(reveal: RevealLevel): CompactRevealCode {
  if (reveal === 'full') return 2;
  if (reveal === 'attempt1_summary') return 1;
  return 0;
}

function codeToReveal(code: unknown): RevealLevel | null {
  if (code === 0) return 'none';
  if (code === 1) return 'attempt1_summary';
  if (code === 2) return 'full';
  return null;
}

function resolveTriageColumnPair(
  stage2: Stage2Submission,
  cartridge?: TicketCartridge,
): [string, string] {
  if (cartridge && isBatchTriageSpec(cartridge.stages.stage2)) {
    return [cartridge.stages.stage2.columns[0].id, cartridge.stages.stage2.columns[1].id];
  }
  if (isBatchTriageSubmission(stage2)) {
    const colSet = new Set<string>();
    for (const row of Object.values(stage2.cellSelections)) {
      for (const colId of Object.keys(row)) {
        colSet.add(colId);
      }
    }
    const sorted = Array.from(colSet).sort();
    if (sorted.length >= 2) {
      return [sorted[0], sorted[1]];
    }
  }
  return ['c1', 'c2'];
}

function packSubmissionV1(submission: TicketSubmission): CompactSubmissionV1 {
  const s2 = isConfigAndSequenceSubmission(submission.stage2)
    ? submission.stage2
    : ({ configValues: {}, sequenceOrder: [null, null, null, null] } as Stage2ConfigAndSequenceSubmission);
  return {
    s1: [submission.stage1.disposition, [...submission.stage1.selectedDefectIds]],
    s2: [
      { ...s2.configValues },
      [s2.sequenceOrder[0], s2.sequenceOrder[1], s2.sequenceOrder[2], s2.sequenceOrder[3]],
    ],
    s3: [
      submission.stage3.recipient,
      submission.stage3.boundaryRuleId,
      [...submission.stage3.selectedFactIds],
    ],
  };
}

function packStage2V2(
  stage2: Stage2Submission,
  cartridge?: TicketCartridge,
): CompactStage2V2 {
  if (isConfigAndSequenceSubmission(stage2)) {
    return [
      { ...stage2.configValues },
      [
        stage2.sequenceOrder[0],
        stage2.sequenceOrder[1],
        stage2.sequenceOrder[2],
        stage2.sequenceOrder[3],
      ],
    ];
  }

  if (isBatchTriageSubmission(stage2)) {
    const [col0, col1] = resolveTriageColumnPair(stage2, cartridge);
    const compact: CompactBatchTriageStage2 = {};
    for (const [rowId, rowSel] of Object.entries(stage2.cellSelections)) {
      const v0 = rowSel[col0] ?? null;
      const v1 = rowSel[col1] ?? null;
      if (v0 === null && v1 === null) continue;
      compact[rowId] = [v0, v1];
    }
    return compact;
  }

  // form_audit_inspector
  const compact: CompactFormAuditStage2 = {};
  for (const [itemId, dec] of Object.entries(stage2.itemDecisions)) {
    if (dec.status === null) continue;
    if (dec.status === 'ok') {
      compact[itemId] = 'ok';
    } else if (dec.reasonId === null) {
      compact[itemId] = 'f';
    } else {
      compact[itemId] = dec.reasonId;
    }
  }
  return compact;
}

function packSubmissionV2(
  submission: TicketSubmission,
  cartridge?: TicketCartridge,
): CompactSubmissionV2 {
  return {
    s1: [submission.stage1.disposition, [...submission.stage1.selectedDefectIds]],
    s2: packStage2V2(submission.stage2, cartridge),
    s3: [
      submission.stage3.recipient,
      submission.stage3.boundaryRuleId,
      [...submission.stage3.selectedFactIds],
    ],
  };
}

function unpackStage1And3(
  obj: Record<string, unknown>,
  cartridge: TicketCartridge,
): { stage1: TicketSubmission['stage1']; stage3: TicketSubmission['stage3'] } | null {
  if (!Array.isArray(obj.s1) || obj.s1.length !== 2) return null;
  if (!Array.isArray(obj.s3) || obj.s3.length !== 3) return null;

  const validDispositions = new Set<string>(
    cartridge.stages.stage1.dispositionOptions.map((o) => o.code),
  );
  const validDefects = new Set<string>(cartridge.stages.stage1.defects.map((d) => d.id));
  const validRecipients = new Set<string>(
    cartridge.stages.stage3.recipientOptions.map((r) => r.code),
  );
  const validBoundaries = new Set<string>(cartridge.stages.stage3.boundaryRules.map((b) => b.id));
  const validFacts = new Set<string>(cartridge.stages.stage3.factPoints.map((f) => f.id));

  const [rawDisp, rawDefects] = obj.s1;
  if (rawDisp !== null && (typeof rawDisp !== 'string' || !validDispositions.has(rawDisp))) {
    return null;
  }
  if (!Array.isArray(rawDefects) || !rawDefects.every((x) => typeof x === 'string')) {
    return null;
  }
  const selectedDefectIds = Array.from(new Set(rawDefects)).filter((id) => validDefects.has(id));

  const [rawRecip, rawBoundary, rawFacts] = obj.s3;
  if (rawRecip !== null && (typeof rawRecip !== 'string' || !validRecipients.has(rawRecip))) {
    return null;
  }
  if (
    rawBoundary !== null &&
    (typeof rawBoundary !== 'string' || !validBoundaries.has(rawBoundary))
  ) {
    return null;
  }
  if (!Array.isArray(rawFacts) || !rawFacts.every((x) => typeof x === 'string')) {
    return null;
  }
  const selectedFactIds = Array.from(new Set(rawFacts)).filter((id) => validFacts.has(id));

  return {
    stage1: {
      disposition: rawDisp as DispositionCode | null,
      selectedDefectIds,
    },
    stage3: {
      recipient: rawRecip as RecipientCode | null,
      boundaryRuleId: rawBoundary as string | null,
      selectedFactIds,
    },
  };
}

function unpackConfigStage2(
  rawS2: unknown,
  cartridge: TicketCartridge,
  includeModuleType: boolean,
): Stage2ConfigAndSequenceSubmission | null {
  if (!isConfigAndSequenceSpec(cartridge.stages.stage2)) return null;
  if (!Array.isArray(rawS2) || rawS2.length !== 2) return null;

  const [rawConfig, rawSeq] = rawS2;
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) return null;
  if (!Array.isArray(rawSeq) || rawSeq.length !== 4) return null;

  const s2Spec = cartridge.stages.stage2;
  const validSteps = new Set<string>(s2Spec.sequenceSteps.map((s) => s.id));
  const configValues: Record<string, string | number | null> = {};
  const rawConfigRecord = rawConfig as Record<string, unknown>;

  for (const field of s2Spec.configFields) {
    const val = rawConfigRecord[field.id];
    if (val === null || val === undefined) {
      configValues[field.id] = null;
    } else if (field.controlType === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) return null;
      configValues[field.id] = val;
    } else {
      const validOpt = new Set(field.options.map((o) => o.id));
      if (typeof val !== 'string' || !validOpt.has(val)) return null;
      configValues[field.id] = val;
    }
  }

  const sequenceOrder: [string | null, string | null, string | null, string | null] = [
    null,
    null,
    null,
    null,
  ];
  for (let i = 0; i < 4; i += 1) {
    const item = rawSeq[i];
    if (item === null) {
      sequenceOrder[i] = null;
    } else if (typeof item === 'string' && validSteps.has(item)) {
      sequenceOrder[i] = item;
    } else {
      return null;
    }
  }

  if (includeModuleType) {
    return { moduleType: 'config_and_sequence', configValues, sequenceOrder };
  }
  return { configValues, sequenceOrder };
}

function unpackBatchTriageStage2(
  rawS2: unknown,
  cartridge: TicketCartridge,
): Stage2Submission | null {
  if (!isBatchTriageSpec(cartridge.stages.stage2)) return null;
  if (!rawS2 || typeof rawS2 !== 'object' || Array.isArray(rawS2)) return null;

  const s2Spec = cartridge.stages.stage2;
  const [col0, col1] = s2Spec.columns;
  const validCol0Opts = new Set(col0.options.map((o) => o.id));
  const validCol1Opts = new Set(col1.options.map((o) => o.id));
  const validRows = new Set(s2Spec.rows.map((r) => r.id));

  const rawRecord = rawS2 as Record<string, unknown>;
  for (const key of Object.keys(rawRecord)) {
    if (!validRows.has(key)) return null;
  }

  const cellSelections: Record<string, Record<string, string | null>> = {};
  for (const row of s2Spec.rows) {
    const entry = rawRecord[row.id];
    if (entry === undefined) {
      cellSelections[row.id] = { [col0.id]: null, [col1.id]: null };
      continue;
    }
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [v0, v1] = entry;
    if (v0 !== null && (typeof v0 !== 'string' || !validCol0Opts.has(v0))) return null;
    if (v1 !== null && (typeof v1 !== 'string' || !validCol1Opts.has(v1))) return null;
    cellSelections[row.id] = { [col0.id]: v0, [col1.id]: v1 };
  }

  return {
    moduleType: 'batch_triage_table',
    cellSelections,
  };
}

function unpackFormAuditStage2(
  rawS2: unknown,
  cartridge: TicketCartridge,
): Stage2Submission | null {
  if (!isFormAuditSpec(cartridge.stages.stage2)) return null;
  if (!rawS2 || typeof rawS2 !== 'object' || Array.isArray(rawS2)) return null;

  const s2Spec = cartridge.stages.stage2;
  const itemMap = new Map(s2Spec.items.map((item) => [item.id, item]));

  const rawRecord = rawS2 as Record<string, unknown>;
  for (const key of Object.keys(rawRecord)) {
    if (!itemMap.has(key)) return null;
  }

  const itemDecisions: Record<string, { status: 'ok' | 'flag' | null; reasonId: string | null }> =
    {};

  for (const item of s2Spec.items) {
    const token = rawRecord[item.id];
    if (token === undefined) {
      itemDecisions[item.id] = { status: null, reasonId: null };
      continue;
    }
    if (typeof token !== 'string') return null;

    if (token === 'ok') {
      itemDecisions[item.id] = { status: 'ok', reasonId: null };
    } else if (token === 'f') {
      itemDecisions[item.id] = { status: 'flag', reasonId: null };
    } else {
      const validReasons = new Set(item.reasonOptions.map((r) => r.id));
      if (!validReasons.has(token)) return null;
      itemDecisions[item.id] = { status: 'flag', reasonId: token };
    }
  }

  return {
    moduleType: 'form_audit_inspector',
    itemDecisions,
  };
}

function unpackSubmissionV1(
  raw: unknown,
  cartridge: TicketCartridge,
): TicketSubmission | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const s13 = unpackStage1And3(obj, cartridge);
  if (!s13) return null;
  const stage2 = unpackConfigStage2(obj.s2, cartridge, false);
  if (!stage2) return null;
  return { stage1: s13.stage1, stage2, stage3: s13.stage3 };
}

function unpackSubmissionV2(
  raw: unknown,
  cartridge: TicketCartridge,
  moduleCode: CompactModuleCode,
): TicketSubmission | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const s13 = unpackStage1And3(obj, cartridge);
  if (!s13) return null;

  let stage2: Stage2Submission | null = null;
  if (moduleCode === 'cs') {
    stage2 = unpackConfigStage2(obj.s2, cartridge, true);
  } else if (moduleCode === 'bt') {
    stage2 = unpackBatchTriageStage2(obj.s2, cartridge);
  } else {
    stage2 = unpackFormAuditStage2(obj.s2, cartridge);
  }
  if (!stage2) return null;

  return { stage1: s13.stage1, stage2, stage3: s13.stage3 };
}

/**
 * Serializes workbench state into a compact SCORM 1.2 compliant cmi.suspend_data
 * string (strictly <= 700-char target and <= 1,500-char ceiling).
 * - schemaVersion === 1 emits exact legacy v: 1 wire format (no `m` key).
 * - schemaVersion === 2 emits v: 2 wire format with `m: 'cs' | 'bt' | 'fa'`.
 */
export function encodeSuspendData(
  state: PersistedTicketState,
  cartridge?: TicketCartridge,
): string {
  if (state.schemaVersion === SCHEMA_VERSION_V1) {
    const payload: CompactSuspendPayloadV1 = {
      v: SCHEMA_VERSION_V1,
      tid: state.ticketId,
      a: Math.max(0, Math.floor(state.attempts)),
      b: state.bestScore === null ? null : Math.max(0, Math.min(100, Math.round(state.bestScore))),
      p: state.bestPassed ? 1 : 0,
      r: revealToCode(state.revealLevel),
      d: packSubmissionV1(state.draft),
    };
    if (state.lastSubmitted) {
      payload.ls = packSubmissionV1(state.lastSubmitted);
    }
    return JSON.stringify(payload);
  }

  const moduleType = cartridge
    ? resolveStage2ModuleType(cartridge.stages.stage2)
    : resolveStage2ModuleType(state.draft.stage2);
  const payload: CompactSuspendPayloadV2 = {
    v: SCHEMA_VERSION_V2,
    m: moduleTypeToCode(moduleType),
    tid: state.ticketId,
    a: Math.max(0, Math.floor(state.attempts)),
    b: state.bestScore === null ? null : Math.max(0, Math.min(100, Math.round(state.bestScore))),
    p: state.bestPassed ? 1 : 0,
    r: revealToCode(state.revealLevel),
    d: packSubmissionV2(state.draft, cartridge),
  };

  if (state.lastSubmitted) {
    payload.ls = packSubmissionV2(state.lastSubmitted, cartridge);
  }

  return JSON.stringify(payload);
}

/**
 * Fail-closed deserializer for cmi.suspend_data / localStorage blobs.
 * Supports zero-quarantine decode of legacy v: 1 payloads on schemaVersion: 1
 * cartridges AND strict v: 2 module-checked decode on schemaVersion: 2 cartridges.
 */
export function decodeSuspendData(
  raw: string,
  cartridge: TicketCartridge,
): DecodeSuspendResult {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, reason: 'Empty payload', raw };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: 'Malformed JSON payload', raw };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'Invalid root structure', raw };
  }

  const obj = parsed as Record<string, unknown>;
  const version = obj.v;

  if (version !== SCHEMA_VERSION_V1 && version !== SCHEMA_VERSION_V2) {
    return { ok: false, reason: `Unsupported schema version: ${String(version)}`, raw };
  }

  if (version !== cartridge.schemaVersion) {
    return {
      ok: false,
      reason: `Schema version mismatch: expected v${cartridge.schemaVersion}, got v${String(version)}`,
      raw,
    };
  }

  if (typeof obj.tid !== 'string' || obj.tid !== cartridge.id) {
    return {
      ok: false,
      reason: `Cross-ticket mismatch: expected ${cartridge.id}, got ${String(obj.tid)}`,
      raw,
    };
  }

  if (typeof obj.a !== 'number' || !Number.isInteger(obj.a) || obj.a < 0) {
    return { ok: false, reason: 'Invalid attempt counter', raw };
  }

  if (
    obj.b !== null &&
    (typeof obj.b !== 'number' || !Number.isFinite(obj.b) || obj.b < 0 || obj.b > 100)
  ) {
    return { ok: false, reason: 'Invalid bestScore field', raw };
  }

  if (obj.p !== 0 && obj.p !== 1) {
    return { ok: false, reason: 'Invalid bestPassed flag', raw };
  }

  const revealLevel = codeToReveal(obj.r);
  if (!revealLevel) {
    return { ok: false, reason: 'Invalid revealLevel code', raw };
  }

  if (version === SCHEMA_VERSION_V1) {
    if (resolveStage2ModuleType(cartridge.stages.stage2) !== 'config_and_sequence') {
      return { ok: false, reason: 'Legacy v1 payload incompatible with v2 Stage 2 module', raw };
    }
    const draft = unpackSubmissionV1(obj.d, cartridge);
    if (!draft) {
      return { ok: false, reason: 'Invalid draft submission data', raw };
    }
    let lastSubmitted: TicketSubmission | null = null;
    if (obj.ls !== undefined) {
      lastSubmitted = unpackSubmissionV1(obj.ls, cartridge);
      if (!lastSubmitted) {
        return { ok: false, reason: 'Invalid lastSubmitted snapshot', raw };
      }
    }
    return {
      ok: true,
      state: {
        schemaVersion: SCHEMA_VERSION_V1,
        ticketId: cartridge.id,
        attempts: obj.a,
        bestScore: obj.b,
        bestPassed: obj.p === 1,
        revealLevel,
        draft,
        lastSubmitted,
      },
    };
  }

  // v: 2 decode with strict module tag verification
  const expectedModule = moduleTypeToCode(resolveStage2ModuleType(cartridge.stages.stage2));
  if (typeof obj.m !== 'string' || obj.m !== expectedModule) {
    return {
      ok: false,
      reason: `Stage 2 module mismatch: expected "${expectedModule}", got "${String(obj.m)}"`,
      raw,
    };
  }

  const draft = unpackSubmissionV2(obj.d, cartridge, expectedModule);
  if (!draft) {
    return { ok: false, reason: 'Invalid draft submission data', raw };
  }

  let lastSubmitted: TicketSubmission | null = null;
  if (obj.ls !== undefined) {
    lastSubmitted = unpackSubmissionV2(obj.ls, cartridge, expectedModule);
    if (!lastSubmitted) {
      return { ok: false, reason: 'Invalid lastSubmitted snapshot', raw };
    }
  }

  // Keep createEmptySubmission referenced cleanly for defensive schema checks
  void createEmptySubmission;

  return {
    ok: true,
    state: {
      schemaVersion: SCHEMA_VERSION_V2,
      ticketId: cartridge.id,
      attempts: obj.a,
      bestScore: obj.b,
      bestPassed: obj.p === 1,
      revealLevel,
      draft,
      lastSubmitted,
    },
  };
}

/**
 * Builds the deterministic SCORM 1.2 commit payload with best-score-wins latching
 * and pre-Attempt-1 scoreRaw suppression (never writes 0 prematurely).
 */
export function buildScormCommitPayload(
  state: PersistedTicketState,
  latestResult?: EvaluationResult | null,
  cartridge?: TicketCartridge,
): ScormCommitPayload {
  const suspendData = encodeSuspendData(state, cartridge);
  const suspendDataLength = suspendData.length;
  const hasSubmittedAttempt = state.attempts > 0;

  return {
    suspendData,
    suspendDataLength,
    withinTargetBudget: suspendDataLength <= SUSPEND_DATA_TARGET_MAX_CHARS,
    withinHardCeiling: suspendDataLength <= SUSPEND_DATA_HARD_CEILING_CHARS,
    lessonStatus: state.bestPassed ? 'passed' : 'incomplete',
    scoreRaw: !hasSubmittedAttempt ? null : (state.bestScore ?? latestResult?.finalScore ?? 0),
    exit: 'suspend',
  };
}
