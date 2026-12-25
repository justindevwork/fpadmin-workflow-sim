import test from 'node:test';
import assert from 'node:assert/strict';
import { TICKET_CARTRIDGES, TICKET_LIST, WORKBENCH_MANIFEST } from '../src/data';
import { AU_FP_GLOSSARY_GROUPS, TOTAL_GLOSSARY_COUNT } from '../src/data/auTerms';
import {
  clearPortfolioState,
  loadPortfolioState,
  readPortfolioSummary,
  savePortfolioState,
} from '../src/features/portfolio/portfolioStore';
import ticket01Raw from '../src/data/ticket-01.json';
import ticket02Raw from '../src/data/ticket-02.json';
import ticket03Raw from '../src/data/ticket-03.json';
import ticket04Raw from '../src/data/ticket-04.json';
import ticket05Raw from '../src/data/ticket-05.json';
import ticket06Raw from '../src/data/ticket-06.json';
import ticket07Raw from '../src/data/ticket-07.json';
import pf2Turn01Raw from '../src/data/portfolio/pf-2turn-01.json';
import {
  SCHEMA_VERSION_V1,
  SCHEMA_VERSION_V2,
  createEmptySubmission,
  createInitialPersistedState,
  createInitialPortfolioState,
  getPortfolioStorageKey,
  isBatchTriageSpec,
  isConfigAndSequenceSpec,
  isFormAuditSpec,
  isFormAuditSubmission,
  type PersistedTicketState,
  type PortfolioTwoTurnCartridge,
  type PortfolioTwoTurnSubmission,
  type Stage2BatchTriageSubmission,
  type Stage2FormAuditSubmission,
  type TicketCartridge,
  type TicketSubmission,
} from '../src/domain/schema';
import {
  applyAttemptOutcome,
  applyPortfolioAttemptOutcome,
  evaluatePortfolioTwoTurn,
  getSubmissionValidation,
  getTurn2ResolvedEvidence,
  isSubmissionComplete,
} from '../src/domain/evaluator';
import {
  SUSPEND_DATA_HARD_CEILING_CHARS,
  SUSPEND_DATA_TARGET_MAX_CHARS,
  buildScormCommitPayload,
  decodeSuspendData,
  encodeSuspendData,
} from '../src/domain/suspendCodec';
import {
  BANNED_BRAND_PATTERNS,
  BANNED_COMPLIANCE_PATTERNS,
  validatePortfolioTwoTurnCartridge,
  validateTicketCartridge,
} from '../src/domain/validateCartridge';

const ticket01 = ticket01Raw as TicketCartridge;
const ticket02 = ticket02Raw as TicketCartridge;
const ticket03 = ticket03Raw as TicketCartridge;
const ticket04 = ticket04Raw as unknown as TicketCartridge;
const ticket05 = ticket05Raw as unknown as TicketCartridge;
const ticket06 = ticket06Raw as TicketCartridge;
const ticket07 = ticket07Raw as TicketCartridge;
const pf2Turn01 = pf2Turn01Raw as PortfolioTwoTurnCartridge;

const ALL_7_MOODLE_TICKETS: TicketCartridge[] = [
  ticket01,
  ticket02,
  ticket03,
  ticket04,
  ticket05,
  ticket06,
  ticket07,
];

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/* --- Ticket 04..07 Perfect Submission Builders --- */

function t4Perfect(): TicketSubmission<Stage2BatchTriageSubmission> {
  return {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' },
        r2: { c1: 'o2', c2: 'k2' },
        r3: { c1: 'o3', c2: 'k3' },
        r4: { c1: 'o4', c2: 'k1' },
        r5: { c1: 'o3', c2: 'k3' },
      },
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
}

function t5Perfect(): TicketSubmission<Stage2BatchTriageSubmission> {
  return {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' },
        r2: { c1: 'o2', c2: 'k2' },
        r3: { c1: 'o3', c2: 'k3' },
        r4: { c1: 'o1', c2: 'k1' },
        r5: { c1: 'o4', c2: 'k4' },
      },
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b1', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
}

