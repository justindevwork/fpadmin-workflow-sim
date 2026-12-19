import {
  createInitialPersistedState,
  type EvaluationResult,
  type PersistedTicketState,
  type TicketCartridge,
} from '../domain/schema';
import {
  SUSPEND_DATA_HARD_CEILING_CHARS,
  buildScormCommitPayload,
  decodeSuspendData,
  encodeSuspendData,
} from '../domain/suspendCodec';

export interface Scorm12Api {
  LMSInitialize: (param: string) => string;
  LMSFinish: (param: string) => string;
  LMSGetValue: (element: string) => string;
  LMSSetValue: (element: string, value: string) => string;
  LMSCommit: (param: string) => string;
  LMSGetLastError?: () => string;
}

export interface WindowLike {
  API?: Scorm12Api;
  parent?: WindowLike | null;
  opener?: WindowLike | null;
  localStorage?: Storage;
}

function searchParentChain(start: WindowLike | null | undefined): Scorm12Api | null {
  let current: WindowLike | null | undefined = start;
  let attempts = 0;

  while (current && attempts < 10) {
    try {
      if (current.API && typeof current.API.LMSInitialize === 'function') {
        return current.API;
      }
      if (!current.parent || current.parent === current) {
        break;
      }
      current = current.parent;
    } catch {
      // Cross-origin frame access denied — fail safely without throwing
      break;
    }
    attempts += 1;
  }

  return null;
}

/**
 * Discovers a SCORM 1.2 API object across window, window.parent chain, and window.opener.
 * Returns null cleanly in standalone mode (GitHub Pages / local browser / headless tests).
 */
export function findScorm12Api(win?: WindowLike): Scorm12Api | null {
  const target: WindowLike | undefined =
    win ?? (typeof window !== 'undefined' ? (window as unknown as WindowLike) : undefined);

  if (!target) return null;

  const fromParents = searchParentChain(target);
  if (fromParents) return fromParents;

  try {
    if (target.opener) {
      return searchParentChain(target.opener);
    }
  } catch {
    return null;
  }

  return null;
}

export interface ScormLoadResult {
  state: PersistedTicketState;
  warning: string | null;
  quarantinedRaw: string | null;
}

export interface ScormDraftSaveReport {
  active: boolean;
  committed: boolean;
  suspendDataLength: number;
  error: string | null;
}

export interface ScormSubmissionReport {
  active: boolean;
  committed: boolean;
  reportedScore: number | null;
  reportedStatus: 'incomplete' | 'passed';
  suspendDataLength: number;
  error: string | null;
}

export interface LmsGradeSnapshot {
  scoreRaw: number | null;
  lessonStatus: string;
  lessonMode: string;
  isPassed: boolean;
  isReviewMode: boolean;
}

const REVIEW_MODE_WARNING =
  'LMS opened this attempt in Review Mode. Your work is shown for review only and new attempts will not update your LMS grade.';

function readLmsGradeSnapshot(api: Scorm12Api): LmsGradeSnapshot {
  const rawScoreStr = String(api.LMSGetValue('cmi.core.score.raw') ?? '').trim();
  const parsedScore = rawScoreStr !== '' ? Number(rawScoreStr) : Number.NaN;
  const scoreRaw =
    Number.isFinite(parsedScore) && parsedScore >= 0 && parsedScore <= 100
      ? Math.round(parsedScore)
      : null;

  const lessonStatus = String(api.LMSGetValue('cmi.core.lesson_status') ?? '')
    .trim()
    .toLowerCase();
  const lessonMode = String(api.LMSGetValue('cmi.core.lesson_mode') ?? '')
    .trim()
    .toLowerCase();

  return {
    scoreRaw,
    lessonStatus,
    lessonMode,
    isPassed: lessonStatus === 'passed',
    isReviewMode: lessonMode === 'review',
  };
}

function reconcileWithLmsSnapshot(
  state: PersistedTicketState,
  snapshot: LmsGradeSnapshot,
): PersistedTicketState {
  const bestScore =
    snapshot.scoreRaw === null
      ? state.bestScore
      : state.bestScore === null
        ? snapshot.scoreRaw
        : Math.max(state.bestScore, snapshot.scoreRaw);
  const bestPassed = state.bestPassed || snapshot.isPassed;
  const revealLevel = bestPassed ? 'full' : state.revealLevel;

  if (
    bestScore === state.bestScore &&
    bestPassed === state.bestPassed &&
    revealLevel === state.revealLevel
  ) {
    return state;
  }

  return {
    ...state,
    bestScore,
    bestPassed,
    revealLevel,
  };
}

