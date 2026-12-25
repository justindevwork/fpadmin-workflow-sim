import test from 'node:test';
import assert from 'node:assert/strict';
import { getTicketCartridge } from '../src/data';
import { applyAttemptOutcome } from '../src/domain/evaluator';
import {
  createEmptySubmission,
  type Stage2ConfigAndSequenceSubmission,
  type TicketSubmission,
} from '../src/domain/schema';
import { decodeSuspendData } from '../src/domain/suspendCodec';
import type { Scorm12Api, WindowLike } from '../src/scorm/scormAdapter';
import { getTicketStorageKey } from '../src/storage/localStore';
import { createRuntimeStore } from '../src/storage/runtimeStore';

const ticket01 = getTicketCartridge('ticket-01')!;
const ticket02 = getTicketCartridge('ticket-02')!;

function createMockScormApi(initialSuspendData = '', initialStatus = 'not attempted') {
  const cmi: Record<string, string> = {
    'cmi.suspend_data': initialSuspendData,
    'cmi.core.lesson_status': initialStatus,
  };
  const setCalls: Array<[string, string]> = [];
  let initializeCount = 0;
  let commitCount = 0;
  let finishCount = 0;

  const api: Scorm12Api = {
    LMSInitialize: () => {
      initializeCount += 1;
      return 'true';
    },
    LMSFinish: () => {
      finishCount += 1;
      return 'true';
    },
    LMSGetValue: (element: string) => cmi[element] ?? '',
    LMSSetValue: (element: string, value: string) => {
      cmi[element] = value;
      setCalls.push([element, value]);
      return 'true';
    },
    LMSCommit: () => {
      commitCount += 1;
      return 'true';
    },
  };

  return {
    api,
    cmi,
    setCalls,
    get initializeCount() {
      return initializeCount;
    },
    get commitCount() {
      return commitCount;
    },
    get finishCount() {
      return finishCount;
    },
  };
}