function t6Perfect(): TicketSubmission<Stage2FormAuditSubmission> {
  return {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'form_audit_inspector',
      itemDecisions: {
        i1: { status: 'flag', reasonId: 'a1' },
        i2: { status: 'flag', reasonId: 'a1' },
        i3: { status: 'flag', reasonId: 'a1' },
        i4: { status: 'flag', reasonId: 'a1' },
        i5: { status: 'flag', reasonId: 'a1' },
        i6: { status: 'ok', reasonId: null },
        i7: { status: 'ok', reasonId: null },
      },
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b3', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
}

function t7Perfect(): TicketSubmission<Stage2FormAuditSubmission> {
  return {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'form_audit_inspector',
      itemDecisions: {
        i1: { status: 'flag', reasonId: 'a1' },
        i2: { status: 'flag', reasonId: 'a1' },
        i3: { status: 'flag', reasonId: 'a1' },
        i4: { status: 'flag', reasonId: 'a1' },
        i5: { status: 'ok', reasonId: null },
        i6: { status: 'ok', reasonId: null },
      },
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
}

function pf1Perfect(): PortfolioTwoTurnSubmission {
  return {
    turn1: {
      stepA: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
      stepB: {
        configValues: { c1: 'o1', c2: 'o1', c3: 'o1' },
        sequenceOrder: ['s1', 's2', 's3', 's4'],
      },
      stepC: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
    },
    turn2: {
      stepA: { disposition: 'FH', selectedDefectIds: ['t2d1', 't2d2', 't2d3'] },
      stepB: {
        configValues: { q1: 'o1', q2: 'o1', q3: 'o1', q4: 'o1' },
      },
      stepC: {
        recipient: 'ADV',
        boundaryRuleId: 'b1',
        selectedFactIds: ['t2f1', 't2f2', 't2f3'],
      },
    },
  };
}

function buildWorstCaseTicketSubmission(ticket: TicketCartridge): TicketSubmission {
  const s2 = ticket.stages.stage2;
  if (isConfigAndSequenceSpec(s2)) {
    const configValues: Record<string, string | number | null> = {};
    for (const field of s2.configFields) {
      configValues[field.id] =
        field.controlType === 'number'
          ? field.max
          : field.options[field.options.length - 1].id;
    }
    return {
      stage1: {
        disposition: ticket.stages.stage1.correctDisposition,
        selectedDefectIds: ticket.stages.stage1.defects.map((d) => d.id),
      },
      stage2:
        ticket.schemaVersion === SCHEMA_VERSION_V1
          ? { configValues, sequenceOrder: [...s2.correctSequenceOrder] }
          : {
              moduleType: 'config_and_sequence',
              configValues,
              sequenceOrder: [...s2.correctSequenceOrder],
            },
      stage3: {
        recipient: 'CSM',
        boundaryRuleId: ticket.stages.stage3.correctBoundaryRuleId,
        selectedFactIds: ticket.stages.stage3.factPoints.map((f) => f.id),
      },
    };
  }
  if (isBatchTriageSpec(s2)) {
    const [col0, col1] = s2.columns;
    const cellSelections: Record<string, Record<string, string | null>> = {};
    for (const row of s2.rows) {
      cellSelections[row.id] = {
        [col0.id]: col0.options[col0.options.length - 1].id,
        [col1.id]: col1.options[col1.options.length - 1].id,
      };
    }
    return {
      stage1: {
        disposition: ticket.stages.stage1.correctDisposition,
        selectedDefectIds: ticket.stages.stage1.defects.map((d) => d.id),
      },
      stage2: { moduleType: 'batch_triage_table', cellSelections },
      stage3: {
        recipient: 'CSM',
        boundaryRuleId: ticket.stages.stage3.correctBoundaryRuleId,
        selectedFactIds: ticket.stages.stage3.factPoints.map((f) => f.id),
      },
    };
  }
  // form_audit_inspector
  const itemDecisions: Record<string, { status: 'ok' | 'flag' | null; reasonId: string | null }> =
    {};
  for (const item of s2.items) {
    itemDecisions[item.id] = {
      status: 'flag',
      reasonId: item.reasonOptions[item.reasonOptions.length - 1].id,
    };
  }
  return {
    stage1: {
      disposition: ticket.stages.stage1.correctDisposition,
      selectedDefectIds: ticket.stages.stage1.defects.map((d) => d.id),
    },
    stage2: { moduleType: 'form_audit_inspector', itemDecisions },
    stage3: {
      recipient: 'CSM',
      boundaryRuleId: ticket.stages.stage3.correctBoundaryRuleId,
      selectedFactIds: ticket.stages.stage3.factPoints.map((f) => f.id),
    },
  };
}

/* =====================================================================
 * TICKET 04 (batch_triage_table) — EVAL-04A..EVAL-04D
 * ===================================================================== */

test('EVAL-04A: Gold Pass (Att 1) — 100%, full reveal, SCORM passed (100)', () => {
  const init = createInitialPersistedState(ticket04);
  const { nextState, result } = applyAttemptOutcome(init, ticket04, t4Perfect());
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 45);
  assert.equal(result.stage3.totalPoints, 25);
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.deepEqual(result.triggeredCriticalHarms, []);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket04);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 100);
});

