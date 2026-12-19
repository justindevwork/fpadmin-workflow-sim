import { SCHEMA_VERSION, type TicketCartridge } from './schema';

export const BANNED_COMPLIANCE_PATTERNS: RegExp[] = [
  /\bFee Disclosure Statement\b/i,
  /\bFDS\b/,
  /\bRITC\b/,
  /Xtools\+/i,
  /\bWealthSolver\b/i,
  /\bRisk Researcher\b/i,
];

export const BANNED_BRAND_PATTERNS: RegExp[] = [/\bVA Platinum\b/i, /\bVAP\b/];

export interface CartridgeValidationResult {
  ok: boolean;
  errors: string[];
}

function assertShortId(id: string, kind: string, errors: string[]): void {
  if (!id || id.length > 4) {
    errors.push(`${kind} ID "${id}" must be 1..4 chars.`);
  }
}

/**
 * Validates frozen Phase 1/2 cartridge invariants, Stage 2 point totals,
 * short IDs, shuffled sequence display order, evidence anchors, and banned terms.
 */
export function validateTicketCartridge(cartridge: TicketCartridge): CartridgeValidationResult {
  const errors: string[] = [];

  if (cartridge.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${SCHEMA_VERSION}, got ${String(cartridge.schemaVersion)}.`);
  }
  if (cartridge.passThreshold !== 80) {
    errors.push(`passThreshold must be 80, got ${String(cartridge.passThreshold)}.`);
  }
  if (cartridge.criticalHarmCap !== 65) {
    errors.push(`criticalHarmCap must be 65, got ${String(cartridge.criticalHarmCap)}.`);
  }

  const { stage1, stage2, stage3 } = cartridge.stages;

  // Stage 1 checks
  const dispositionCodes = new Set(stage1.dispositionOptions.map((o) => o.code));
  if (!dispositionCodes.has(stage1.correctDisposition)) {
    errors.push(`correctDisposition "${stage1.correctDisposition}" not found in dispositionOptions.`);
  }
  const defectIds = new Set<string>();
  let trueBlockerCount = 0;
  for (const defect of stage1.defects) {
    assertShortId(defect.id, 'Defect', errors);
    if (defectIds.has(defect.id)) {
      errors.push(`Duplicate defect ID "${defect.id}".`);
    }
    defectIds.add(defect.id);
    if (defect.isTrueBlocker) trueBlockerCount += 1;
    if (!/^Tab [123]: /.test(defect.evidenceAnchor)) {
      errors.push(`Defect "${defect.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }
  }
  if (trueBlockerCount < 1) {
    errors.push('Stage 1 must have at least one true blocker defect.');
  }

  // Stage 2 checks
  const configSum = stage2.configFields.reduce((sum, field) => sum + field.points, 0);
  if (configSum !== 25) {
    errors.push(`Stage 2 configFields points must sum to 25, got ${configSum}.`);
  }
  const configFieldMap = new Map(stage2.configFields.map((f) => [f.id, f]));
  for (const field of stage2.configFields) {
    assertShortId(field.id, 'Config field', errors);
    if (!/^Tab [123]: /.test(field.evidenceAnchor)) {
      errors.push(`Config field "${field.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }
    if (field.controlType !== 'number') {
      const optionIds = new Set<string>();
      for (const opt of field.options) {
        assertShortId(opt.id, `Option (${field.id})`, errors);
        if (optionIds.has(opt.id)) {
          errors.push(`Duplicate option ID "${opt.id}" in field "${field.id}".`);
        }
        optionIds.add(opt.id);
      }
      if (!optionIds.has(field.correctOptionId)) {
        errors.push(`Field "${field.id}" correctOptionId "${field.correctOptionId}" missing from options.`);
      }
    }
  }

  const displayOrder = stage2.sequenceSteps.map((s) => s.id);
  const correctOrder = stage2.correctSequenceOrder;
  for (const stepId of displayOrder) {
    assertShortId(stepId, 'Sequence step', errors);
  }
  const displaySet = new Set(displayOrder);
  const correctSet = new Set(correctOrder);
  if (displayOrder.length !== 4 || displaySet.size !== 4) {
    errors.push('Stage 2 sequenceSteps must contain 4 unique step IDs.');
  }
  if (correctOrder.length !== 4 || correctSet.size !== 4) {
    errors.push('Stage 2 correctSequenceOrder must contain 4 unique step IDs.');
  }
  for (const stepId of correctSet) {
    if (!displaySet.has(stepId)) {
      errors.push(`correctSequenceOrder references unknown step "${stepId}".`);
    }
  }
  if (displayOrder.join(',') === correctOrder.join(',')) {
    errors.push('Stage 2 sequenceSteps display order must not match correctSequenceOrder (anti-spoiler rule).');
  }

  // Stage 3 checks
  const recipientCodes = new Set(stage3.recipientOptions.map((r) => r.code));
  if (!recipientCodes.has(stage3.correctRecipient)) {
    errors.push(`correctRecipient "${stage3.correctRecipient}" missing from recipientOptions.`);
  }
  const boundaryIds = new Set<string>();
  for (const rule of stage3.boundaryRules) {
    assertShortId(rule.id, 'Boundary rule', errors);
    if (boundaryIds.has(rule.id)) {
      errors.push(`Duplicate boundary rule ID "${rule.id}".`);
    }
    boundaryIds.add(rule.id);
  }
  if (!boundaryIds.has(stage3.correctBoundaryRuleId)) {
    errors.push(`correctBoundaryRuleId "${stage3.correctBoundaryRuleId}" missing from boundaryRules.`);
  }
  const factIds = new Set<string>();
  let mandatoryFactCount = 0;
  for (const fact of stage3.factPoints) {
    assertShortId(fact.id, 'Fact point', errors);
    if (factIds.has(fact.id)) {
      errors.push(`Duplicate fact ID "${fact.id}".`);
    }
    factIds.add(fact.id);
    if (fact.isMandatory) mandatoryFactCount += 1;
  }
  if (mandatoryFactCount < 1) {
    errors.push('Stage 3 must have at least one mandatory fact point.');
  }

  // Critical harm rule reference integrity
  const chIds = new Set<string>();
  for (const rule of cartridge.criticalHarmRules) {
    assertShortId(rule.id, 'Critical harm rule', errors);
    if (chIds.has(rule.id)) {
      errors.push(`Duplicate critical harm ID "${rule.id}".`);
    }
    chIds.add(rule.id);

    switch (rule.triggerType) {
      case 'stage1_disposition':
        if (!dispositionCodes.has(rule.disposition)) {
          errors.push(`Rule "${rule.id}" references unknown disposition "${rule.disposition}".`);
        }
        break;
      case 'stage1_missed_defect':
        if (!defectIds.has(rule.defectId)) {
          errors.push(`Rule "${rule.id}" references unknown defect "${rule.defectId}".`);
        }
        break;
      case 'stage2_option': {
        const field = configFieldMap.get(rule.fieldId);
        if (!field || field.controlType === 'number') {
          errors.push(`Rule "${rule.id}" references non-option field "${rule.fieldId}".`);
        } else if (!field.options.some((o) => o.id === rule.optionId)) {
          errors.push(`Rule "${rule.id}" references unknown option "${rule.optionId}" on "${rule.fieldId}".`);
        }
        break;
      }
      case 'stage2_number_bound': {
        const field = configFieldMap.get(rule.fieldId);
        if (!field || field.controlType !== 'number') {
          errors.push(`Rule "${rule.id}" references non-numeric field "${rule.fieldId}".`);
        }
        if (rule.whenFieldEquals) {
          const condField = configFieldMap.get(rule.whenFieldEquals.fieldId);
          if (
            !condField ||
            condField.controlType === 'number' ||
            !condField.options.some((o) => o.id === rule.whenFieldEquals?.optionId)
          ) {
            errors.push(`Rule "${rule.id}" has invalid whenFieldEquals reference.`);
          }
        }
        break;
      }
      case 'stage2_sequence_precedence':
        if (!displaySet.has(rule.mustPrecedeStepId) || !displaySet.has(rule.mustFollowStepId)) {
          errors.push(`Rule "${rule.id}" references unknown sequence step ID.`);
        }
        break;
      case 'stage3_recipient':
        if (!recipientCodes.has(rule.recipient)) {
          errors.push(`Rule "${rule.id}" references unknown recipient "${rule.recipient}".`);
        }
        break;
      case 'stage3_fact_selected':
        if (!factIds.has(rule.factId)) {
          errors.push(`Rule "${rule.id}" references unknown fact "${rule.factId}".`);
        }
        break;
    }
  }

  // Banned compliance & brand linter
  const serialized = JSON.stringify(cartridge);
  for (const pattern of BANNED_COMPLIANCE_PATTERNS) {
    if (pattern.test(serialized)) {
      errors.push(`Found banned compliance token matching ${pattern}.`);
    }
  }
  for (const pattern of BANNED_BRAND_PATTERNS) {
    if (pattern.test(serialized)) {
      errors.push(`Found banned brand token matching ${pattern}.`);
    }
  }

  return { ok: errors.length === 0, errors };
}