export interface ScormSession {
  readonly isAvailable: boolean;
  initialize: () => boolean;
  markDemoSessionCompleted: () => boolean;
  readTicketState: (cartridge: TicketCartridge) => ScormLoadResult;
  saveDraft: (state: PersistedTicketState) => ScormDraftSaveReport;
  reportSubmission: (
    state: PersistedTicketState,
    currentResult: EvaluationResult,
  ) => ScormSubmissionReport;
  finish: () => boolean;
}

function isScormTrue(result: unknown): boolean {
  return result === true || result === 'true' || result === '1';
}

/**
 * Creates a SCORM 1.2 runtime adapter with best-score-wins LMS grade reporting,
 * strict <= 1,500-char cmi.suspend_data enforcement, and zero localStorage usage.
 */
export function createScormSession(win?: WindowLike): ScormSession {
  const api = findScorm12Api(win);
  let initialized = false;
  let finished = false;

  const initialize = (): boolean => {
    if (!api || initialized || finished) return initialized;
    try {
      const res = api.LMSInitialize('');
      initialized = isScormTrue(res);
      return initialized;
    } catch {
      return false;
    }
  };

  /**
   * Used exclusively by the ungraded Trainer Walkthrough/Demo Hub SCO:
   * marks lesson_status as completed with zero score writes and zero suspend_data
   * so Moodle opens and closes the demo activity cleanly without grading errors.
   */
  const markDemoSessionCompleted = (): boolean => {
    if (!api) return false;
    if (!initialized) initialize();
    if (!initialized || finished) return false;
    try {
      api.LMSSetValue('cmi.core.lesson_status', 'completed');
      api.LMSSetValue('cmi.core.exit', '');
      return isScormTrue(api.LMSCommit(''));
    } catch {
      return false;
    }
  };

  const readTicketState = (cartridge: TicketCartridge): ScormLoadResult => {
    if (!api) {
      return {
        state: createInitialPersistedState(cartridge),
        warning: null,
        quarantinedRaw: null,
      };
    }

    if (!initialized) initialize();
    if (!initialized) {
      return {
        state: createInitialPersistedState(cartridge),
        warning: 'LMS session did not initialize. Progress may not save to the LMS.',
        quarantinedRaw: null,
      };
    }

    try {
      const snapshot = readLmsGradeSnapshot(api);
      const raw = api.LMSGetValue('cmi.suspend_data');
      if (typeof raw !== 'string' || raw.trim().length === 0) {
        return {
          state: reconcileWithLmsSnapshot(createInitialPersistedState(cartridge), snapshot),
          warning: snapshot.isReviewMode ? REVIEW_MODE_WARNING : null,
          quarantinedRaw: null,
        };
      }

      const decoded = decodeSuspendData(raw, cartridge);
      if (decoded.ok) {
        return {
          state: reconcileWithLmsSnapshot(decoded.state, snapshot),
          warning: snapshot.isReviewMode ? REVIEW_MODE_WARNING : null,
          quarantinedRaw: null,
        };
      }

      const quarantineWarning = `Saved LMS progress could not be verified (${decoded.reason}) and was safely reset.`;
      return {
        state: reconcileWithLmsSnapshot(createInitialPersistedState(cartridge), snapshot),
        warning: snapshot.isReviewMode
          ? `${quarantineWarning} ${REVIEW_MODE_WARNING}`
          : quarantineWarning,
        quarantinedRaw: raw,
      };
    } catch {
      return {
        state: createInitialPersistedState(cartridge),
        warning: 'Unable to read saved progress from the LMS.',
        quarantinedRaw: null,
      };
    }
  };

  const saveDraft = (state: PersistedTicketState): ScormDraftSaveReport => {
    const suspendData = encodeSuspendData(state);

    if (suspendData.length > SUSPEND_DATA_HARD_CEILING_CHARS) {
      return {
        active: Boolean(api),
        committed: false,
        suspendDataLength: suspendData.length,
        error: `SCORM suspend_data exceeded ${SUSPEND_DATA_HARD_CEILING_CHARS} chars (${suspendData.length}).`,
      };
    }

    if (!api) {
      return {
        active: false,
        committed: false,
        suspendDataLength: suspendData.length,
        error: null,
      };
    }

    if (!initialized) initialize();
    if (!initialized || finished) {
      return {
        active: true,
        committed: false,
        suspendDataLength: suspendData.length,
        error: 'LMS session is not active.',
      };
    }

    try {
      const existingStatus = String(api.LMSGetValue('cmi.core.lesson_status') ?? '')
        .trim()
        .toLowerCase();
      const hasPriorCompletion =
        state.bestPassed ||
        state.attempts > 0 ||
        existingStatus === 'passed' ||
        existingStatus === 'failed' ||
        existingStatus === 'completed';

      // Never write cmi.core.score.raw before Attempt 1 submission
      if (!hasPriorCompletion) {
        api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
      }
      api.LMSSetValue('cmi.core.exit', 'suspend');
      api.LMSSetValue('cmi.suspend_data', suspendData);
      const committed = isScormTrue(api.LMSCommit(''));
      return {
        active: true,
        committed,
        suspendDataLength: suspendData.length,
        error: committed ? null : 'LMS did not confirm draft commit.',
      };
    } catch {
      return {
        active: true,
        committed: false,
        suspendDataLength: suspendData.length,
        error: 'Unable to save draft to LMS.',
      };
    }
  };

  const reportSubmission = (
    state: PersistedTicketState,
    currentResult: EvaluationResult,
  ): ScormSubmissionReport => {
    const payload = buildScormCommitPayload(state, currentResult);

    if (!payload.withinHardCeiling) {
      return {
        active: Boolean(api),
        committed: false,
        reportedScore: payload.scoreRaw,
        reportedStatus: payload.lessonStatus,
        suspendDataLength: payload.suspendDataLength,
        error: `SCORM suspend_data exceeded ${SUSPEND_DATA_HARD_CEILING_CHARS} chars (${payload.suspendDataLength}).`,
      };
    }

    if (!api) {
      return {
        active: false,
        committed: false,
        reportedScore: payload.scoreRaw,
        reportedStatus: payload.lessonStatus,
        suspendDataLength: payload.suspendDataLength,
        error: null,
      };
    }

    if (!initialized) initialize();
    if (!initialized || finished) {
      return {
        active: true,
        committed: false,
        reportedScore: payload.scoreRaw,
        reportedStatus: payload.lessonStatus,
        suspendDataLength: payload.suspendDataLength,
        error: 'LMS session is not active.',
      };
    }

    try {
      const snapshot = readLmsGradeSnapshot(api);

      const latchedScore =
        payload.scoreRaw === null
          ? snapshot.scoreRaw
          : snapshot.scoreRaw !== null
            ? Math.max(snapshot.scoreRaw, payload.scoreRaw)
            : payload.scoreRaw;

      const latchedPassed =
        snapshot.isPassed || state.bestPassed || payload.lessonStatus === 'passed';
      const latchedStatus: 'incomplete' | 'passed' = latchedPassed ? 'passed' : 'incomplete';

      const latchedState: PersistedTicketState = {
        ...state,
        bestScore: latchedScore,
        bestPassed: latchedPassed,
        revealLevel: latchedPassed ? 'full' : state.revealLevel,
      };
      const latchedSuspendData = encodeSuspendData(latchedState);

      if (latchedSuspendData.length > SUSPEND_DATA_HARD_CEILING_CHARS) {
        return {
          active: true,
          committed: false,
          reportedScore: latchedScore,
          reportedStatus: latchedStatus,
          suspendDataLength: latchedSuspendData.length,
          error: `SCORM suspend_data exceeded ${SUSPEND_DATA_HARD_CEILING_CHARS} chars (${latchedSuspendData.length}).`,
        };
      }

      api.LMSSetValue('cmi.core.score.min', '0');
      api.LMSSetValue('cmi.core.score.max', '100');
      if (latchedScore !== null) {
        api.LMSSetValue('cmi.core.score.raw', String(latchedScore));
      }
      api.LMSSetValue('cmi.core.lesson_status', latchedStatus);
      api.LMSSetValue('cmi.core.exit', payload.exit);
      api.LMSSetValue('cmi.suspend_data', latchedSuspendData);
      const committed = isScormTrue(api.LMSCommit(''));
      return {
        active: true,
        committed,
        reportedScore: latchedScore,
        reportedStatus: latchedStatus,
        suspendDataLength: latchedSuspendData.length,
        error: committed ? null : 'LMS did not confirm submission commit.',
      };
    } catch {
      return {
        active: true,
        committed: false,
        reportedScore: payload.scoreRaw,
        reportedStatus: payload.lessonStatus,
        suspendDataLength: payload.suspendDataLength,
        error: 'Unable to report score to LMS.',
      };
    }
  };

  const finish = (): boolean => {
    if (!api || !initialized || finished) return false;
    try {
      finished = true;
      const res = api.LMSFinish('');
      return isScormTrue(res);
    } catch {
      return false;
    }
  };

  return {
    get isAvailable() {
      return api !== null;
    },
    initialize,
    markDemoSessionCompleted,
    readTicketState,
    saveDraft,
    reportSubmission,
    finish,
  };
}