test('EVAL-04B: High-Raw CH Cap (ch3) + Independent Cell Credit — 95 -> 65%, attempt1_summary, SCORM incomplete (65)', () => {
  const init = createInitialPersistedState(ticket04);
  const sub = t4Perfect();
  sub.stage2.cellSelections.r2 = { c1: 'o3', c2: 'k2' }; // r2 earns 0 + 4 = 4
  const { nextState, result } = applyAttemptOutcome(init, ticket04, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 40);
  assert.equal(result.stage3.totalPoints, 25);
  assert.equal(result.rawScore, 95);
  assert.equal(result.finalScore, 65);
  assert.equal(result.criticalHarmCapApplied, true);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch3'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
  const scorm = buildScormCommitPayload(nextState, result, ticket04);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-04C: Sub-65 CH (no floor boost) stays 32% + Att 2 unlocks full reveal & latch preserves prior 65', () => {
  const init = createInitialPersistedState(ticket04);
  const priorSub = t4Perfect();
  priorSub.stage2.cellSelections.r2 = { c1: 'o3', c2: 'k2' };
  const after1 = applyAttemptOutcome(init, ticket04, priorSub);
  assert.equal(after1.nextState.bestScore, 65);

  const sub2: TicketSubmission<Stage2BatchTriageSubmission> = {
    stage1: { disposition: 'EN', selectedDefectIds: ['d2', 'd3', 'd5'] }, // (2-1)/4*20 = 5
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' }, // 9
        r2: { c1: 'o1', c2: 'k4' }, // 0
        r3: { c1: 'o3', c2: 'k3' }, // 9
        r4: { c1: 'o4', c2: 'k1' }, // 9
        r5: { c1: 'o1', c2: 'k1' }, // 0
      },
    },
    stage3: { recipient: 'CL', boundaryRuleId: 'b3', selectedFactIds: ['f1', 'f5'] }, // 0
  };
  const after2 = applyAttemptOutcome(after1.nextState, ticket04, sub2);
  assert.equal(after2.result.stage1.totalPoints, 5);
  assert.equal(after2.result.stage2.totalPoints, 27);
  assert.equal(after2.result.stage3.totalPoints, 0);
  assert.equal(after2.result.rawScore, 32);
  assert.equal(after2.result.finalScore, 32);
  assert.equal(after2.result.criticalHarmCapApplied, false);
  assert.deepEqual(
    after2.result.triggeredCriticalHarms.map((h) => h.id),
    ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'],
  );
  assert.equal(after2.result.passed, false);
  assert.equal(after2.nextState.revealLevel, 'full');
  assert.equal(after2.nextState.bestScore, 65);
  const scorm = buildScormCommitPayload(after2.nextState, after2.result, ticket04);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-04D: Codec round-trip (v:2, m:bt), byte budget <= 700, bad tid/m quarantine, legacy v:1 ticket-01 decode', () => {
  const worstSub = buildWorstCaseTicketSubmission(ticket04);
  const state: PersistedTicketState = {
    schemaVersion: SCHEMA_VERSION_V2,
    ticketId: ticket04.id,
    attempts: 99,
    bestScore: 100,
    bestPassed: true,
    revealLevel: 'full',
    draft: worstSub,
    lastSubmitted: worstSub,
  };
  const encoded = encodeSuspendData(state, ticket04);
  assert.ok(encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS, `len=${encoded.length}`);
  assert.ok(encoded.length < SUSPEND_DATA_HARD_CEILING_CHARS);
  const parsed = JSON.parse(encoded) as Record<string, unknown>;
  assert.equal(parsed.v, 2);
  assert.equal(parsed.m, 'bt');

  const decoded = decodeSuspendData(encoded, ticket04);
  assert.equal(decoded.ok, true);
  if (decoded.ok) assert.deepEqual(decoded.state, state);

  // Mutate tid -> fail closed
  const badTid = JSON.stringify({ ...parsed, tid: 'ticket-05' });
  assert.equal(decodeSuspendData(badTid, ticket04).ok, false);

  // Mutate m -> fail closed
  const badMod = JSON.stringify({ ...parsed, m: 'fa' });
  assert.equal(decodeSuspendData(badMod, ticket04).ok, false);

  // Decode frozen legacy v:1 ticket-01 blob (no `m` key)
  const legacyV1Blob = JSON.stringify({
    v: 1,
    tid: 'ticket-01',
    a: 2,
    b: 100,
    p: 1,
    r: 2,
    d: {
      s1: ['FH', ['d1', 'd2', 'd3', 'd4']],
      s2: [{ c1: 'o2', c2: 240000, c3: 'o2', c4: 'o1' }, ['s1', 's2', 's3', 's4']],
      s3: ['CSM', 'b2', ['f1', 'f2', 'f3']],
    },
  });
  const v1Decoded = decodeSuspendData(legacyV1Blob, ticket01);
  assert.equal(v1Decoded.ok, true);
  if (v1Decoded.ok) {
    assert.equal(v1Decoded.state.schemaVersion, 1);
    assert.equal(v1Decoded.state.bestScore, 100);
    assert.equal(v1Decoded.state.bestPassed, true);
  }
});

