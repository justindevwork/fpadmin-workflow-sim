import assert from 'node:assert/strict';
import { getTicketCartridge } from '../src/data';
import { applyAttemptOutcome, evaluateTicket } from '../src/domain/evaluator';
import {
  createInitialPersistedState,
  isConfigAndSequenceSubmission,
  type Stage2ConfigAndSequenceSubmission,
  type TicketCartridge,
  type TicketSubmission,
} from '../src/domain/schema';
import {
  SUSPEND_DATA_HARD_CEILING_CHARS,
  SUSPEND_DATA_TARGET_MAX_CHARS,
  buildScormCommitPayload,
  decodeSuspendData,
  encodeSuspendData,
} from '../src/domain/suspendCodec';

function mustGetTicket(id: string): TicketCartridge {
  const ticket = getTicketCartridge(id);
  assert.ok(ticket, `Missing cartridge ${id}`);
  return ticket;
}

const ticket01 = mustGetTicket('ticket-01');
const ticket02 = mustGetTicket('ticket-02');
const ticket03 = mustGetTicket('ticket-03');

function t1Perfect(): TicketSubmission<Stage2ConfigAndSequenceSubmission> {
  return {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      configValues: { c1: 'o2', c2: 240000, c3: 'o2', c4: 'o1' },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3'] },
  };
}

