import {
  SCHEMA_VERSION,
  createEmptySubmission,
  type DispositionCode,
  type EvaluationResult,
  type PersistedTicketState,
  type RecipientCode,
  type RevealLevel,
  type TicketCartridge,
  type TicketSubmission,
} from './schema';

export const SUSPEND_DATA_TARGET_MAX_CHARS = 700;
export const SUSPEND_DATA_HARD_CEILING_CHARS = 1500;

type CompactRevealCode = 0 | 1 | 2;

interface CompactSubmission {
  s1: [DispositionCode | null, string[]];
  s2: [Record<string, string | number | null>, [string | null, string | null, string | null, string | null]];
  s3: [RecipientCode | null, string | null, string[]];
}

interface CompactSuspendPayload {
  v: typeof SCHEMA_VERSION;
  tid: string;
  a: number;
  b: number | null;
  p: 0 | 1;
  r: CompactRevealCode;
  d: CompactSubmission;
  ls?: CompactSubmission;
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

function packSubmission(submission: TicketSubmission): CompactSubmission {
  return {
    s1: [submission.stage1.disposition, [...submission.stage1.selectedDefectIds]],
    s2: [
      { ...submission.stage2.configValues },
      [
        submission.stage2.sequenceOrder[0],
        submission.stage2.sequenceOrder[1],
        submission.stage2.sequenceOrder[2],
        submission.stage2.sequenceOrder[3],
      ],
    ],
    s3: [
      submission.stage3.recipient,
      submission.stage3.boundaryRuleId,
      [...submission.stage3.selectedFactIds],
    ],
  };
}

function unpackSubmission(
  raw: unknown,
  cartridge: TicketCartridge,
): TicketSubmission | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.s1) || obj.s1.length !== 2) return null;
  if (!Array.isArray(obj.s2) || obj.s2.length !== 2) return null;
  if (!Array.isArray(obj.s3) || obj.s3.length !== 3) return null;

  const validDispositions = new Set<string>(
    cartridge.stages.stage1.dispositionOptions.map((o) => o.code),
  );
  const validDefects = new Set<string>(cartridge.stages.stage1.defects.map((d) => d.id));
  const validSteps = new Set<string>(cartridge.stages.stage2.sequenceSteps.map((s) => s.id));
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

  const [rawConfig, rawSeq] = obj.s2;
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) return null;
  if (!Array.isArray(rawSeq) || rawSeq.length !== 4) return null;

  const base = createEmptySubmission(cartridge);
  const rawConfigRecord = rawConfig as Record<string, unknown>;
  for (const field of cartridge.stages.stage2.configFields) {
    const val = rawConfigRecord[field.id];
    if (val === null || val === undefined) {
      base.stage2.configValues[field.id] = null;
    } else if (field.controlType === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) return null;
      base.stage2.configValues[field.id] = val;
    } else {
      const validOpt = new Set(field.options.map((o) => o.id));
      if (typeof val !== 'string' || !validOpt.has(val)) return null;
      base.stage2.configValues[field.id] = val;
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
    stage2: {
      configValues: base.stage2.configValues,
      sequenceOrder,
    },
    stage3: {
      recipient: rawRecip as RecipientCode | null,
      boundaryRuleId: rawBoundary as string | null,
      selectedFactIds,
    },
  };
}

/**
 * Serializes workbench state into a compact SCORM 1.2 compliant cmi.suspend_data
 * string (strictly under 700-char target and 1,500-char ceiling).
 */
export function encodeSuspendData(state: PersistedTicketState): string {
  const payload: CompactSuspendPayload = {
    v: SCHEMA_VERSION,
    tid: state.ticketId,
    a: Math.max(0, Math.floor(state.attempts)),
    b: state.bestScore === null ? null : Math.max(0, Math.min(100, Math.round(state.bestScore))),
    p: state.bestPassed ? 1 : 0,
    r: revealToCode(state.revealLevel),
    d: packSubmission(state.draft),
  };

  if (state.lastSubmitted) {
    payload.ls = packSubmission(state.lastSubmitted);
  }

  return JSON.stringify(payload);
}

/**
 * Fail-closed deserializer for cmi.suspend_data / localStorage blobs.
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
  if (obj.v !== SCHEMA_VERSION) {
    return { ok: false, reason: `Unsupported schema version: ${String(obj.v)}`, raw };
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

  const draft = unpackSubmission(obj.d, cartridge);
  if (!draft) {
    return { ok: false, reason: 'Invalid draft submission data', raw };
  }

  let lastSubmitted: TicketSubmission | null = null;
  if (obj.ls !== undefined) {
    lastSubmitted = unpackSubmission(obj.ls, cartridge);
    if (!lastSubmitted) {
      return { ok: false, reason: 'Invalid lastSubmitted snapshot', raw };
    }
  }

  return {
    ok: true,
    state: {
      schemaVersion: SCHEMA_VERSION,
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
): ScormCommitPayload {
  const suspendData = encodeSuspendData(state);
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