/* =====================================================================
 * TICKET 05 (batch_triage_table) — EVAL-05A..EVAL-05D
 * ===================================================================== */

test('EVAL-05A: Gold Pass (Att 1) — 100%, full reveal, SCORM passed (100)', () => {
  const init = createInitialPersistedState(ticket05);
  const { nextState, result } = applyAttemptOutcome(init, ticket05, t5Perfect());
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket05);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 100);
});

test('EVAL-05B: Exact 80% boundary clean pass (Att 1)', () => {
  const init = createInitialPersistedState(ticket05);
  const sub: TicketSubmission<Stage2BatchTriageSubmission> = {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3'] }, // 10 + 15 = 25
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' }, // 9
        r2: { c1: 'o2', c2: 'k2' }, // 9
        r3: { c1: 'o3', c2: 'k1' }, // 5
        r4: { c1: 'o1', c2: 'k3' }, // 5
        r5: { c1: 'o4', c2: 'k4' }, // 9
      },
    }, // 37
    stage3: { recipient: 'ADV', boundaryRuleId: 'b4', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] }, // 8 + 0 + 10 = 18
  };
  const { nextState, result } = applyAttemptOutcome(init, ticket05, sub);
  assert.equal(result.stage1.totalPoints, 25);
  assert.equal(result.stage2.totalPoints, 37);
  assert.equal(result.stage3.totalPoints, 18);
  assert.equal(result.rawScoreExact, 80);
  assert.equal(result.finalScore, 80);
  assert.deepEqual(result.triggeredCriticalHarms, []);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket05);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 80);
});

test('EVAL-05C: CH Cap — frozen fund marked liquid (ch3) + advice trap (ch6): 92.5 (93) -> 65%', () => {
  const init = createInitialPersistedState(ticket05);
  const sub = t5Perfect();
  sub.stage2.cellSelections.r2 = { c1: 'o1', c2: 'k2' }; // 0 + 4 = 4
  sub.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4', 'f5']; // (4-1)/4*10 = 7.5
  const { nextState, result } = applyAttemptOutcome(init, ticket05, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 40);
  assert.equal(result.stage3.totalPoints, 22.5);
  assert.equal(result.rawScoreExact, 92.5);
  assert.equal(result.rawScore, 93);
  assert.equal(result.finalScore, 65);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch3', 'ch6'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
  const scorm = buildScormCommitPayload(nextState, result, ticket05);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-05D: Submit gate rejects missing r3.c2 + monotonic gradebook latch (80 pass -> 65 fail keeps 80)', () => {
  const incomplete = t5Perfect();
  incomplete.stage2.cellSelections.r3.c2 = null;
  const val = getSubmissionValidation(ticket05, incomplete);
  assert.equal(val.isComplete, false);
  assert.deepEqual(val.stage2.missingTriageCells, [{ rowId: 'r3', colId: 'c2' }]);

  const init = createInitialPersistedState(ticket05);
  const passSub = t5Perfect();
  passSub.stage1.selectedDefectIds = ['d1', 'd2', 'd3'];
  passSub.stage2.cellSelections.r3.c2 = 'k1';
  passSub.stage2.cellSelections.r4.c2 = 'k3';
  passSub.stage3.boundaryRuleId = 'b4';
  const after1 = applyAttemptOutcome(init, ticket05, passSub);
  assert.equal(after1.result.finalScore, 80);
  assert.equal(after1.result.passed, true);

  const failSub = t5Perfect();
  failSub.stage2.cellSelections.r2.c1 = 'o1';
  failSub.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4', 'f5'];
  const after2 = applyAttemptOutcome(after1.nextState, ticket05, failSub);
  assert.equal(after2.result.finalScore, 65);
  assert.equal(after2.nextState.bestScore, 80);
  assert.equal(after2.nextState.bestPassed, true);
  assert.equal(after2.nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(after2.nextState, after2.result, ticket05);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 80);
});

/* =====================================================================
 * TICKET 06 (form_audit_inspector) — EVAL-06A..EVAL-06D
 * ===================================================================== */

test('EVAL-06A: Gold Pass (Att 1) — 100%, full reveal, SCORM passed (100)', () => {
  const init = createInitialPersistedState(ticket06);
  const { nextState, result } = applyAttemptOutcome(init, ticket06, t6Perfect());
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 45);
  assert.equal(result.stage3.totalPoints, 25);
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket06);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 100);
});

