import {
  createEmptySubmission,
  createInitialPersistedState,
  type EvaluationResult,
  type PersistedTicketState,
  type TicketCartridge,
  type TicketSubmission,
} from '../domain/schema';
import { createScormSession, type WindowLike } from '../scorm/scormAdapter';
import {
  clearTicketState,
  loadTicketState,
  saveTicketState,
  type LoadTicketStateResult,
  type SaveTicketStateResult,
} from './localStore';

export type PersistenceMode = 'scorm' | 'local';

export interface HubTicketSummary {
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  hasDraft: boolean;
}

export interface RuntimeStore {
  readonly mode: PersistenceMode;
  load: (cartridge: TicketCartridge) => LoadTicketStateResult;
  saveDraft: (state: PersistedTicketState) => SaveTicketStateResult;
  reportSubmission: (
    state: PersistedTicketState,
    result: EvaluationResult,
  ) => SaveTicketStateResult;
  reset: (
    cartridge: TicketCartridge,
    currentState?: PersistedTicketState,
  ) => LoadTicketStateResult;
  finish: () => boolean;
  readHubSummary: (cartridge: TicketCartridge) => HubTicketSummary;
}

function hasAnyDraftInput(draft: TicketSubmission): boolean {
  const hasConfigValue = Object.values(draft.stage2.configValues).some(
    (val) => val !== null && val !== undefined,
  );
  const hasSequenceValue = draft.stage2.sequenceOrder.some((val) => val !== null);

  return (
    draft.stage1.disposition !== null ||
    draft.stage1.selectedDefectIds.length > 0 ||
    hasConfigValue ||
    hasSequenceValue ||
    draft.stage3.recipient !== null ||
    draft.stage3.boundaryRuleId !== null ||
    draft.stage3.selectedFactIds.length > 0
  );
}

export interface RuntimeStoreOptions {
  demoHub?: boolean;
}

/**
 * Strictly isolated persistence router:
 * - When SCORM 1.2 window.API is present and demoHub is true:
 *   Trainer Walkthrough/Demo Hub mode — clean SCORM handshake (completed, ungraded),
 *   in-memory per-ticket state across all 3 cases, zero suspend_data collisions, zero localStorage.
 * - When SCORM 1.2 window.API is present (learner Single-SCO):
 *   100% SCORM persistence, zero localStorage reads/writes.
 * - When no LMS API exists:
 *   100% localStorage under fp_admin_wb_v1_<ticketId>.
 */
export function createRuntimeStore(
  win?: WindowLike,
  options?: RuntimeStoreOptions,
): RuntimeStore {
  const scorm = createScormSession(win);

  if (scorm.isAvailable && options?.demoHub) {
    scorm.initialize();
    scorm.markDemoSessionCompleted();
    const memoryByTicket = new Map<string, PersistedTicketState>();

    return {
      mode: 'scorm',
      load: (cartridge) => ({
        state: memoryByTicket.get(cartridge.id) ?? createInitialPersistedState(cartridge),
        warning: null,
        quarantinedRaw: null,
      }),
      saveDraft: (state) => {
        memoryByTicket.set(state.ticketId, state);
        return { ok: true, error: null };
      },
      reportSubmission: (state) => {
        memoryByTicket.set(state.ticketId, state);
        return { ok: true, error: null };
      },
      reset: (cartridge) => {
        memoryByTicket.delete(cartridge.id);
        return {
          state: createInitialPersistedState(cartridge),
          warning: null,
          quarantinedRaw: null,
        };
      },
      finish: () => scorm.finish(),
      readHubSummary: (cartridge) => {
        const stored = memoryByTicket.get(cartridge.id);
        if (!stored) {
          return { attempts: 0, bestScore: null, bestPassed: false, hasDraft: false };
        }
        return {
          attempts: stored.attempts,
          bestScore: stored.bestScore,
          bestPassed: stored.bestPassed,
          hasDraft: hasAnyDraftInput(stored.draft),
        };
      },
    };
  }

  if (scorm.isAvailable) {
    scorm.initialize();

    return {
      mode: 'scorm',
      load: (cartridge) => scorm.readTicketState(cartridge),
      saveDraft: (state) => {
        const res = scorm.saveDraft(state);
        return { ok: res.committed, error: res.error };
      },
      reportSubmission: (state, result) => {
        const res = scorm.reportSubmission(state, result);
        return { ok: res.committed, error: res.error };
      },
      reset: (cartridge, currentState) => {
        // In Moodle SCORM (Force new attempt = No), clear only the working draft
        // while preserving attempts, bestScore, bestPassed, and revealLevel latch.
        const nextState: PersistedTicketState = currentState
          ? {
              ...currentState,
              draft: createEmptySubmission(cartridge),
            }
          : createInitialPersistedState(cartridge);
        const res = scorm.saveDraft(nextState);
        return {
          state: nextState,
          warning: res.error,
          quarantinedRaw: null,
        };
      },
      finish: () => scorm.finish(),
      readHubSummary: (cartridge) => {
        const loaded = scorm.readTicketState(cartridge);
        return {
          attempts: loaded.state.attempts,
          bestScore: loaded.state.bestScore,
          bestPassed: loaded.state.bestPassed,
          hasDraft: hasAnyDraftInput(loaded.state.draft),
        };
      },
    };
  }

  return {
    mode: 'local',
    load: (cartridge) => loadTicketState(cartridge),
    saveDraft: (state) => saveTicketState(state),
    reportSubmission: (state) => saveTicketState(state),
    reset: (cartridge) => {
      const clearRes = clearTicketState(cartridge.id);
      return {
        state: createInitialPersistedState(cartridge),
        warning: clearRes.ok ? null : clearRes.error,
        quarantinedRaw: null,
      };
    },
    finish: () => false,
    readHubSummary: (cartridge) => {
      const loaded = loadTicketState(cartridge);
      return {
        attempts: loaded.state.attempts,
        bestScore: loaded.state.bestScore,
        bestPassed: loaded.state.bestPassed,
        hasDraft: hasAnyDraftInput(loaded.state.draft),
      };
    },
  };
}
