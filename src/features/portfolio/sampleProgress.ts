import { TICKET_CARTRIDGES } from '../../data';
import pf2Turn01Raw from '../../data/portfolio/pf-2turn-01.json';
import {
  applyAttemptOutcome,
  applyPortfolioAttemptOutcome,
} from '../../domain/evaluator';
import {
  createInitialPersistedState,
  createInitialPortfolioState,
  type PortfolioTwoTurnCartridge,
  type PortfolioTwoTurnSubmission,
  type TicketSubmission,
} from '../../domain/schema';
import { clearTicketState, saveTicketState } from '../../storage/localStore';
import { clearPortfolioState, savePortfolioState } from './portfolioStore';

export const PORTFOLIO_CAPSTONE = pf2Turn01Raw as PortfolioTwoTurnCartridge;

const SAMPLE_TICKET_SUBMISSIONS: Record<string, TicketSubmission> = {
  // Clean 100% pass
  'ticket-01': {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      configValues: { c1: 'o2', c2: 240000, c3: 'o2', c4: 'o1' },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3'] },
  },
  // Clean 100% pass
  'ticket-02': {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3'] },
    stage2: {
      configValues: { c1: 'o2', c2: 6000, c3: 136000 },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'CSM', boundaryRuleId: 'b3', selectedFactIds: ['f1', 'f2', 'f3'] },
  },
  // Capped Critical Harm fallout example (93 -> 65%)
  'ticket-03': {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4', 'd5'] },
    stage2: {
      configValues: { c1: 'o2', c2: 'o1', c3: 'o1', c4: 98000 },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b1', selectedFactIds: ['f1', 'f2', 'f3'] },
  },
  // Clean 100% pass (Batch Triage Table)
  'ticket-04': {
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
  },
  // Exact 80% clean pass
  'ticket-05': {
    stage1: { disposition: 'PH', selectedDefectIds: ['d1', 'd2', 'd3'] },
    stage2: {
      moduleType: 'batch_triage_table',
      cellSelections: {
        r1: { c1: 'o1', c2: 'k1' },
        r2: { c1: 'o2', c2: 'k2' },
        r3: { c1: 'o3', c2: 'k1' },
        r4: { c1: 'o1', c2: 'k3' },
        r5: { c1: 'o4', c2: 'k4' },
      },
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b4', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  },
  // Clean 100% pass (Form Audit Inspector)
  'ticket-06': {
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
  },
  // Capped Critical Harm fallout example (91 -> 65%)
  'ticket-07': {
    stage1: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stage2: {
      moduleType: 'form_audit_inspector',
      itemDecisions: {
        i1: { status: 'flag', reasonId: 'a1' },
        i2: { status: 'flag', reasonId: 'a1' },
        i3: { status: 'flag', reasonId: 'a1' },
        i4: { status: 'ok', reasonId: null },
        i5: { status: 'ok', reasonId: null },
        i6: { status: 'ok', reasonId: null },
      },
    },
    stage3: { recipient: 'ADV', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  },
};

// Day 1 cover-lapse cascade + perfect Day 5 recovery (96 -> 65% cap)
const SAMPLE_PORTFOLIO_SUBMISSION: PortfolioTwoTurnSubmission = {
  turn1: {
    stepA: { disposition: 'FH', selectedDefectIds: ['d1', 'd2', 'd3', 'd4'] },
    stepB: {
      configValues: { c1: 'o2', c2: 'o1', c3: 'o1' },
      sequenceOrder: ['s1', 's2', 's3', 's4'],
    },
    stepC: { recipient: 'CSM', boundaryRuleId: 'b2', selectedFactIds: ['f1', 'f2', 'f3', 'f4'] },
  },
  turn2: {
    stepA: { disposition: 'FH', selectedDefectIds: ['t2d1', 't2d2', 't2d3', 't2d7'] },
    stepB: {
      configValues: { q1: 'o1', q2: 'o1', q3: 'o1', q4: 'o1' },
    },
    stepC: {
      recipient: 'ADV',
      boundaryRuleId: 'b1',
      selectedFactIds: ['t2f1', 't2f2', 't2f3', 't2f7'],
    },
  },
};

/**
 * Seeds deterministic portfolio demo progress across ticket-01..07 and pf-2turn-01
 * in standalone localStorage only (strictly !isScorm).
 */
export function loadSampleProgress(): void {
  for (const [ticketId, sub] of Object.entries(SAMPLE_TICKET_SUBMISSIONS)) {
    const cartridge = TICKET_CARTRIDGES[ticketId];
    if (!cartridge) continue;
    const init = createInitialPersistedState(cartridge);
    const { nextState } = applyAttemptOutcome(init, cartridge, sub);
    saveTicketState(nextState);
  }

  const pfInit = createInitialPortfolioState(PORTFOLIO_CAPSTONE);
  const { nextState: pfState } = applyPortfolioAttemptOutcome(
    pfInit,
    PORTFOLIO_CAPSTONE,
    SAMPLE_PORTFOLIO_SUBMISSION,
  );
  savePortfolioState(pfState);
}

/**
 * Clears all standalone localStorage progress across ticket-01..07 and pf-2turn-01.
 */
export function clearDemoProgress(): void {
  for (const ticketId of Object.keys(TICKET_CARTRIDGES)) {
    clearTicketState(ticketId);
  }
  clearPortfolioState(PORTFOLIO_CAPSTONE.id);
}