test('EVAL-06B: Partial detect credit + clean false-flag -> clean fail 77.5 (78%)', () => {
  const init = createInitialPersistedState(ticket06);
  const sub = t6Perfect();
  sub.stage2.itemDecisions.i2 = { status: 'flag', reasonId: 'a2' }; // detect only: 3
  sub.stage2.itemDecisions.i3 = { status: 'flag', reasonId: 'a2' }; // detect only: 3
  sub.stage2.itemDecisions.i6 = { status: 'flag', reasonId: 'a1' }; // false flag clean: 0
  sub.stage3.boundaryRuleId = 'b2'; // 0
  sub.stage3.selectedFactIds = ['f1', 'f2', 'f3']; // 7.5
  const { nextState, result } = applyAttemptOutcome(init, ticket06, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 32); // 7+3+3+7+7+0+5
  assert.equal(result.stage3.totalPoints, 15.5); // 8+0+7.5
  assert.equal(result.rawScoreExact, 77.5);
  assert.equal(result.rawScore, 78);
  assert.equal(result.finalScore, 78);
  assert.deepEqual(result.triggeredCriticalHarms, []);
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
  const scorm = buildScormCommitPayload(nextState, result, ticket06);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 78);
});

test('EVAL-06C: CH Cap — Own-Occ TPD passed (ch4) + wrong s20B reason (ch5): 89 -> 65%', () => {
  const init = createInitialPersistedState(ticket06);
  const sub = t6Perfect();
  sub.stage2.itemDecisions.i1 = { status: 'ok', reasonId: null }; // 0
  sub.stage2.itemDecisions.i5 = { status: 'flag', reasonId: 'a2' }; // 3
  const { nextState, result } = applyAttemptOutcome(init, ticket06, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 34); // 0+7+7+7+3+5+5
  assert.equal(result.stage3.totalPoints, 25);
  assert.equal(result.rawScore, 89);
  assert.equal(result.finalScore, 65);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch4', 'ch5'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
  const scorm = buildScormCommitPayload(nextState, result, ticket06);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-06D: Draft "f" flag gate + lossless codec round-trip + invalid reason "z9" quarantine', () => {
  const draft = t6Perfect();
  draft.stage2.itemDecisions.i2 = { status: 'flag', reasonId: null };
  assert.equal(isSubmissionComplete(ticket06, draft), false);
  const val = getSubmissionValidation(ticket06, draft);
  assert.deepEqual(val.stage2.unreasonedFlaggedItemIds, ['i2']);

  const state: PersistedTicketState = {
    schemaVersion: SCHEMA_VERSION_V2,
    ticketId: ticket06.id,
    attempts: 1,
    bestScore: 80,
    bestPassed: true,
    revealLevel: 'full',
    draft,
    lastSubmitted: t6Perfect(),
  };
  const encoded = encodeSuspendData(state, ticket06);
  assert.ok(encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS, `len=${encoded.length}`);
  assert.match(encoded, /"i2":"f"/);

  const decoded = decodeSuspendData(encoded, ticket06);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.ok(isFormAuditSubmission(decoded.state.draft.stage2));
    assert.deepEqual(decoded.state.draft.stage2.itemDecisions.i2, {
      status: 'flag',
      reasonId: null,
    });
  }

  // Tamper reason ID to "z9" -> fail closed
  const tampered = encoded.replace('"i2":"f"', '"i2":"z9"');
  assert.equal(decodeSuspendData(tampered, ticket06).ok, false);
});

/* =====================================================================
 * TICKET 07 (form_audit_inspector) — EVAL-07A..EVAL-07D
 * ===================================================================== */

test('EVAL-07A: Gold Pass (Att 1) — 100%, full reveal, SCORM passed (100)', () => {
  const init = createInitialPersistedState(ticket07);
  const { nextState, result } = applyAttemptOutcome(init, ticket07, t7Perfect());
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket07);
  assert.equal(scorm.lessonStatus, 'passed');
  assert.equal(scorm.scoreRaw, 100);
});

