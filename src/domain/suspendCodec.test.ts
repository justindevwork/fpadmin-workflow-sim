import test from 'node:test';
import assert from 'node:assert/strict';
import ticket01Raw from '../data/ticket-01.json';
import {
  SCHEMA_VERSION,
  createEmptySubmission,
  type PersistedTicketState,
  type TicketCartridge,
} from './schema';
import {
  SUSPEND_DATA_HARD_CEILING_CHARS,
  SUSPEND_DATA_TARGET_MAX_CHARS,
  buildScormCommitPayload,
  decodeSuspendData,
  encodeSuspendData,
} from './suspendCodec';

const ticket01 = ticket01Raw as TicketCartridge;

test('Worst-case serialized suspend_data stays strictly below SCORM 1.2 byte budget (< 700 target, < 1500 ceiling)', () => {
  const worstCaseSubmission = {
    stage1: {
      disposition: 'FH' as const,
      selectedDefectIds: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'],
    },
    stage2: {
      configValues: {
        c1: 'o2',
        c2: 2000000,
        c3: 'o3',
        c4: 'o2',
      },
      sequenceOrder: ['s1', 's2', 's3', 's4'] as [string, string, string, string],
    },
    stage3: {
      recipient: 'CSM' as const,
      boundaryRuleId: 'b2',
      selectedFactIds: ['f1', 'f2', 'f3', 'f4', 'f5'],
    },
  };

  const worstCaseState: PersistedTicketState = {
    schemaVersion: SCHEMA_VERSION,
    ticketId: ticket01.id,
    attempts: 99,
    bestScore: 100,
    bestPassed: true,
    revealLevel: 'full',
    draft: worstCaseSubmission,
    lastSubmitted: worstCaseSubmission,
  };

  const encoded = encodeSuspendData(worstCaseState);
  assert.ok(
    encoded.length < SUSPEND_DATA_TARGET_MAX_CHARS,
    `Expected encoded length (${encoded.length}) < ${SUSPEND_DATA_TARGET_MAX_CHARS}`,
  );
  assert.ok(
    encoded.length < SUSPEND_DATA_HARD_CEILING_CHARS,
    `Expected encoded length (${encoded.length}) < ${SUSPEND_DATA_HARD_CEILING_CHARS}`,
  );

  const decoded = decodeSuspendData(encoded, ticket01);
  assert.equal(decoded.ok, true);
  if (decoded.ok) {
    assert.deepEqual(decoded.state, worstCaseState);
  }
});

test('decodeSuspendData fails closed on corrupt JSON, wrong schemaVersion, or invalid option IDs', () => {
  const badJson = decodeSuspendData('{not-valid-json', ticket01);
  assert.equal(badJson.ok, false);

  const wrongVersion = decodeSuspendData(JSON.stringify({ v: 99 }), ticket01);
  assert.equal(wrongVersion.ok, false);

  const badDisposition = decodeSuspendData(
    JSON.stringify({
      v: 1,
      tid: ticket01.id,
      a: 1,
      b: 80,
      p: 1,
      r: 2,
      d: {
        s1: ['INVALID_CODE', []],
        s2: [{}, [null, null, null, null]],
        s3: [null, null, []],
      },
    }),
    ticket01,
  );
  assert.equal(badDisposition.ok, false);
});

test('buildScormCommitPayload reports incomplete until passed (never failed) and preserves pre-Attempt-1 scoreRaw suppression', () => {
  const preAttempt: PersistedTicketState = {
    schemaVersion: SCHEMA_VERSION,
    ticketId: ticket01.id,
    attempts: 0,
    bestScore: null,
    bestPassed: false,
    revealLevel: 'none',
    draft: createEmptySubmission(ticket01),
    lastSubmitted: null,
  };
  const prePayload = buildScormCommitPayload(preAttempt);
  assert.equal(prePayload.lessonStatus, 'incomplete');
  assert.equal(prePayload.scoreRaw, null);

  const failedAttempt: PersistedTicketState = {
    ...preAttempt,
    attempts: 1,
    bestScore: 65,
    bestPassed: false,
    revealLevel: 'attempt1_summary',
  };
  const failedPayload = buildScormCommitPayload(failedAttempt);
  assert.equal(failedPayload.lessonStatus, 'incomplete');
  assert.notEqual(failedPayload.lessonStatus, 'failed' as string);
  assert.equal(failedPayload.scoreRaw, 65);

  const passedAttempt: PersistedTicketState = {
    ...failedAttempt,
    attempts: 2,
    bestScore: 100,
    bestPassed: true,
    revealLevel: 'full',
  };
  const passedPayload = buildScormCommitPayload(passedAttempt);
  assert.equal(passedPayload.lessonStatus, 'passed');
  assert.equal(passedPayload.scoreRaw, 100);

  const postPassRegression: PersistedTicketState = {
    ...passedAttempt,
    attempts: 3,
    bestScore: 100,
    bestPassed: true,
    revealLevel: 'full',
  };
  const regressionPayload = buildScormCommitPayload(postPassRegression);
  assert.equal(regressionPayload.lessonStatus, 'passed');
  assert.equal(regressionPayload.scoreRaw, 100);
});
