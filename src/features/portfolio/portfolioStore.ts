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
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return { state: createInitialPortfolioState(cartridge), warning: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidPersistedPortfolioState(parsed, cartridge)) {
      return { state: parsed, warning: null };
    }
    window.localStorage.setItem(`${key}__quarantine`, raw);
    window.localStorage.removeItem(key);
    return {
      state: createInitialPortfolioState(cartridge),
      warning: 'Saved capstone draft could not be verified and was safely reset.',
    };
  } catch {
    return {
      state: createInitialPortfolioState(cartridge),
      warning: null,
    };
  }
}

export function savePortfolioState(
  state: PersistedPortfolioState,
): { ok: boolean; error: string | null } {
  const key = getPortfolioStorageKey(state.scenarioId);
  try {
    window.localStorage.setItem(key, JSON.stringify(state));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Unable to save capstone progress to local browser storage.',
    };
  }
}

export function clearPortfolioState(scenarioId: string): void {
  try {
    window.localStorage.removeItem(getPortfolioStorageKey(scenarioId));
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