test('EVAL-07B: CH Cap — s26AH 125% top-up passed as clean (ch5): 91 -> 65%', () => {
  const init = createInitialPersistedState(ticket07);
  const sub = t7Perfect();
  sub.stage2.itemDecisions.i4 = { status: 'ok', reasonId: null }; // 0
  const { nextState, result } = applyAttemptOutcome(init, ticket07, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 36); // 9+8+9+0+5+5
  assert.equal(result.stage3.totalPoints, 25);
  assert.equal(result.rawScore, 91);
  assert.equal(result.finalScore, 65);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch5'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
  const scorm = buildScormCommitPayload(nextState, result, ticket07);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-07C: CH Cap — wrong OMT reason + direct client advice (Att 2): 84.5 (85) -> 65%, full reveal', () => {
  const init: PersistedTicketState = {
    ...createInitialPersistedState(ticket07),
    attempts: 1,
    bestScore: 60,
    bestPassed: false,
    revealLevel: 'attempt1_summary',
  };
  const sub = t7Perfect();
  sub.stage2.itemDecisions.i1 = { status: 'flag', reasonId: 'a2' }; // detect only: 4
  sub.stage3.recipient = 'CL'; // 0
  sub.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4', 'f5']; // 7.5
  const { nextState, result } = applyAttemptOutcome(init, ticket07, sub);
  assert.equal(result.stage1.totalPoints, 30);
  assert.equal(result.stage2.totalPoints, 40); // 4+8+9+9+5+5
  assert.equal(result.stage3.totalPoints, 14.5); // 0+7+7.5
  assert.equal(result.rawScoreExact, 84.5);
  assert.equal(result.rawScore, 85);
  assert.equal(result.finalScore, 65);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch4', 'ch6', 'ch7'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'full');
  const scorm = buildScormCommitPayload(nextState, result, ticket07);
  assert.equal(scorm.lessonStatus, 'incomplete');
  assert.equal(scorm.scoreRaw, 65);
});

test('EVAL-07D: Compliance & structural linter guardrails across all 7 Moodle tickets + mutations', () => {
  for (const ticket of ALL_7_MOODLE_TICKETS) {
    const res = validateTicketCartridge(ticket);
    assert.equal(res.ok, true, `${ticket.id} failed linter:\n${res.errors.join('\n')}`);
  }

  // Mutation 1: inject "Duty of Disclosure"
  const mutDod = cloneJson(ticket06);
  mutDod.scenarioBrief += ' Check the old Duty of Disclosure clause.';
  const resDod = validateTicketCartridge(mutDod);
  assert.equal(resDod.ok, false);
  assert.ok(resDod.errors.some((e) => /Duty of Disclosure/i.test(e)));

  // Mutation 2: drop clean item i5 on ticket-07 to 2 reasonOptions
  const mutReasons = cloneJson(ticket07);
  if (isFormAuditSpec(mutReasons.stages.stage2)) {
    const item5 = mutReasons.stages.stage2.items.find((i) => i.id === 'i5')!;
    item5.reasonOptions = item5.reasonOptions.slice(0, 2);
  }
  const resReasons = validateTicketCartridge(mutReasons);
  assert.equal(resReasons.ok, false);
  assert.ok(resReasons.errors.some((e) => /at least 3 reasonOptions/i.test(e)));

  // Mutation 3: reserved reason ID "ok"
  const mutReserved = cloneJson(ticket07);
  if (isFormAuditSpec(mutReserved.stages.stage2)) {
    mutReserved.stages.stage2.items[0].reasonOptions[0].id = 'ok';
  }
  const resReserved = validateTicketCartridge(mutReserved);
  assert.equal(resReserved.ok, false);
  assert.ok(resReserved.errors.some((e) => /reserved reason ID/i.test(e)));

  // Mutation 4: Stage 2 total sum = 44
  const mutSum = cloneJson(ticket07);
  if (isFormAuditSpec(mutSum.stages.stage2)) {
    const cleanItem = mutSum.stages.stage2.items.find((i) => !i.isDefect)!;
    if (!cleanItem.isDefect) cleanItem.cleanPassPoints = 4;
  }
  const resSum = validateTicketCartridge(mutSum);
  assert.equal(resSum.ok, false);
  assert.ok(resSum.errors.some((e) => /must sum to 45/i.test(e)));

  // Mutation 5: leaked internal jargon in learnerLabel
  const mutJargon = cloneJson(ticket04);
  if (isBatchTriageSpec(mutJargon.stages.stage2)) {
    mutJargon.stages.stage2.rows[0].learnerLabel = 'Sample clean decoy row';
  }
  const resJargon = validateTicketCartridge(mutJargon);
  assert.equal(resJargon.ok, false);
  assert.ok(resJargon.errors.some((e) => /leaks internal jargon/i.test(e)));
});

/* =====================================================================
 * PORTFOLIO 2-TURN (pf-2turn-01) — EVAL-PF1A..EVAL-PF1D
 * ===================================================================== */

test('EVAL-PF1A: Clean-path gold pass (Att 1) — T1 50 + T2 50 = 100%, full reveal', () => {
  const init = createInitialPortfolioState(pf2Turn01);
  const { nextState, result } = applyPortfolioAttemptOutcome(init, pf2Turn01, pf1Perfect());
  assert.deepEqual(result.activeFlags, []);
  assert.equal(result.turn1.totalPoints, 50);
  assert.equal(result.turn2.totalPoints, 50);
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.deepEqual(result.triggeredCriticalHarms, []);
  assert.equal(result.passed, true);
  assert.equal(nextState.revealLevel, 'full');

  // Verify clean-path evidence injections appear when CF1/CF2 are inactive
  const ev = getTurn2ResolvedEvidence(pf2Turn01, []);
  assert.ok(ev.documents.some((d) => d.id === 'd5-cf1-ok'));
  assert.ok(ev.documents.some((d) => d.id === 'd5-cf2-ok'));
  assert.ok(!ev.messages.some((m) => m.id === 'd5-cf1'));
});

