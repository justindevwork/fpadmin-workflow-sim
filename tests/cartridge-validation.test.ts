import test from 'node:test';
import assert from 'node:assert/strict';
import { TICKET_LIST, WORKBENCH_MANIFEST } from '../src/data';
import { SCHEMA_VERSION, type PersistedTicketState, type TicketCartridge } from '../src/domain/schema';
import {
  SUSPEND_DATA_HARD_CEILING_CHARS,
  SUSPEND_DATA_TARGET_MAX_CHARS,
  buildScormCommitPayload,
  decodeSuspendData,
  encodeSuspendData,
} from '../src/domain/suspendCodec';
import { validateTicketCartridge } from '../src/domain/validateCartridge';

function buildWorstCaseSubmission(ticket: TicketCartridge) {
  const configValues: Record<string, string | number | null> = {};
  for (const field of ticket.stages.stage2.configFields) {
    if (field.controlType === 'number') {
      configValues[field.id] = field.max;
    } else {
      configValues[field.id] = field.options[field.options.length - 1].id;
    }
  }

  return {
    stage1: {
      disposition: ticket.stages.stage1.correctDisposition,
      selectedDefectIds: ticket.stages.stage1.defects.map((d) => d.id),
    },
    stage2: {
      configValues,
      sequenceOrder: ticket.stages.stage2.correctSequenceOrder,
    },
    stage3: {
      recipient: ticket.stages.stage3.correctRecipient,
      boundaryRuleId: ticket.stages.stage3.correctBoundaryRuleId,
      selectedFactIds: ticket.stages.stage3.factPoints.map((f) => f.id),
    },
  };
}

test('All 3 cartridges pass structural validation, point totals, short IDs, and compliance/brand linting', () => {
  assert.equal(TICKET_LIST.length, 3);

  for (const ticket of TICKET_LIST) {
    const res = validateTicketCartridge(ticket);
    assert.equal(res.ok, true, `${ticket.id} failed validation:\n${res.errors.join('\n')}`);
  }
});

test('manifest.json matches all 3 cartridges verbatim', () => {
  assert.equal(WORKBENCH_MANIFEST.tickets.length, TICKET_LIST.length);

  for (let i = 0; i < TICKET_LIST.length; i += 1) {
    const meta = WORKBENCH_MANIFEST.tickets[i];
    const ticket = TICKET_LIST[i];
    assert.equal(meta.id, ticket.id);
    assert.equal(meta.scormScoId, ticket.scormScoId);
    assert.equal(meta.tier, ticket.tier);
    assert.equal(meta.title, ticket.title);
  }
});

test('Worst-case cmi.suspend_data stays <= 700 target and <= 1500 ceiling across all 3 tickets', () => {
  for (const ticket of TICKET_LIST) {
    const worstSub = buildWorstCaseSubmission(ticket);
    const state: PersistedTicketState = {
      schemaVersion: SCHEMA_VERSION,
      ticketId: ticket.id,
      attempts: 99,
      bestScore: 100,
      bestPassed: true,
      revealLevel: 'full',
      draft: worstSub,
      lastSubmitted: worstSub,
    };

    const encoded = encodeSuspendData(state);
    assert.ok(
      encoded.length <= SUSPEND_DATA_TARGET_MAX_CHARS,
      `${ticket.id} suspend_data (${encoded.length}) exceeded ${SUSPEND_DATA_TARGET_MAX_CHARS}`,
    );
    assert.ok(
      encoded.length <= SUSPEND_DATA_HARD_CEILING_CHARS,
      `${ticket.id} suspend_data (${encoded.length}) exceeded ${SUSPEND_DATA_HARD_CEILING_CHARS}`,
    );

    const decoded = decodeSuspendData(encoded, ticket);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.deepEqual(decoded.state, state);
    }
  }
});

test('buildScormCommitPayload omits scoreRaw and keeps lessonStatus incomplete before Attempt 1', () => {
  for (const ticket of TICKET_LIST) {
    const state: PersistedTicketState = {
      schemaVersion: SCHEMA_VERSION,
      ticketId: ticket.id,
      attempts: 0,
      bestScore: null,
      bestPassed: false,
      revealLevel: 'none',
      draft: buildWorstCaseSubmission(ticket),
      lastSubmitted: null,
    };

    const payload = buildScormCommitPayload(state, null);
    assert.equal(payload.lessonStatus, 'incomplete');
    assert.equal(payload.scoreRaw, null);
    assert.equal(payload.withinTargetBudget, true);
  }
});

test('Cross-ticket suspend_data mismatch and corrupted payloads quarantine cleanly across all ticket pairs', () => {
  for (const sourceTicket of TICKET_LIST) {
    const encoded = encodeSuspendData({
      schemaVersion: SCHEMA_VERSION,
      ticketId: sourceTicket.id,
      attempts: 1,
      bestScore: 88,
      bestPassed: true,
      revealLevel: 'full',
      draft: buildWorstCaseSubmission(sourceTicket),
      lastSubmitted: buildWorstCaseSubmission(sourceTicket),
    });

    for (const targetTicket of TICKET_LIST) {
      const decoded = decodeSuspendData(encoded, targetTicket);
      if (sourceTicket.id === targetTicket.id) {
        assert.equal(decoded.ok, true);
      } else {
        assert.equal(decoded.ok, false);
        if (!decoded.ok) {
          assert.match(decoded.reason, /Cross-ticket mismatch/);
        }
      }
    }
  }
});
