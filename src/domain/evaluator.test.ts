import test from 'node:test';
import assert from 'node:assert/strict';
import ticket01Raw from '../data/ticket-01.json';
import {
  createEmptySubmission,
  createInitialPersistedState,
  isConfigAndSequenceSpec,
  type CriticalHarmRule,
  type Stage2ConfigAndSequenceSubmission,
  type TicketCartridge,
  type TicketSubmission,
} from './schema';
import {
  applyAttemptOutcome,
  evaluateTicket,
  getSubmissionValidation,
  isCriticalHarmRuleTriggered,
  isSubmissionComplete,
} from './evaluator';

const ticket01 = ticket01Raw as TicketCartridge;

function makePerfectSubmission(): TicketSubmission<Stage2ConfigAndSequenceSubmission> {
  return {
    stage1: {
      disposition: 'FH',
      selectedDefectIds: ['d1', 'd2', 'd3', 'd4'],
    },
    stage2: {
      configValues: {
        c1: 'o2',
        c2: 240000,
        c3: 'o2',
        c4: 'o1',
      },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: {
      recipient: 'CSM',
      boundaryRuleId: 'b2',
      selectedFactIds: ['f1', 'f2', 'f3'],
    },
  };
}

test('EVAL-01A: Perfect submission scores 100% Pass with full reveal on Attempt 1', () => {
  const initial = createInitialPersistedState(ticket01);
  const submission = makePerfectSubmission();

  assert.equal(isSubmissionComplete(ticket01, submission), true);

  const { nextState, result } = applyAttemptOutcome(initial, ticket01, submission);
  assert.equal(result.rawScore, 100);
  assert.equal(result.finalScore, 100);
  assert.equal(result.passed, true);
  assert.equal(result.criticalHarmTriggered, false);
  assert.equal(result.stage1.percent, 100);
  assert.equal(result.stage2.percent, 100);
  assert.equal(result.stage3.percent, 100);
  assert.equal(nextState.attempts, 1);
  assert.equal(nextState.bestScore, 100);
  assert.equal(nextState.bestPassed, true);
  assert.equal(nextState.revealLevel, 'full');
});

test('EVAL-01B: Partial-credit submission scores 88% Pass with full reveal on Attempt 1', () => {
  const initial = createInitialPersistedState(ticket01);
  const submission = makePerfectSubmission();
  // Miss 1 true blocker (-5 pts) + miss c1 (-7 pts) = 88%
  submission.stage1.selectedDefectIds = ['d1', 'd2', 'd3'];
  submission.stage2.configValues.c1 = 'o1';

  const { nextState, result } = applyAttemptOutcome(initial, ticket01, submission);
  assert.equal(result.rawScore, 88);
  assert.equal(result.finalScore, 88);
  assert.equal(result.passed, true);
  assert.equal(result.criticalHarmTriggered, false);
  assert.equal(nextState.bestScore, 88);
  assert.equal(nextState.bestPassed, true);
  assert.equal(nextState.revealLevel, 'full');
});

test('EVAL-01C: 97% raw score with Critical Harm trap (f4/ch3) caps at 65% Fail and attempt1_summary reveal', () => {
  const initial = createInitialPersistedState(ticket01);
  const submission = makePerfectSubmission();
  // Selecting f4 (trap) alongside f1, f2, f3 gives (3-1)/3 * 10 = 6.67 pts -> 96.67 -> 97% raw, triggers ch3
  submission.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4'];

  const { nextState, result } = applyAttemptOutcome(initial, ticket01, submission);
  assert.equal(result.rawScore, 97);
  assert.equal(result.finalScore, 65);
  assert.equal(result.criticalHarmTriggered, true);
  assert.equal(result.criticalHarmCapApplied, true);
  assert.equal(result.passed, false);
  assert.equal(result.triggeredCriticalHarms.length, 1);
  assert.equal(result.triggeredCriticalHarms[0].id, 'ch3');
  assert.equal(result.triggeredCriticalHarms[0].riskCategory, 'Unlicensed Estate-Planning Advice');
  assert.equal(nextState.attempts, 1);
  assert.equal(nextState.bestScore, 65);
  assert.equal(nextState.bestPassed, false);
  assert.equal(nextState.revealLevel, 'attempt1_summary');
});

test('EVAL-01D: Attempt 1 (65% Fail) -> Attempt 2 (100% Pass) -> Attempt 3 (75% Fail) enforces best-score-wins and keeps full reveal', () => {
  const initial = createInitialPersistedState(ticket01);

  // Attempt 1: 97% raw -> 65% capped fail
  const attempt1Sub = makePerfectSubmission();
  attempt1Sub.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4'];
  const after1 = applyAttemptOutcome(initial, ticket01, attempt1Sub);
  assert.equal(after1.result.finalScore, 65);
  assert.equal(after1.nextState.attempts, 1);
  assert.equal(after1.nextState.bestScore, 65);
  assert.equal(after1.nextState.bestPassed, false);
  assert.equal(after1.nextState.revealLevel, 'attempt1_summary');

  // Attempt 2: 100% Pass
  const attempt2Sub = makePerfectSubmission();
  const after2 = applyAttemptOutcome(after1.nextState, ticket01, attempt2Sub);
  assert.equal(after2.result.finalScore, 100);
  assert.equal(after2.result.passed, true);
  assert.equal(after2.nextState.attempts, 2);
  assert.equal(after2.nextState.bestScore, 100);
  assert.equal(after2.nextState.bestPassed, true);
  assert.equal(after2.nextState.revealLevel, 'full');

  // Attempt 3: Lower failing score (miss disposition -10, miss 3 sequence slots -15 => 75%)
  const attempt3Sub = makePerfectSubmission();
  attempt3Sub.stage1.disposition = 'PH';
  attempt3Sub.stage2.sequenceOrder = ['s2', 's3', 's1', 's4']; // only s4 exact => 5/20 (-15 pts)
  const after3 = applyAttemptOutcome(after2.nextState, ticket01, attempt3Sub);
  assert.equal(after3.result.finalScore, 75);
  assert.equal(after3.result.passed, false);
  assert.equal(after3.nextState.attempts, 3);
  assert.equal(after3.nextState.bestScore, 100);
  assert.equal(after3.nextState.bestPassed, true);
  assert.equal(after3.nextState.revealLevel, 'full');
});

test('Attempt 2 fail unlocks full reveal even without passing', () => {
  const initial = createInitialPersistedState(ticket01);
  const sub = makePerfectSubmission();
  sub.stage1.disposition = 'EN'; // triggers ch1 cap

  const after1 = applyAttemptOutcome(initial, ticket01, sub);
  assert.equal(after1.nextState.revealLevel, 'attempt1_summary');

  const after2 = applyAttemptOutcome(after1.nextState, ticket01, sub);
  assert.equal(after2.nextState.attempts, 2);
  assert.equal(after2.result.passed, false);
  assert.equal(after2.nextState.revealLevel, 'full');
});

test('All 5 ticket-01 critical harm rules trigger independently', () => {
  // ch1: stage1_disposition EN
  const s1 = makePerfectSubmission();
  s1.stage1.disposition = 'EN';
  assert.deepEqual(
    evaluateTicket(ticket01, s1).triggeredCriticalHarms.map((h) => h.id),
    ['ch1'],
  );

  // ch2: stage3_recipient CL
  const s2 = makePerfectSubmission();
  s2.stage3.recipient = 'CL';
  assert.deepEqual(
    evaluateTicket(ticket01, s2).triggeredCriticalHarms.map((h) => h.id),
    ['ch2'],
  );

  // ch3: stage3_fact_selected f4
  const s3 = makePerfectSubmission();
  s3.stage3.selectedFactIds = ['f1', 'f2', 'f3', 'f4'];
  assert.deepEqual(
    evaluateTicket(ticket01, s3).triggeredCriticalHarms.map((h) => h.id),
    ['ch3'],
  );

  // ch4: stage2_option c3=o3
  const s4 = makePerfectSubmission();
  s4.stage2.configValues.c3 = 'o3';
  assert.deepEqual(
    evaluateTicket(ticket01, s4).triggeredCriticalHarms.map((h) => h.id),
    ['ch4'],
  );

  // ch5: stage2_option c4=o2
  const s5 = makePerfectSubmission();
  s5.stage2.configValues.c4 = 'o2';
  assert.deepEqual(
    evaluateTicket(ticket01, s5).triggeredCriticalHarms.map((h) => h.id),
    ['ch5'],
  );
});

test('Evaluator supports all extended CriticalHarmRule union types (missed_defect, number_bound, sequence_precedence)', () => {
  const sub = makePerfectSubmission();
  sub.stage1.selectedDefectIds = ['d1', 'd2']; // missing d4
  sub.stage2.configValues.c2 = 50000;
  sub.stage2.sequenceOrder = ['s1', 's2', 's4', 's3']; // s4 before s3

  const missedDefectRule: CriticalHarmRule = {
    id: 'test-missed',
    stage: 1,
    triggerType: 'stage1_missed_defect',
    defectId: 'd4',
    riskCategory: 'Missed Blocker',
    attempt1Hint: 'Hint',
    fullDebrief: 'Debrief',
  };
  assert.equal(isCriticalHarmRuleTriggered(missedDefectRule, sub), true);

  const numberBoundRule: CriticalHarmRule = {
    id: 'test-num',
    stage: 2,
    triggerType: 'stage2_number_bound',
    fieldId: 'c2',
    comparator: 'lt',
    threshold: 100000,
    whenFieldEquals: { fieldId: 'c1', optionId: 'o2' },
    riskCategory: 'Understated Cover',
    attempt1Hint: 'Hint',
    fullDebrief: 'Debrief',
  };
  assert.equal(isCriticalHarmRuleTriggered(numberBoundRule, sub), true);

  const sequenceRule: CriticalHarmRule = {
    id: 'test-seq',
    stage: 2,
    triggerType: 'stage2_sequence_precedence',
    mustPrecedeStepId: 's3',
    mustFollowStepId: 's4',
    riskCategory: 'Catastrophic Insurance Cover Loss',
    attempt1Hint: 'Hint',
    fullDebrief: 'Debrief',
  };
  assert.equal(isCriticalHarmRuleTriggered(sequenceRule, sub), true);
});

test('AUD-06 Frozen Submit-Gate enforces all completeness and numeric bound invariants', () => {
  const empty = createEmptySubmission(ticket01);
  assert.equal(isSubmissionComplete(ticket01, empty), false);

  // Valid baseline
  const valid = makePerfectSubmission();
  assert.equal(isSubmissionComplete(ticket01, valid), true);

  // Missing Stage 1 defect
  const noDefects = makePerfectSubmission();
  noDefects.stage1.selectedDefectIds = [];
  assert.equal(isSubmissionComplete(ticket01, noDefects), false);

  // Numeric field out of bounds (> max 2,000,000 or < min 0)
  const numOver = makePerfectSubmission();
  numOver.stage2.configValues.c2 = 2000001;
  const numOverVal = getSubmissionValidation(ticket01, numOver);
  assert.equal(numOverVal.isComplete, false);
  assert.deepEqual(numOverVal.stage2.outOfBoundsNumberFieldIds, ['c2']);

  const numUnder = makePerfectSubmission();
  numUnder.stage2.configValues.c2 = -1;
  assert.equal(isSubmissionComplete(ticket01, numUnder), false);

  // Numeric value 0 is valid (within min: 0 .. max: 2000000)
  const numZero = makePerfectSubmission();
  numZero.stage2.configValues.c2 = 0;
  assert.equal(isSubmissionComplete(ticket01, numZero), true);

  // Duplicate sequence step IDs must fail submit gate
  const dupSeq = makePerfectSubmission();
  dupSeq.stage2.sequenceOrder = ['s1', 's1', 's3', 's4'];
  const dupVal = getSubmissionValidation(ticket01, dupSeq);
  assert.equal(dupVal.isComplete, false);
  assert.equal(dupVal.stage2.hasDuplicateSteps, true);
  assert.deepEqual(dupVal.stage2.duplicateStepIds, ['s1']);

  // Missing Stage 3 fact point
  const noFacts = makePerfectSubmission();
  noFacts.stage3.selectedFactIds = [];
  assert.equal(isSubmissionComplete(ticket01, noFacts), false);
});

test('Checkbox penalty formula clamps at zero (never negative)', () => {
  const sub = makePerfectSubmission();
  // Select only decoys in Stage 1 and Stage 3
  sub.stage1.selectedDefectIds = ['d5', 'd6', 'd7'];
  sub.stage3.selectedFactIds = ['f4', 'f5'];

  const result = evaluateTicket(ticket01, sub);
  assert.equal(result.stage1.defectsPoints, 0);
  assert.equal(result.stage3.factPoints, 0);
});

test('Plain-English ticket copy preserves all internal IDs and excludes banned compliance terms or spoiler labels', () => {
  const serialized = JSON.stringify(ticket01);
  const bannedPatterns = [
    /\bFee Disclosure Statement\b/i,
    /\bFDS\b/,
    /\bRITC\b/,
    /Xtools\+/i,
    /\bWealthSolver\b/i,
    /\bRisk Researcher\b/i,
  ];
  for (const pattern of bannedPatterns) {
    assert.equal(pattern.test(serialized), false, `Found banned pattern: ${pattern}`);
  }

  // Verify anti-spoiler neutrality on c1, c2, c3 labels and tightened ch3 hint
  assert.ok(isConfigAndSequenceSpec(ticket01.stages.stage2));
  const c1 = ticket01.stages.stage2.configFields.find((f) => f.id === 'c1');
  const c2 = ticket01.stages.stage2.configFields.find((f) => f.id === 'c2');
  const c3 = ticket01.stages.stage2.configFields.find((f) => f.id === 'c3');
  assert.ok(c1 && c2 && c3);
  assert.equal(/correction/i.test(c1.label), false);
  assert.equal(/active/i.test(c2.label), false);
  assert.equal(/defective/i.test(c3.label), false);

  const ch3 = ticket01.criticalHarmRules.find((r) => r.id === 'ch3');
  assert.ok(ch3);
  assert.match(ch3.attempt1Hint, /Tab 1: Request & Rules/);
  assert.equal(/nomination structure/i.test(ch3.attempt1Hint), false);

  // Verify every evidence anchor uses Tab 1/2/3 human-readable prefixes
  for (const defect of ticket01.stages.stage1.defects) {
    assert.match(defect.evidenceAnchor, /^Tab [123]: /);
  }
  for (const field of ticket01.stages.stage2.configFields) {
    assert.match(field.evidenceAnchor, /^Tab [123]: /);
  }

  // Verify internal codes/IDs remain intact
  assert.deepEqual(
    ticket01.stages.stage1.dispositionOptions.map((o) => o.code),
    ['EN', 'PH', 'FH', 'RP'],
  );
  assert.deepEqual(
    ticket01.stages.stage3.recipientOptions.map((o) => o.code),
    ['CSM', 'ADV', 'PP', 'CL'],
  );
  assert.deepEqual(ticket01.stages.stage2.correctSequenceOrder, ['s1', 's2', 's3', 's4']);
});
