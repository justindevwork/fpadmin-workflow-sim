import {
  SCHEMA_VERSION_V2,
  createInitialPortfolioState,
  getPortfolioStorageKey,
  type PersistedPortfolioState,
  type PortfolioTwoTurnCartridge,
} from '../../domain/schema';

export interface PortfolioSummary {
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  turn1Locked: boolean;
  hasDraft: boolean;
}

// In-memory fallback used if window.localStorage throws (e.g. restricted/private iframes or quota)
const memoryFallback = new Map<string, string>();

function isValidPersistedPortfolioState(
  raw: unknown,
  cartridge: PortfolioTwoTurnCartridge,
): raw is PersistedPortfolioState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.schemaVersion === SCHEMA_VERSION_V2 &&
    obj.scenarioId === cartridge.id &&
    typeof obj.attempts === 'number' &&
    typeof obj.bestPassed === 'boolean' &&
    typeof obj.turn1Locked === 'boolean' &&
    Array.isArray(obj.activeFlags) &&
    Boolean(obj.draft && typeof obj.draft === 'object')
  );
}

export function loadPortfolioState(
  cartridge: PortfolioTwoTurnCartridge,
): { state: PersistedPortfolioState; warning: string | null } {
  const key = getPortfolioStorageKey(cartridge.id);
  let raw: string | null = null;
  let usedMemoryFallback = false;

  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = memoryFallback.get(key) ?? null;
    usedMemoryFallback = true;
  }

  if (!raw) {
    return {
      state: createInitialPortfolioState(cartridge),
      warning: usedMemoryFallback
        ? 'Browser local storage is unavailable. Capstone progress will stay in memory for this session.'
        : null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedPortfolioState(parsed, cartridge)) {
      return {
        state: parsed,
        warning: usedMemoryFallback
          ? 'Browser local storage is unavailable. Capstone progress is loaded from session memory.'
          : null,
      };
    }
  } catch {
    // Fall through to quarantine reset
  }

  if (usedMemoryFallback) {
    memoryFallback.delete(key);
  } else {
    try {
      window.localStorage.setItem(`${key}__quarantine`, raw);
      window.localStorage.removeItem(key);
    } catch {
      // Ignore secondary storage errors during quarantine cleanup
    }
  }

  return {
    state: createInitialPortfolioState(cartridge),
    warning: 'Saved capstone draft could not be verified and was safely reset.',
  };
}

export function savePortfolioState(
  state: PersistedPortfolioState,
): { ok: boolean; error: string | null } {
  const key = getPortfolioStorageKey(state.scenarioId);
  const serialized = JSON.stringify(state);
  try {
    window.localStorage.setItem(key, serialized);
    memoryFallback.delete(key);
    return { ok: true, error: null };
  } catch {
    memoryFallback.set(key, serialized);
    return {
      ok: true,
      error:
        'Browser local storage is unavailable; your capstone progress is saved in memory for this session.',
    };
  }
}

export function clearPortfolioState(scenarioId: string): void {
  const key = getPortfolioStorageKey(scenarioId);
  memoryFallback.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted browser contexts
  }
}

export function readPortfolioSummary(cartridge: PortfolioTwoTurnCartridge): PortfolioSummary {
  const { state } = loadPortfolioState(cartridge);
  const t1 = state.draft.turn1;
  const hasDraft =
    t1.stepA.disposition !== null ||
    t1.stepA.selectedDefectIds.length > 0 ||
    Object.values(t1.stepB.configValues).some((v) => v !== null) ||
    t1.stepB.sequenceOrder.some((v) => v !== null) ||
    t1.stepC.recipient !== null ||
    t1.stepC.boundaryRuleId !== null ||
    t1.stepC.selectedFactIds.length > 0;

  return {
    attempts: state.attempts,
    bestScore: state.bestScore,
    bestPassed: state.bestPassed,
    turn1Locked: state.turn1Locked,
    hasDraft,
  };
}