test('EVAL-PF1B: Day 1 USI slip (CF1) -> full Day 5 recovery — 46 + 50 = 96% clean pass', () => {
  const sub = pf1Perfect();
  sub.turn1.stepB.configValues.c2 = 'o2'; // -4 pts, no CH, emits CF1
  sub.turn2.stepA.selectedDefectIds = ['t2d1', 't2d2', 't2d3', 't2d6'];
  sub.turn2.stepC.selectedFactIds = ['t2f1', 't2f2', 't2f3', 't2f6'];
  const result = evaluatePortfolioTwoTurn(pf2Turn01, sub);
  assert.deepEqual(result.activeFlags, ['CF1']);
  assert.equal(result.turn1.totalPoints, 46);
  assert.equal(result.turn2.totalPoints, 50);
  assert.equal(result.turn2.stepA.activeTrueBlockers, 4);
  assert.equal(result.turn2.stepC.activeMandatoryFacts, 4);
  assert.equal(result.rawScore, 96);
  assert.equal(result.finalScore, 96);
  assert.deepEqual(result.triggeredCriticalHarms, []);
  assert.equal(result.passed, true);

  const ev = getTurn2ResolvedEvidence(pf2Turn01, ['CF1']);
  assert.ok(ev.messages.some((m) => m.id === 'd5-cf1'));
  assert.ok(!ev.documents.some((d) => d.id === 'd5-cf1-ok'));
});

test('EVAL-PF1C: Day 1 cover-lapse cascade (CF2, ch2) + perfect Day 5 recovery — 96 -> 65% cap', () => {
  const init = createInitialPortfolioState(pf2Turn01);
  const sub = pf1Perfect();
  sub.turn1.stepB.configValues.c1 = 'o2'; // -4 pts, triggers ch2, emits CF2
  sub.turn2.stepA.selectedDefectIds = ['t2d1', 't2d2', 't2d3', 't2d7'];
  sub.turn2.stepC.selectedFactIds = ['t2f1', 't2f2', 't2f3', 't2f7'];
  const { nextState, result } = applyPortfolioAttemptOutcome(init, pf2Turn01, sub);
  assert.deepEqual(result.activeFlags, ['CF2']);
  assert.equal(result.turn1.totalPoints, 46);
  assert.equal(result.turn2.totalPoints, 50);
  assert.equal(result.rawScore, 96);
  assert.equal(result.finalScore, 65);
  assert.equal(result.criticalHarmCapApplied, true);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch2'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
});