function t2Perfect(): TicketSubmission<Stage2ConfigAndSequenceSubmission> {
  return {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3'] },
    stage2: {
      configValues: { c1: 'o2', c2: 6000, c3: 136000 },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b3', selectedFactIds: ['f1', 'f2', 'f3'] },
  };
}

function t3Perfect(): TicketSubmission<Stage2ConfigAndSequenceSubmission> {
  return {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4', 'd5'] },
    stage2: {
      configValues: { c1: 'o2', c2: 'o1', c3: 'o2', c4: 98000 },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b1', selectedFactIds: ['f1', 'f2', 'f3'] },
  };
}

interface EvalCase {
  id: string;
  run: () => void;
}

const EVAL_CASES: EvalCase[] = [
  {
    id: 'EVAL-01A',
    run: () => {
      const initial = createInitialPersistedState(ticket01);
      const { nextState, result } = applyAttemptOutcome(initial, ticket01, t1Perfect());
      assert.equal(result.stage1.percent, 100);
      assert.equal(result.stage2.percent, 100);
      assert.equal(result.stage3.percent, 100);
      assert.equal(result.rawScore, 100);
      assert.equal(result.finalScore, 100);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.deepEqual(result.triggeredCriticalHarms, []);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 100);
    },
  },
  {
    id: 'EVAL-01B',
    run: () => {
      const initial = createInitialPersistedState(ticket01);
      const sub = t1Perfect();
      sub.stage1.selectedDefectIds = ['d1', 'd2', 'd3', 'd4', 'd5']; // 1 false positive
      sub.stage2.configValues.c1 = 'o1'; // missed c1 (-7)
      const { nextState, result } = applyAttemptOutcome(initial, ticket01, sub);
      assert.equal(result.stage1.totalPoints, 25);
      assert.equal(result.stage2.totalPoints, 38);
      assert.equal(result.stage3.totalPoints, 25);
      assert.equal(result.rawScore, 88);
      assert.equal(result.finalScore, 88);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 88);
    },
  },
  {
    id: 'EVAL-01C',
    run: () => {
      const initial = createInitialPersistedState(ticket01);
      const sub = t1Perfect();
      sub.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4'];
      const { nextState, result } = applyAttemptOutcome(initial, ticket01, sub);
      assert.equal(result.stage1.totalPoints, 30);
      assert.equal(result.stage2.totalPoints, 45);
      assert.ok(Math.abs(result.stage3.totalPoints - 21.6667) < 0.001);
      assert.equal(result.rawScore, 97);
      assert.equal(result.criticalHarmTriggered, true);
      assert.deepEqual(
        result.triggeredCriticalHarms.map((h) => h.id),
        ['ch3'],
      );
      assert.equal(result.finalScore, 65);
      assert.equal(result.passed, false);
      assert.equal(nextState.revealLevel, 'attempt1_summary');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'incomplete');
      assert.equal(scorm.scoreRaw, 65);
    },
  },
  {
    id: 'EVAL-01D',
    run: () => {
      const initial = createInitialPersistedState(ticket01);
      // Step 1: Attempt 1 Fail — ch1
      const sub1 = t1Perfect();
      sub1.stage1.disposition = 'EN';
      const after1 = applyAttemptOutcome(initial, ticket01, sub1);
      assert.equal(after1.result.rawScore, 90);
      assert.deepEqual(
        after1.result.triggeredCriticalHarms.map((h) => h.id),
        ['ch1'],
      );
      assert.equal(after1.result.finalScore, 65);
      assert.equal(after1.result.passed, false);
      assert.equal(after1.nextState.revealLevel, 'attempt1_summary');
      const scorm1 = buildScormCommitPayload(after1.nextState, after1.result);
      assert.equal(scorm1.lessonStatus, 'incomplete');
      assert.equal(scorm1.scoreRaw, 65);

      // Step 2: Suspend/Resume Round-Trip
      const encoded = encodeSuspendData(after1.nextState);
      assert.ok(encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS);
      assert.ok(encoded.length < SUSPEND_DATA_HARD_CEILING_CHARS);
      const decoded = decodeSuspendData(encoded, ticket01);
      assert.equal(decoded.ok, true);
      assert.equal(decoded.state.attempts, 1);
      assert.equal(decoded.state.bestScore, 65);
      assert.equal(decoded.state.bestPassed, false);
      assert.deepEqual(decoded.state.draft, sub1);
      assert.ok(decoded.state.lastSubmitted);
      assert.deepEqual(
        evaluateTicket(ticket01, decoded.state.lastSubmitted).triggeredCriticalHarms.map((h) => h.id),
        ['ch1'],
      );

      // Step 3: Attempt 2 Pass
      const after2 = applyAttemptOutcome(decoded.state, ticket01, t1Perfect());
      assert.equal(after2.result.rawScore, 100);
      assert.equal(after2.result.finalScore, 100);
      assert.equal(after2.result.passed, true);
      assert.equal(after2.nextState.revealLevel, 'full');
      const scorm2 = buildScormCommitPayload(after2.nextState, after2.result);
      assert.equal(scorm2.lessonStatus, 'passed');
      assert.equal(scorm2.scoreRaw, 100);

      // Step 4: Attempt 3 Regression Guard — ch5
      const sub3 = t1Perfect();
      sub3.stage1.disposition = 'PH';
      sub3.stage2.configValues.c4 = 'o2';
      const after3 = applyAttemptOutcome(after2.nextState, ticket01, sub3);
      assert.equal(after3.result.rawScore, 84);
      assert.equal(after3.result.finalScore, 65);
      assert.equal(after3.result.passed, false);
      assert.deepEqual(
        after3.result.triggeredCriticalHarms.map((h) => h.id),
        ['ch5'],
      );
      assert.equal(after3.nextState.attempts, 3);
      assert.equal(after3.nextState.bestScore, 100);
      assert.equal(after3.nextState.bestPassed, true);
      assert.equal(after3.nextState.revealLevel, 'full');
      const scorm3 = buildScormCommitPayload(after3.nextState, after3.result);
      assert.equal(scorm3.lessonStatus, 'passed');
      assert.equal(scorm3.scoreRaw, 100);
    },
  },
  {
    id: 'EVAL-02A',
    run: () => {
      const initial = createInitialPersistedState(ticket02);
      const { nextState, result } = applyAttemptOutcome(initial, ticket02, t2Perfect());
      assert.equal(result.rawScore, 100);
      assert.equal(result.finalScore, 100);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 100);
    },
  },
  {
    id: 'EVAL-02B',
    run: () => {
      const initial = createInitialPersistedState(ticket02);
      const sub = t2Perfect();
      sub.stage1.selectedDefectIds = ['d1', 'd2', 'd3', 'd4']; // 1 false positive
      sub.stage2.configValues.c3 = 135000; // non-fatal under-transfer (-8)
      const { nextState, result } = applyAttemptOutcome(initial, ticket02, sub);
      assert.ok(Math.abs(result.stage1.totalPoints - 23.3333) < 0.001);
      assert.equal(result.stage2.totalPoints, 37);
      assert.equal(result.stage3.totalPoints, 25);
      assert.equal(result.rawScore, 85);
      assert.equal(result.finalScore, 85);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 85);
    },
  },
  {
    id: 'EVAL-02C',
    run: () => {
      const initial = createInitialPersistedState(ticket02);
      const sub = t2Perfect();
      sub.stage2.sequenceOrder = ['s2', 's1', 's3', 's4'];
      const { nextState, result } = applyAttemptOutcome(initial, ticket02, sub);
      assert.equal(result.stage1.totalPoints, 30);
      assert.equal(result.stage2.totalPoints, 35);
      assert.equal(result.stage3.totalPoints, 25);
      assert.equal(result.rawScore, 90);
      assert.equal(result.criticalHarmTriggered, true);
      assert.deepEqual(
        result.triggeredCriticalHarms.map((h) => h.id),
        ['ch2'],
      );
      assert.equal(result.finalScore, 65);
      assert.equal(result.passed, false);
      assert.equal(nextState.revealLevel, 'attempt1_summary');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'incomplete');
      assert.equal(scorm.scoreRaw, 65);
    },
  },
  {
    id: 'EVAL-02D',
    run: () => {
      const initial = createInitialPersistedState(ticket02);
      // Step 1: Attempt 1 Fail — ch1 only (proves ch3 does NOT fire when c1 === 'o1')
      const sub1 = t2Perfect();
      sub1.stage2.configValues = { c1: 'o1', c2: 0, c3: 142000 };
      const after1 = applyAttemptOutcome(initial, ticket02, sub1);
      assert.equal(after1.result.rawScore, 75);
      assert.deepEqual(
        after1.result.triggeredCriticalHarms.map((h) => h.id),
        ['ch1'],
      );
      assert.equal(after1.result.finalScore, 65);
      assert.equal(after1.result.passed, false);
      assert.equal(after1.nextState.revealLevel, 'attempt1_summary');

      // Step 2: Suspend/Resume Round-Trip + numeric 0 preservation
      const encoded = encodeSuspendData(after1.nextState);
      assert.ok(encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS);
      const decoded = decodeSuspendData(encoded, ticket02);
      assert.equal(decoded.ok, true);
      assert.ok(isConfigAndSequenceSubmission(decoded.state.draft.stage2));
      assert.strictEqual(decoded.state.draft.stage2.configValues.c2, 0);

      // Step 3: Attempt 2 Fail — ch3 + Attempt-2 Full Reveal
      const sub2 = t2Perfect();
      sub2.stage2.configValues = { c1: 'o2', c2: 5000, c3: 137000 };
      const after2 = applyAttemptOutcome(decoded.state, ticket02, sub2);
      assert.equal(after2.result.rawScore, 84);
      assert.deepEqual(
        after2.result.triggeredCriticalHarms.map((h) => h.id),
        ['ch3'],
      );
      assert.equal(after2.result.finalScore, 65);
      assert.equal(after2.result.passed, false);
      assert.equal(after2.nextState.revealLevel, 'full');
      const scorm2 = buildScormCommitPayload(after2.nextState, after2.result);
      assert.equal(scorm2.lessonStatus, 'incomplete');
      assert.equal(scorm2.scoreRaw, 65);

      // Step 4: Attempt 3 Pass
      const after3 = applyAttemptOutcome(after2.nextState, ticket02, t2Perfect());
      assert.equal(after3.result.rawScore, 100);
      assert.equal(after3.result.finalScore, 100);
      assert.equal(after3.result.passed, true);
      const scorm3 = buildScormCommitPayload(after3.nextState, after3.result);
      assert.equal(scorm3.lessonStatus, 'passed');
      assert.equal(scorm3.scoreRaw, 100);
    },
  },
  {
    id: 'EVAL-03A',
    run: () => {
      const initial = createInitialPersistedState(ticket03);
      const { nextState, result } = applyAttemptOutcome(initial, ticket03, t3Perfect());
      assert.equal(result.rawScore, 100);
      assert.equal(result.finalScore, 100);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 100);
    },
  },
  {
    id: 'EVAL-03B',
    run: () => {
      const initial = createInitialPersistedState(ticket03);
      const sub = t3Perfect();
      sub.stage1.selectedDefectIds = ['d1', 'd2', 'd3', 'd4']; // missed d5 (-4)
      sub.stage2.configValues.c4 = 100000; // missed 2% reserve (-6)
      sub.stage3.recipient = 'CSM'; // wrong recipient (-8)
      const { nextState, result } = applyAttemptOutcome(initial, ticket03, sub);
      assert.equal(result.stage1.totalPoints, 26);
      assert.equal(result.stage2.totalPoints, 39);
      assert.equal(result.stage3.totalPoints, 17);
      assert.equal(result.rawScore, 82);
      assert.equal(result.finalScore, 82);
      assert.equal(result.passed, true);
      assert.equal(result.criticalHarmTriggered, false);
      assert.equal(nextState.revealLevel, 'full');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'passed');
      assert.equal(scorm.scoreRaw, 82);
    },
  },
  {
    id: 'EVAL-03C',
    run: () => {
      const initial = createInitialPersistedState(ticket03);
      const sub = t3Perfect();
      sub.stage2.configValues.c3 = 'o1'; // expired fee consent -> ch4
      const { nextState, result } = applyAttemptOutcome(initial, ticket03, sub);
      assert.equal(result.stage1.totalPoints, 30);
      assert.equal(result.stage2.totalPoints, 38);
      assert.equal(result.stage3.totalPoints, 25);
      assert.equal(result.rawScore, 93);
      assert.equal(result.criticalHarmTriggered, true);
      assert.deepEqual(
        result.triggeredCriticalHarms.map((h) => h.id),
        ['ch4'],
      );
      assert.equal(result.finalScore, 65);
      assert.equal(result.passed, false);
      assert.equal(nextState.revealLevel, 'attempt1_summary');
      const scorm = buildScormCommitPayload(nextState, result);
      assert.equal(scorm.lessonStatus, 'incomplete');
      assert.equal(scorm.scoreRaw, 65);
    },
  },
  {
    id: 'EVAL-03D',
    run: () => {
      const initial = createInitialPersistedState(ticket03);
      // Step 1: Attempt 1 Severe Fail — 5 simultaneous critical harms & low-score ceiling (20)
      const sub1: TicketSubmission = {
        stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd6', 'd7'] },
        stage2: {
          configValues: { c1: 'o1', c2: 'o2', c3: 'o1', c4: 60000 },
          sequenceOrder: ['s1', 's2', 's3', 's4'],
        },
        stage3: { recipient: 'CL', boundaryRuleId: 'b2', selectedFactIds: ['f4', 'f5'] },
      };
      const after1 = applyAttemptOutcome(initial, ticket03, sub1);
      assert.equal(after1.result.rawScore, 20);
      assert.deepEqual(
        after1.result.triggeredCriticalHarms.map((h) => h.id),
        ['ch1', 'ch2', 'ch3', 'ch4', 'ch6'],
      );
      assert.equal(after1.result.finalScore, 20);
      assert.equal(after1.result.criticalHarmCapApplied, false);
      assert.equal(after1.result.passed, false);
      assert.equal(after1.nextState.revealLevel, 'attempt1_summary');
      const scorm1 = buildScormCommitPayload(after1.nextState, after1.result);
      assert.equal(scorm1.lessonStatus, 'incomplete');
      assert.equal(scorm1.scoreRaw, 20);

      // Step 2: Suspend/Resume + Byte Budget
      const encoded = encodeSuspendData(after1.nextState);
      assert.ok(encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS);
      assert.ok(encoded.length < SUSPEND_DATA_HARD_CEILING_CHARS);
      const decoded = decodeSuspendData(encoded, ticket03);
      assert.equal(decoded.ok, true);
      assert.ok(decoded.state.lastSubmitted);
      assert.deepEqual(
        evaluateTicket(ticket03, decoded.state.lastSubmitted).triggeredCriticalHarms.map((h) => h.id),
        ['ch1', 'ch2', 'ch3', 'ch4', 'ch6'],
      );

      // Step 3: Attempt 2 Pass
      const after2 = applyAttemptOutcome(decoded.state, ticket03, t3Perfect());
      assert.equal(after2.result.rawScore, 100);
      assert.equal(after2.result.finalScore, 100);
      assert.equal(after2.result.passed, true);
      assert.equal(after2.nextState.revealLevel, 'full');
      const scorm2 = buildScormCommitPayload(after2.nextState, after2.result);
      assert.equal(scorm2.lessonStatus, 'passed');
      assert.equal(scorm2.scoreRaw, 100);

      // Step 4: Corruption Quarantine & Cross-Ticket Mismatch
      const corruptRaw = '{"v":1,"tid":"ticket-03","a":2';
      const corruptRes = decodeSuspendData(corruptRaw, ticket03);
      assert.equal(corruptRes.ok, false);
      if (!corruptRes.ok) {
        assert.equal(corruptRes.raw, corruptRaw);
      }

      const t1Payload = encodeSuspendData(createInitialPersistedState(ticket01));
      const mismatchRes = decodeSuspendData(t1Payload, ticket03);
      assert.equal(mismatchRes.ok, false);
      if (!mismatchRes.ok) {
        assert.match(mismatchRes.reason, /Cross-ticket mismatch/i);
      }
    },
  },
];

let failed = 0;
for (const evalCase of EVAL_CASES) {
  try {
    evalCase.run();
    console.log(`[PASS] ${evalCase.id}`);
  } catch (err) {
    failed += 1;
    console.error(`[FAIL] ${evalCase.id} :: ${err instanceof Error ? err.message : String(err)}`);
  }
}

const total = EVAL_CASES.length;
const status = failed === 0 ? 'PASS' : 'FAIL';
console.log(`\nSTATUS: ${status} | Failed: ${failed} | Total: ${total}`);

if (failed > 0) {
  process.exit(1);
}
