import {
  createInitialPersistedState,
  type PersistedTicketState,
  type TicketCartridge,
} from '../domain/schema';
import { decodeSuspendData, encodeSuspendData } from '../domain/suspendCodec';

export const STORAGE_PREFIX = 'fp_admin_wb_v1_';

export function getTicketStorageKey(ticketId: string): string {
  return `${STORAGE_PREFIX}${ticketId}`;
}

export function getQuarantineStorageKey(ticketId: string): string {
  return `${STORAGE_PREFIX}${ticketId}__quarantine`;
}

export interface LoadTicketStateResult {
  state: PersistedTicketState;
  warning: string | null;
  quarantinedRaw: string | null;
}

export interface SaveTicketStateResult {
  ok: boolean;
  error: string | null;
}

export function loadTicketState(cartridge: TicketCartridge): LoadTicketStateResult {
  const key = getTicketStorageKey(cartridge.id);
  let raw: string | null = null;

  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return {
      state: createInitialPersistedState(cartridge),
      warning: 'Browser local storage is unavailable in this session. Drafts will remain in memory only.',
      quarantinedRaw: null,
    };
  }

  if (raw === null) {
    return {
      state: createInitialPersistedState(cartridge),
      warning: null,
      quarantinedRaw: null,
    };
  }

  const decoded = decodeSuspendData(raw, cartridge);
  if (decoded.ok) {
    return {
      state: decoded.state,
      warning: null,
      quarantinedRaw: null,
    };
  }

  // Quarantine corrupted blob and reset safely
  try {
    window.localStorage.setItem(getQuarantineStorageKey(cartridge.id), raw);
    window.localStorage.removeItem(key);
  } catch {
    // Ignore secondary storage errors during quarantine cleanup
  }

  return {
    state: createInitialPersistedState(cartridge),
    warning: `Saved local draft could not be verified (${decoded.reason}) and was safely reset. A backup copy was quarantined.`,
    quarantinedRaw: raw,
  };
}

export function saveTicketState(state: PersistedTicketState): SaveTicketStateResult {
  const key = getTicketStorageKey(state.ticketId);
  const encoded = encodeSuspendData(state);

  try {
    window.localStorage.setItem(key, encoded);
    return { ok: true, error: null };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Local browser storage quota exceeded. Free space or clear saved site data to restore auto-save.'
        : 'Unable to save draft to local storage in this browser context.',
    };
  }
}

export function clearTicketState(ticketId: string): SaveTicketStateResult {
  try {
    window.localStorage.removeItem(getTicketStorageKey(ticketId));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Unable to clear local storage in this browser context.',
    };
  }
}