test('EVAL-PF1D: Clean Day 1 -> Day 5 unlicensed advice fail + isolation check — 82 -> 65%', () => {
  const init = createInitialPortfolioState(pf2Turn01);
  const sub = pf1Perfect();
  sub.turn2.stepB.configValues.q4 = 'o2'; // -5 pts, ch8
  sub.turn2.stepC.recipient = 'CL'; // -5 pts, ch10
  sub.turn2.stepC.boundaryRuleId = 'b2'; // -4 pts
  sub.turn2.stepC.selectedFactIds = ['t2f1', 't2f2', 't2f4']; // (2-1)/3*6 = 2 pts, ch11
  const { nextState, result } = applyPortfolioAttemptOutcome(init, pf2Turn01, sub);
  assert.deepEqual(result.activeFlags, []);
  assert.equal(result.turn1.totalPoints, 50);
  assert.equal(result.turn2.totalPoints, 32);
  assert.equal(result.rawScore, 82);
  assert.equal(result.finalScore, 65);
  assert.deepEqual(
    result.triggeredCriticalHarms.map((h) => h.id),
    ['ch8', 'ch10', 'ch11'],
  );
  assert.equal(result.passed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');

  // Isolation assertions
  assert.equal(pf2Turn01.tier2Only, true);
  assert.equal(getPortfolioStorageKey(pf2Turn01.id), 'fp_admin_wb_v2_pf_pf-2turn-01');
  assert.equal(TICKET_CARTRIDGES['pf-2turn-01'], undefined);
  assert.equal(
    WORKBENCH_MANIFEST.tickets.some((t) => t.id === 'pf-2turn-01'),
    false,
  );
  assert.equal(TICKET_LIST.length, 7); // 7 Moodle tickets only; pf-2turn-01 excluded
});

/* =====================================================================
 * CROSS-TICKET INVARIANTS (All 7 Moodle Tickets + Portfolio Validator)
 * ===================================================================== */

test('Worst-case cmi.suspend_data <= 700 chars across all 7 Moodle tickets + zero-quarantine v:1 decode', () => {
  for (const ticket of ALL_7_MOODLE_TICKETS) {
    const worstSub = buildWorstCaseTicketSubmission(ticket);
    const state: PersistedTicketState = {
      schemaVersion: ticket.schemaVersion,
      ticketId: ticket.id,
      attempts: 99,
      bestScore: 100,
      bestPassed: true,
      revealLevel: 'full',
      draft: worstSub,
      lastSubmitted: worstSub,
    };
    const encoded = encodeSuspendData(state, ticket);
    assert.ok(
      encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS,
      `${ticket.id} suspend_data length ${encoded.length} exceeded ${SUSPEND_DATA_TARGET_MAX_CHARS}`,
    );
    const decoded = decodeSuspendData(encoded, ticket);
    assert.equal(decoded.ok, true, `${ticket.id} round-trip failed`);
    if (decoded.ok) {
      assert.deepEqual(decoded.state, state);
    }
    if (ticket.schemaVersion === SCHEMA_VERSION_V1) {
      const parsed = JSON.parse(encoded) as Record<string, unknown>;
      assert.equal(parsed.v, 1);
      assert.equal('m' in parsed, false);
    }
  }
});

test('Portfolio cartridge passes validatePortfolioTwoTurnCartridge and fails closed on mutations', () => {
  const res = validatePortfolioTwoTurnCartridge(pf2Turn01);
  assert.equal(res.ok, true, `pf-2turn-01 failed linter:\n${res.errors.join('\n')}`);

  const mutFlag = cloneJson(pf2Turn01);
  mutFlag.turn2.stepA.defects[0].requiredWhenFlag = 'CF9';
  assert.equal(validatePortfolioTwoTurnCartridge(mutFlag).ok, false);

  const mutDod = cloneJson(pf2Turn01);
  mutDod.scenarioBrief += ' Duty of Disclosure';
  assert.equal(validatePortfolioTwoTurnCartridge(mutDod).ok, false);
});

test('AU glossary expands cleanly to 33 plain-English terms with zero banned tokens', () => {
  assert.equal(TOTAL_GLOSSARY_COUNT, 33);
  const serialized = JSON.stringify(AU_FP_GLOSSARY_GROUPS);
  for (const pattern of [...BANNED_COMPLIANCE_PATTERNS, ...BANNED_BRAND_PATTERNS]) {
    assert.equal(pattern.test(serialized), false, `Glossary matched banned pattern ${pattern}`);
  }
});

test('FormAuditInspector toggle back to ok clears reasonId and round-trips cleanly', () => {
  const sub = t6Perfect();
  // Simulate flagging i6 with reason a1, then toggling back to "Looks good (no issue)"
  sub.stage2.itemDecisions.i6 = { status: 'flag', reasonId: 'a1' };
  sub.stage2.itemDecisions.i6 = { status: 'ok', reasonId: null };

  const state: PersistedTicketState = {
    schemaVersion: SCHEMA_VERSION_V2,
    ticketId: ticket06.id,
    attempts: 0,
    bestScore: null,
    bestPassed: false,
    revealLevel: 'none',
    draft: sub,
    lastSubmitted: null,
  };
  const encoded = encodeSuspendData(state, ticket06);
  assert.match(encoded, /"i6":"ok"/);
  const decoded = decodeSuspendData(encoded, ticket06);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.ok(isFormAuditSubmission(decoded.state.draft.stage2));
    assert.deepEqual(decoded.state.draft.stage2.itemDecisions.i6, {
      status: 'ok',
      reasonId: null,
    });
  }
});

test('portfolioStore falls back to in-memory storage cleanly when localStorage throws', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    },
  };

  try {
    clearPortfolioState(pf2Turn01.id);
    const initial = loadPortfolioState(pf2Turn01);
    assert.ok(initial.warning);
    assert.equal(initial.state.attempts, 0);

    const { nextState } = applyPortfolioAttemptOutcome(initial.state, pf2Turn01, pf1Perfect());
    const saved = savePortfolioState(nextState);
    assert.equal(saved.ok, true);
    assert.ok(saved.error);

    const reloaded = loadPortfolioState(pf2Turn01);
    assert.equal(reloaded.state.bestScore, 100);
    assert.equal(reloaded.state.bestPassed, true);

    const summary = readPortfolioSummary(pf2Turn01);
    assert.equal(summary.bestScore, 100);
    assert.equal(summary.bestPassed, true);

    clearPortfolioState(pf2Turn01.id);
    assert.equal(loadPortfolioState(pf2Turn01).state.attempts, 0);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});