function createSpyStorage() {
  const map = new Map<string, string>();
  let callCount = 0;

  const storage: Storage = {
    get length() {
      callCount += 1;
      return map.size;
    },
    clear: () => {
      callCount += 1;
      map.clear();
    },
    getItem: (key: string) => {
      callCount += 1;
      return map.get(key) ?? null;
    },
    key: (index: number) => {
      callCount += 1;
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem: (key: string) => {
      callCount += 1;
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      callCount += 1;
      map.set(key, value);
    },
  };

  return {
    storage,
    map,
    get callCount() {
      return callCount;
    },
  };
}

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

test('SCORM mode routes 100% through window.API with zero localStorage reads or writes', () => {
  const mock = createMockScormApi();
  const spy = createSpyStorage();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: spy.storage };

  try {
    const fakeWin: WindowLike = { API: mock.api, localStorage: spy.storage };
    const store = createRuntimeStore(fakeWin);
    assert.equal(store.mode, 'scorm');

    // Load empty
    const loaded = store.load(ticket01);
    assert.equal(loaded.warning, null);
    assert.equal(loaded.state.attempts, 0);

    // Save pre-Attempt-1 draft: must set incomplete and NEVER set cmi.core.score.raw
    const draftState = {
      ...loaded.state,
      draft: {
        ...createEmptySubmission(ticket01),
        stage1: { disposition: 'FH' as const, selectedDefectIds: ['d1'] },
      },
    };
    const draftSave = store.saveDraft(draftState);
    assert.equal(draftSave.ok, true);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'incomplete');
    assert.equal(mock.cmi['cmi.core.score.raw'], undefined);

    // Attempt 1 fail (ch1 -> 65%) reports incomplete (never failed) to avoid Moodle Review Mode lockout
    const sub1 = t1Perfect();
    sub1.stage1.disposition = 'EN';
    const att1 = applyAttemptOutcome(draftState, ticket01, sub1);
    const subSave1 = store.reportSubmission(att1.nextState, att1.result);
    assert.equal(subSave1.ok, true);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'incomplete');
    assert.equal(mock.cmi['cmi.core.score.raw'], '65');

    // Attempt 2 pass (100%)
    const att2 = applyAttemptOutcome(att1.nextState, ticket01, t1Perfect());
    store.reportSubmission(att2.nextState, att2.result);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');
    assert.equal(mock.cmi['cmi.core.score.raw'], '100');

    // Attempt 3 regression fail (ch5 -> 65%) still latches passed / 100
    const sub3 = t1Perfect();
    sub3.stage2.configValues.c4 = 'o2';
    const att3 = applyAttemptOutcome(att2.nextState, ticket01, sub3);
    store.reportSubmission(att3.nextState, att3.result);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');
    assert.equal(mock.cmi['cmi.core.score.raw'], '100');

    // Reset in SCORM mode clears draft only while preserving bestScore/bestPassed/attempts
    const resetRes = store.reset(ticket01, att3.nextState);
    assert.equal(resetRes.state.draft.stage1.disposition, null);
    assert.equal(resetRes.state.bestScore, 100);
    assert.equal(resetRes.state.bestPassed, true);
    assert.equal(resetRes.state.attempts, 3);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');

    // Submitting a failing practice attempt after reset cannot downgrade LMS score/status
    const postResetFail = applyAttemptOutcome(resetRes.state, ticket01, sub1);
    store.reportSubmission(postResetFail.nextState, postResetFail.result);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');
    assert.equal(mock.cmi['cmi.core.score.raw'], '100');

    assert.equal(store.finish(), true);
    assert.equal(mock.finishCount, 1);

    // Strict isolation proof: zero localStorage interactions
    assert.equal(spy.callCount, 0);
    assert.equal(spy.map.size, 0);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('SCORM mode hydrates LMS highest score and passed status after suspend_data corruption quarantine and re-encodes latched suspend_data', () => {
  const mock = createMockScormApi('{"v":1,"tid":"ticket-01"', 'passed');
  mock.cmi['cmi.core.score.raw'] = '92';
  const spy = createSpyStorage();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: spy.storage };

  try {
    const store = createRuntimeStore({ API: mock.api, localStorage: spy.storage });
    const loaded = store.load(ticket01);
    assert.equal(loaded.state.attempts, 0);
    assert.equal(loaded.state.bestScore, 92);
    assert.equal(loaded.state.bestPassed, true);
    assert.equal(loaded.state.revealLevel, 'full');
    assert.ok(loaded.warning);
    assert.equal(loaded.quarantinedRaw, '{"v":1,"tid":"ticket-01"');

    // Subsequent 65% submission must not downgrade Moodle's existing 92 / passed and must re-encode latched suspend_data
    const subFail = t1Perfect();
    subFail.stage1.disposition = 'EN';
    const att = applyAttemptOutcome(loaded.state, ticket01, subFail);
    store.reportSubmission(att.nextState, att.result);
    assert.equal(mock.cmi['cmi.core.score.raw'], '92');
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');
    const decoded = decodeSuspendData(mock.cmi['cmi.suspend_data'], ticket01);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.state.bestScore, 92);
      assert.equal(decoded.state.bestPassed, true);
      assert.equal(decoded.state.revealLevel, 'full');
    }
    assert.equal(spy.callCount, 0);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('SCORM mode hydrates LMS grade/pass on empty suspend_data and re-encodes latched values on reportSubmission', () => {
  const mock = createMockScormApi('', 'passed');
  mock.cmi['cmi.core.score.raw'] = '88';
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {};

  try {
    const store = createRuntimeStore({ API: mock.api });
    const loaded = store.load(ticket01);
    assert.equal(loaded.warning, null);
    assert.equal(loaded.state.attempts, 0);
    assert.equal(loaded.state.bestScore, 88);
    assert.equal(loaded.state.bestPassed, true);
    assert.equal(loaded.state.revealLevel, 'full');

    // Simulate caller holding stale/lower unpassed state on submit: adapter must latch and re-encode suspend_data
    const staleState = {
      ...loaded.state,
      bestScore: null,
      bestPassed: false,
      revealLevel: 'none' as const,
    };
    const subFail = t1Perfect();
    subFail.stage1.disposition = 'EN';
    const att = applyAttemptOutcome(staleState, ticket01, subFail);
    const report = store.reportSubmission(att.nextState, att.result);
    assert.equal(report.ok, true);
    assert.equal(mock.cmi['cmi.core.score.raw'], '88');
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'passed');
    const decoded = decodeSuspendData(mock.cmi['cmi.suspend_data'], ticket01);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.state.bestScore, 88);
      assert.equal(decoded.state.bestPassed, true);
      assert.equal(decoded.state.revealLevel, 'full');
    }
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('SCORM mode surfaces a Review Mode warning when cmi.core.lesson_mode is review', () => {
  const mock = createMockScormApi('', 'incomplete');
  mock.cmi['cmi.core.lesson_mode'] = 'review';
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {};

  try {
    const store = createRuntimeStore({ API: mock.api });
    const loaded = store.load(ticket01);
    assert.ok(loaded.warning);
    assert.match(loaded.warning, /Review Mode/i);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('Standalone mode (no window.API) persists exclusively under fp_admin_wb_v1_<ticketId>', () => {
  const spy = createSpyStorage();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: spy.storage };

  try {
    const store = createRuntimeStore({});
    assert.equal(store.mode, 'local');

    const initial = store.load(ticket02);
    const draftState = {
      ...initial.state,
      draft: {
        ...initial.state.draft,
        stage1: { disposition: 'PH' as const, selectedDefectIds: ['d1'] },
      },
    };
    const saveRes = store.saveDraft(draftState);
    assert.equal(saveRes.ok, true);
    assert.ok(spy.map.has(getTicketStorageKey('ticket-02')));

    const hubSummary = store.readHubSummary(ticket02);
    assert.equal(hubSummary.hasDraft, true);
    assert.equal(hubSummary.attempts, 0);

    store.reset(ticket02);
    assert.equal(spy.map.has(getTicketStorageKey('ticket-02')), false);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('SCORM Trainer Walkthrough Demo Hub mode marks completed ungraded, switches cases cleanly with zero warnings, and never touches localStorage', () => {
  const mock = createMockScormApi();
  const spy = createSpyStorage();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: spy.storage };

  try {
    const store = createRuntimeStore(
      { API: mock.api, localStorage: spy.storage },
      { demoHub: true },
    );
    assert.equal(store.mode, 'scorm');
    assert.equal(mock.initializeCount, 1);
    assert.equal(mock.cmi['cmi.core.lesson_status'], 'completed');
    assert.equal(mock.cmi['cmi.core.score.raw'], undefined);
    assert.equal(mock.cmi['cmi.suspend_data'], '');

    // Work on ticket-01, submit Attempt 1
    const load1 = store.load(ticket01);
    assert.equal(load1.warning, null);
    const att1 = applyAttemptOutcome(load1.state, ticket01, t1Perfect());
    const subRes = store.reportSubmission(att1.nextState, att1.result);
    assert.equal(subRes.ok, true);

    // Switch to ticket-02: zero cross-ticket mismatch warning, clean empty state
    const load2 = store.load(ticket02);
    assert.equal(load2.warning, null);
    assert.equal(load2.state.attempts, 0);

    // Hub summaries stay independent per ticket in session memory
    assert.equal(store.readHubSummary(ticket01).bestScore, 100);
    assert.equal(store.readHubSummary(ticket01).bestPassed, true);
    assert.equal(store.readHubSummary(ticket02).attempts, 0);

    // Reset ticket-01 cleanly for live re-demo
    const reset1 = store.reset(ticket01, att1.nextState);
    assert.equal(reset1.state.attempts, 0);
    assert.equal(store.readHubSummary(ticket01).bestScore, null);

    // Still ungraded, zero suspend_data bloat, zero localStorage usage
    assert.equal(mock.cmi['cmi.core.score.raw'], undefined);
    assert.equal(mock.cmi['cmi.suspend_data'], '');
    assert.equal(store.finish(), true);
    assert.equal(mock.finishCount, 1);
    assert.equal(spy.callCount, 0);
    assert.equal(spy.map.size, 0);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('SCORM build with requireScorm: true fails closed when window.API is null (zero localStorage fallback)', () => {
  const spy = createSpyStorage();
  const originalWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: spy.storage };

  try {
    const store = createRuntimeStore({ localStorage: spy.storage }, { requireScorm: true });
    assert.equal(store.mode, 'scorm_unavailable');

    const loaded = store.load(ticket01);
    assert.ok(loaded.warning);
    assert.match(loaded.warning, /SCORM 1\.2/i);

    const draftSave = store.saveDraft(loaded.state);
    assert.equal(draftSave.ok, false);
    assert.ok(draftSave.error);

    const att = applyAttemptOutcome(loaded.state, ticket01, t1Perfect());
    const subSave = store.reportSubmission(att.nextState, att.result);
    assert.equal(subSave.ok, false);

    const resetRes = store.reset(ticket01, att.nextState);
    assert.ok(resetRes.warning);

    assert.equal(store.finish(), false);
    assert.equal(spy.callCount, 0);
    assert.equal(spy.map.size, 0);
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('Critical Harm cap on v2 tickets (ticket-04 & ticket-06) always writes lesson_status = incomplete (never failed)', () => {
  const ticket04 = getTicketCartridge('ticket-04')!;
  const ticket06 = getTicketCartridge('ticket-06')!;
  const mock4 = createMockScormApi();
  const mock6 = createMockScormApi();

  const store4 = createRuntimeStore({ API: mock4.api }, { requireScorm: true });
  const init4 = store4.load(ticket04).state;
  const sub4: TicketSubmission = {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' },
        r2: { c1: 'o3', c2: 'k2' }, // triggers ch3 -> 95 -> 65 cap
        r3: { c1: 'o3', c2: 'k3' },
        r4: { c1: 'o4', c2: 'k1' },
        r5: { c1: 'o3', c2: 'k3' },
      },
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
  const att4 = applyAttemptOutcome(init4, ticket04, sub4);
  store4.reportSubmission(att4.nextState, att4.result);
  assert.equal(mock4.cmi['cmi.core.score.raw'], '65');
  assert.equal(mock4.cmi['cmi.core.lesson_status'], 'incomplete');
  assert.notEqual(mock4.cmi['cmi.core.lesson_status'], 'failed');

  const store6 = createRuntimeStore({ API: mock6.api }, { requireScorm: true });
  const init6 = store6.load(ticket06).state;
  const sub6: TicketSubmission = {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'form_audit_inspector',
      itemDecisions: {
        i1: { status: 'ok', reasonId: null }, // triggers ch4 -> 89 -> 65 cap
        i2: { status: 'flag', reasonId: 'a1' },
        i3: { status: 'flag', reasonId: 'a1' },
        i4: { status: 'flag', reasonId: 'a1' },
        i5: { status: 'flag', reasonId: 'a2' }, // triggers ch5
        i6: { status: 'ok', reasonId: null },
        i7: { status: 'ok', reasonId: null },
      },
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b3', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  };
  const att6 = applyAttemptOutcome(init6, ticket06, sub6);
  store6.reportSubmission(att6.nextState, att6.result);
  assert.equal(mock6.cmi['cmi.core.score.raw'], '65');
  assert.equal(mock6.cmi['cmi.core.lesson_status'], 'incomplete');
  assert.notEqual(mock6.cmi['cmi.core.lesson_status'], 'failed');
});
