import {
  SCHEMA_VERSION_V1,
  SCHEMA_VERSION_V2,
  SUPPORTED_SCHEMA_VERSIONS,
  isBatchTriageSpec,
  isConfigAndSequenceSpec,
  isFormAuditSpec,
  resolveStage2ModuleType,
  type CriticalHarmRule,
  type DualLabel,
  type PersistedTicketState,
  type PortfolioTwoTurnCartridge,
  type Stage2BatchTriageSpec,
  type Stage2ConfigAndSequenceSpec,
  type Stage2FormAuditSpec,
  type Stage2Spec,
  type TicketCartridge,
  type TicketSubmission,
} from './schema';
import { SUSPEND_DATA_TARGET_MAX_CHARS, encodeSuspendData } from './suspendCodec';

export const BANNED_COMPLIANCE_PATTERNS: RegExp[] = [
  /\bFee Disclosure Statement\b/i,
  /\bFDS\b/,
  /\bRITC\b/,
  /Xtools\+/i,
  /\bWealthSolver\b/i,
  /\bRisk Researcher\b/i,
  /\bDuty of Disclosure\b/i,
];

export const BANNED_BRAND_PATTERNS: RegExp[] = [/\bVA Platinum\b/i, /\bVAP\b/];

export const LEAKED_INTERNAL_JARGON_PATTERNS: RegExp[] = [
  /\bisTrueBlocker\b/i,
  /\bclean decoy\b/i,
  /\bdisposition\b/i,
  /\bpost-clearance\b/i,
];

const INTERNAL_KEY_REGEX = /^[a-z0-9_]+$/;
const RESERVED_FORM_AUDIT_REASON_ID = /^(ok|f)$/i;

export interface CartridgeValidationResult {
  ok: boolean;
  errors: string[];
}

function assertShortId(id: string, kind: string, errors: string[]): void {
  if (!id || id.length > 4) {
    errors.push(`${kind} ID "${id}" must be 1..4 chars.`);
  }
}

function assertDualLabel(label: DualLabel, context: string, errors: string[]): void {
  if (!label.internalKey || !INTERNAL_KEY_REGEX.test(label.internalKey)) {
    errors.push(
      `${context} internalKey "${String(label.internalKey)}" must match /^[a-z0-9_]+$/.`,
    );
  }
  if (!label.learnerLabel || label.learnerLabel.trim().length === 0) {
    errors.push(`${context} learnerLabel must be non-empty.`);
    return;
  }
  if (label.learnerLabel === label.internalKey) {
    errors.push(`${context} learnerLabel must not equal internalKey "${label.internalKey}".`);
  }
  for (const pattern of LEAKED_INTERNAL_JARGON_PATTERNS) {
    if (pattern.test(label.learnerLabel)) {
      errors.push(
        `${context} learnerLabel leaks internal jargon matching ${pattern}: "${label.learnerLabel}".`,
      );
    }
  }
}

function checkBannedTokens(serialized: string, errors: string[]): void {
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
}

function validateConfigAndSequenceStage(
  stage2: Stage2ConfigAndSequenceSpec,
  expectedConfigSum: number,
  errors: string[],
): {
  configFieldMap: Map<string, Stage2ConfigAndSequenceSpec['configFields'][number]>;
  stepIdSet: Set<string>;
} {
  const configSum = stage2.configFields.reduce((sum, field) => sum + field.points, 0);
  if (configSum !== expectedConfigSum) {
    errors.push(
      `Stage 2 configFields points must sum to ${expectedConfigSum}, got ${configSum}.`,
    );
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
        errors.push(
          `Field "${field.id}" correctOptionId "${field.correctOptionId}" missing from options.`,
        );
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
    errors.push(
      'Stage 2 sequenceSteps display order must not match correctSequenceOrder (anti-spoiler rule).',
    );
  }

  return { configFieldMap, stepIdSet: displaySet };
}

function validateBatchTriageStage(
  stage2: Stage2BatchTriageSpec,
  errors: string[],
): {
  colOptionSets: Map<string, Set<string>>;
  rowIdSet: Set<string>;
} {
  const colOptionSets = new Map<string, Set<string>>();
  const rowIdSet = new Set<string>();

  if (!Array.isArray(stage2.columns) || stage2.columns.length !== 2) {
    errors.push('Stage 2 batch_triage_table must define strictly 2 columns.');
    return { colOptionSets, rowIdSet };
  }

  if (!Array.isArray(stage2.rows) || stage2.rows.length < 4 || stage2.rows.length > 6) {
    errors.push(
      `Stage 2 batch_triage_table must define 4..6 rows, got ${stage2.rows?.length ?? 0}.`,
    );
  }

  const colIds = new Set<string>();
  for (const col of stage2.columns) {
    assertShortId(col.id, 'Triage column', errors);
    if (colIds.has(col.id)) {
      errors.push(`Duplicate triage column ID "${col.id}".`);
    }
    colIds.add(col.id);
    assertDualLabel(col, `Triage column "${col.id}"`, errors);

    const optIds = new Set<string>();
    for (const opt of col.options) {
      assertShortId(opt.id, `Triage option (${col.id})`, errors);
      if (optIds.has(opt.id)) {
        errors.push(`Duplicate triage option ID "${opt.id}" in column "${col.id}".`);
      }
      optIds.add(opt.id);
      assertDualLabel(opt, `Triage option "${col.id}.${opt.id}"`, errors);
    }
    if (optIds.size < 2) {
      errors.push(`Triage column "${col.id}" must have at least 2 options.`);
    }
    colOptionSets.set(col.id, optIds);
  }

  let totalPoints = 0;
  for (const row of stage2.rows) {
    assertShortId(row.id, 'Triage row', errors);
    if (rowIdSet.has(row.id)) {
      errors.push(`Duplicate triage row ID "${row.id}".`);
    }
    rowIdSet.add(row.id);
    assertDualLabel(row, `Triage row "${row.id}"`, errors);

    if (!/^Tab [123]: /.test(row.evidenceAnchor)) {
      errors.push(`Triage row "${row.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }

    for (const col of stage2.columns) {
      const validOpts = colOptionSets.get(col.id);
      const correctOpt = row.correctOptionByCol[col.id];
      if (!validOpts || typeof correctOpt !== 'string' || !validOpts.has(correctOpt)) {
        errors.push(
          `Triage row "${row.id}" correctOptionByCol["${col.id}"] = "${String(correctOpt)}" is invalid.`,
        );
      }
      const pts = row.pointsByCol[col.id];
      if (typeof pts !== 'number' || !Number.isInteger(pts) || pts <= 0) {
        errors.push(
          `Triage row "${row.id}" pointsByCol["${col.id}"] must be a positive integer, got ${String(pts)}.`,
        );
      } else {
        totalPoints += pts;
      }
    }
  }

  if (totalPoints !== 45) {
    errors.push(`Stage 2 batch_triage_table pointsByCol must sum to 45, got ${totalPoints}.`);
  }

  return { colOptionSets, rowIdSet };
}

function validateFormAuditStage(
  stage2: Stage2FormAuditSpec,
  errors: string[],
): {
  itemMap: Map<string, Stage2FormAuditSpec['items'][number]>;
} {
  const itemMap = new Map<string, Stage2FormAuditSpec['items'][number]>();

  if (!Array.isArray(stage2.items) || stage2.items.length < 5 || stage2.items.length > 7) {
    errors.push(
      `Stage 2 form_audit_inspector must define 5..7 items, got ${stage2.items?.length ?? 0}.`,
    );
  }

  let defectCount = 0;
  let cleanCount = 0;
  let totalPoints = 0;

  for (const item of stage2.items) {
    assertShortId(item.id, 'Form audit item', errors);
    if (itemMap.has(item.id)) {
      errors.push(`Duplicate form audit item ID "${item.id}".`);
    }
    itemMap.set(item.id, item);
    assertDualLabel(item, `Form audit item "${item.id}"`, errors);

    if (!/^Tab [123]: /.test(item.evidenceAnchor)) {
      errors.push(`Form audit item "${item.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }

    // Anti-spoiler parity: EVERY item (including clean decoys) MUST have >= 3 reasonOptions
    if (!Array.isArray(item.reasonOptions) || item.reasonOptions.length < 3) {
      errors.push(
        `Form audit item "${item.id}" must carry at least 3 reasonOptions (anti-spoiler parity), got ${item.reasonOptions?.length ?? 0}.`,
      );
    }

    const reasonIds = new Set<string>();
    for (const reason of item.reasonOptions ?? []) {
      assertShortId(reason.id, `Form audit reason (${item.id})`, errors);
      if (RESERVED_FORM_AUDIT_REASON_ID.test(reason.id)) {
        errors.push(
          `Form audit item "${item.id}" uses reserved reason ID "${reason.id}" ("ok" and "f" are reserved codec tokens).`,
        );
      }
      if (reasonIds.has(reason.id)) {
        errors.push(`Duplicate reason ID "${reason.id}" in form audit item "${item.id}".`);
      }
      reasonIds.add(reason.id);
      assertDualLabel(reason, `Form audit reason "${item.id}.${reason.id}"`, errors);
    }

    if (item.isDefect) {
      defectCount += 1;
      if (!reasonIds.has(item.correctReasonId)) {
        errors.push(
          `Form audit defect item "${item.id}" correctReasonId "${item.correctReasonId}" missing from reasonOptions.`,
        );
      }
      if (!Number.isInteger(item.detectPoints) || item.detectPoints <= 0) {
        errors.push(`Form audit defect item "${item.id}" detectPoints must be a positive integer.`);
      } else {
        totalPoints += item.detectPoints;
      }
      if (!Number.isInteger(item.reasonPoints) || item.reasonPoints <= 0) {
        errors.push(`Form audit defect item "${item.id}" reasonPoints must be a positive integer.`);
      } else {
        totalPoints += item.reasonPoints;
      }
    } else {
      cleanCount += 1;
      if (!Number.isInteger(item.cleanPassPoints) || item.cleanPassPoints <= 0) {
        errors.push(
          `Form audit clean item "${item.id}" cleanPassPoints must be a positive integer.`,
        );
      } else {
        totalPoints += item.cleanPassPoints;
      }
    }
  }

  if (defectCount < 1) {
    errors.push('Stage 2 form_audit_inspector must include at least 1 defect item.');
  }
  if (cleanCount < 1) {
    errors.push('Stage 2 form_audit_inspector must include at least 1 clean item.');
  }
  if (totalPoints !== 45) {
    errors.push(`Stage 2 form_audit_inspector points must sum to 45, got ${totalPoints}.`);
  }

  return { itemMap };
}

function validateCriticalHarmRule(
  rule: CriticalHarmRule,
  ctx: {
    schemaVersion: 1 | 2;
    dispositionCodes: Set<string>;
    defectIds: Set<string>;
    recipientCodes: Set<string>;
    factIds: Set<string>;
    stage2: Stage2Spec | 'config_only';
    configFieldMap: Map<string, Stage2ConfigAndSequenceSpec['configFields'][number]>;
    stepIdSet: Set<string>;
    colOptionSets: Map<string, Set<string>>;
    rowIdSet: Set<string>;
    itemMap: Map<string, Stage2FormAuditSpec['items'][number]>;
  },
  errors: string[],
): void {
  const moduleType =
    ctx.stage2 === 'config_only' ? 'config_and_sequence' : resolveStage2ModuleType(ctx.stage2);

  if (ctx.schemaVersion === SCHEMA_VERSION_V2) {
    if (!rule.learnerRiskHeading || rule.learnerRiskHeading.trim().length === 0) {
      errors.push(`Rule "${rule.id}" (schemaVersion: 2) must define learnerRiskHeading.`);
    }
  }

  switch (rule.triggerType) {
    case 'stage1_disposition':
      if (!ctx.dispositionCodes.has(rule.disposition)) {
        errors.push(`Rule "${rule.id}" references unknown disposition "${rule.disposition}".`);
      }
      break;
    case 'stage1_missed_defect':
      if (!ctx.defectIds.has(rule.defectId)) {
        errors.push(`Rule "${rule.id}" references unknown defect "${rule.defectId}".`);
      }
      break;
    case 'stage2_option': {
      if (moduleType !== 'config_and_sequence') {
        errors.push(
          `Rule "${rule.id}" uses stage2_option on incompatible Stage 2 module "${moduleType}".`,
        );
        break;
      }
      const field = ctx.configFieldMap.get(rule.fieldId);
      if (!field || field.controlType === 'number') {
        errors.push(`Rule "${rule.id}" references non-option field "${rule.fieldId}".`);
      } else if (!field.options.some((o) => o.id === rule.optionId)) {
        errors.push(
          `Rule "${rule.id}" references unknown option "${rule.optionId}" on "${rule.fieldId}".`,
        );
      }
      break;
    }
    case 'stage2_number_bound': {
      if (moduleType !== 'config_and_sequence') {
        errors.push(
          `Rule "${rule.id}" uses stage2_number_bound on incompatible Stage 2 module "${moduleType}".`,
        );
        break;
      }
      const field = ctx.configFieldMap.get(rule.fieldId);
      if (!field || field.controlType !== 'number') {
        errors.push(`Rule "${rule.id}" references non-numeric field "${rule.fieldId}".`);
      }
      if (rule.whenFieldEquals) {
        const condField = ctx.configFieldMap.get(rule.whenFieldEquals.fieldId);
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
      if (moduleType !== 'config_and_sequence') {
        errors.push(
          `Rule "${rule.id}" uses stage2_sequence_precedence on incompatible Stage 2 module "${moduleType}".`,
        );
        break;
      }
      if (
        !ctx.stepIdSet.has(rule.mustPrecedeStepId) ||
        !ctx.stepIdSet.has(rule.mustFollowStepId)
      ) {
        errors.push(`Rule "${rule.id}" references unknown sequence step ID.`);
      }
      break;
    case 'stage2_triage_cell': {
      if (moduleType !== 'batch_triage_table') {
        errors.push(
          `Rule "${rule.id}" uses stage2_triage_cell on incompatible Stage 2 module "${moduleType}".`,
        );
        break;
      }
      if (!ctx.rowIdSet.has(rule.rowId)) {
        errors.push(`Rule "${rule.id}" references unknown triage row "${rule.rowId}".`);
      }
      const colOpts = ctx.colOptionSets.get(rule.colId);
      if (!colOpts) {
        errors.push(`Rule "${rule.id}" references unknown triage column "${rule.colId}".`);
      } else if (!colOpts.has(rule.optionId)) {
        errors.push(
          `Rule "${rule.id}" references unknown triage option "${rule.optionId}" on column "${rule.colId}".`,
        );
      }
      break;
    }
    case 'stage2_audit_item': {
      if (moduleType !== 'form_audit_inspector') {
        errors.push(
          `Rule "${rule.id}" uses stage2_audit_item on incompatible Stage 2 module "${moduleType}".`,
        );
        break;
      }
      const item = ctx.itemMap.get(rule.itemId);
      if (!item) {
        errors.push(`Rule "${rule.id}" references unknown form audit item "${rule.itemId}".`);
        break;
      }
      if (rule.triggerCondition === 'wrong_or_missed_reason') {
        if (!rule.requiredReasonId || !item.reasonOptions.some((r) => r.id === rule.requiredReasonId)) {
          errors.push(
            `Rule "${rule.id}" requires valid requiredReasonId for item "${rule.itemId}".`,
          );
        }
      }
      break;
    }
    case 'stage3_recipient':
      if (!ctx.recipientCodes.has(rule.recipient)) {
        errors.push(`Rule "${rule.id}" references unknown recipient "${rule.recipient}".`);
      }
      break;
    case 'stage3_fact_selected':
      if (!ctx.factIds.has(rule.factId)) {
        errors.push(`Rule "${rule.id}" references unknown fact "${rule.factId}".`);
      }
      break;
  }
}

function buildSaturatedSubmission(cartridge: TicketCartridge): TicketSubmission {
  const s2 = cartridge.stages.stage2;
  let stage2: TicketSubmission['stage2'];

  if (isConfigAndSequenceSpec(s2)) {
    const configValues: Record<string, string | number | null> = {};
    for (const field of s2.configFields) {
      if (field.controlType === 'number') {
        configValues[field.id] = field.max;
      } else {
        configValues[field.id] = field.options[field.options.length - 1]?.id ?? null;
      }
    }
    stage2 =
      cartridge.schemaVersion === SCHEMA_VERSION_V1
        ? { configValues, sequenceOrder: s2.correctSequenceOrder }
        : {
            moduleType: 'config_and_sequence',
            configValues,
            sequenceOrder: s2.correctSequenceOrder,
          };
  } else if (isBatchTriageSpec(s2)) {
    const [col0, col1] = s2.columns;
    const cellSelections: Record<string, Record<string, string | null>> = {};
    for (const row of s2.rows) {
      cellSelections[row.id] = {
        [col0.id]: col0.options[col0.options.length - 1]?.id ?? null,
        [col1.id]: col1.options[col1.options.length - 1]?.id ?? null,
      };
    }
    stage2 = { moduleType: 'batch_triage_table', cellSelections };
  } else {
    const itemDecisions: Record<string, { status: 'ok' | 'flag' | null; reasonId: string | null }> =
      {};
    for (const item of s2.items) {
      const longestReason = item.reasonOptions.reduce(
        (acc, r) => (r.id.length >= acc.length ? r.id : acc),
        item.reasonOptions[0]?.id ?? 'a1',
      );
      itemDecisions[item.id] = { status: 'flag', reasonId: longestReason };
    }
    stage2 = { moduleType: 'form_audit_inspector', itemDecisions };
  }

  return {
    stage1: {
      disposition: cartridge.stages.stage1.correctDisposition,
      selectedDefectIds: cartridge.stages.stage1.defects.map((d) => d.id),
    },
    stage2,
    stage3: {
      recipient: cartridge.stages.stage3.correctRecipient,
      boundaryRuleId: cartridge.stages.stage3.correctBoundaryRuleId,
      selectedFactIds: cartridge.stages.stage3.factPoints.map((f) => f.id),
    },
  };
}

/**
 * Validates v1 and v2 Moodle ticket cartridges: schema compatibility,
 * polymorphic Stage 2 point totals (45 pts), Dual-Label separation, anti-spoiler
 * rules, short IDs, evidence anchors, banned compliance/brand tokens, and
 * automated worst-case cmi.suspend_data <= 700-char budget check.
 */
export function validateTicketCartridge(cartridge: TicketCartridge): CartridgeValidationResult {
  const errors: string[] = [];

  if (
    !SUPPORTED_SCHEMA_VERSIONS.includes(cartridge.schemaVersion as (typeof SUPPORTED_SCHEMA_VERSIONS)[number])
  ) {
    errors.push(
      `schemaVersion must be 1 or 2, got ${String(cartridge.schemaVersion)}.`,
    );
  }
  if (cartridge.passThreshold !== 80) {
    errors.push(`passThreshold must be 80, got ${String(cartridge.passThreshold)}.`);
  }
  if (cartridge.criticalHarmCap !== 65) {
    errors.push(`criticalHarmCap must be 65, got ${String(cartridge.criticalHarmCap)}.`);
  }

  const { stage1, stage2, stage3 } = cartridge.stages;
  const moduleType = resolveStage2ModuleType(stage2);

  if (cartridge.schemaVersion === SCHEMA_VERSION_V1 && moduleType !== 'config_and_sequence') {
    errors.push(
      `Stage 2 moduleType "${moduleType}" requires schemaVersion: 2 (got schemaVersion: 1).`,
    );
  }

  // Stage 1 checks
  const dispositionCodes = new Set(stage1.dispositionOptions.map((o) => o.code));
  if (!dispositionCodes.has(stage1.correctDisposition)) {
    errors.push(
      `correctDisposition "${stage1.correctDisposition}" not found in dispositionOptions.`,
    );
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
    if (defect.internalKey !== undefined || defect.learnerLabel !== undefined) {
      assertDualLabel(
        {
          internalKey: defect.internalKey ?? '',
          learnerLabel: defect.learnerLabel ?? defect.label,
        },
        `Defect "${defect.id}"`,
        errors,
      );
    }
  }
  if (trueBlockerCount < 1) {
    errors.push('Stage 1 must have at least one true blocker defect.');
  }

  // Stage 2 checks (polymorphic)
  let configFieldMap = new Map<string, Stage2ConfigAndSequenceSpec['configFields'][number]>();
  let stepIdSet = new Set<string>();
  let colOptionSets = new Map<string, Set<string>>();
  let rowIdSet = new Set<string>();
  let itemMap = new Map<string, Stage2FormAuditSpec['items'][number]>();

  if (isConfigAndSequenceSpec(stage2)) {
    const res = validateConfigAndSequenceStage(stage2, 25, errors);
    configFieldMap = res.configFieldMap;
    stepIdSet = res.stepIdSet;
  } else if (isBatchTriageSpec(stage2)) {
    const res = validateBatchTriageStage(stage2, errors);
    colOptionSets = res.colOptionSets;
    rowIdSet = res.rowIdSet;
  } else {
    const res = validateFormAuditStage(stage2, errors);
    itemMap = res.itemMap;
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
    errors.push(
      `correctBoundaryRuleId "${stage3.correctBoundaryRuleId}" missing from boundaryRules.`,
    );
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
    validateCriticalHarmRule(
      rule,
      {
        schemaVersion: cartridge.schemaVersion,
        dispositionCodes,
        defectIds,
        recipientCodes,
        factIds,
        stage2,
        configFieldMap,
        stepIdSet,
        colOptionSets,
        rowIdSet,
        itemMap,
      },
      errors,
    );
  }

  // Banned compliance & brand linter
  checkBannedTokens(JSON.stringify(cartridge), errors);

  // Automated worst-case suspend_data <= 700-char budget gate
  if (errors.length === 0) {
    const saturatedSub = buildSaturatedSubmission(cartridge);
    const saturatedState: PersistedTicketState = {
      schemaVersion: cartridge.schemaVersion,
      ticketId: cartridge.id,
      attempts: 99,
      bestScore: 100,
      bestPassed: true,
      revealLevel: 'full',
      draft: saturatedSub,
      lastSubmitted: saturatedSub,
    };
    const encoded = encodeSuspendData(saturatedState, cartridge);
    if (encoded.length > SUSPEND_DATA_TARGET_MAX_CHARS) {
      errors.push(
        `Worst-case cmi.suspend_data length (${encoded.length}) exceeded ${SUSPEND_DATA_TARGET_MAX_CHARS}-char target budget.`,
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Validates Tier 2 Portfolio-Exclusive 2-Turn cartridges (pf-2turn-01).
 */
export function validatePortfolioTwoTurnCartridge(
  cartridge: PortfolioTwoTurnCartridge,
): CartridgeValidationResult {
  const errors: string[] = [];

  if (cartridge.schemaVersion !== SCHEMA_VERSION_V2) {
    errors.push(`Portfolio schemaVersion must be 2, got ${String(cartridge.schemaVersion)}.`);
  }
  if (cartridge.tier2Only !== true) {
    errors.push('Portfolio cartridge must declare tier2Only: true.');
  }
  if (cartridge.passThreshold !== 80) {
    errors.push(`passThreshold must be 80, got ${String(cartridge.passThreshold)}.`);
  }
  if (cartridge.criticalHarmCap !== 65) {
    errors.push(`criticalHarmCap must be 65, got ${String(cartridge.criticalHarmCap)}.`);
  }

  // Turn 1 validation (15 + 20 + 15 = 50 pts)
  const t1A = cartridge.turn1.stepA;
  const t1DispCodes = new Set(t1A.dispositionOptions.map((o) => o.code));
  if (!t1DispCodes.has(t1A.correctDisposition)) {
    errors.push(`Turn 1 correctDisposition "${t1A.correctDisposition}" not found.`);
  }
  const t1DefIds = new Set<string>();
  let t1TrueCount = 0;
  for (const d of t1A.defects) {
    assertShortId(d.id, 'Turn 1 defect', errors);
    if (t1DefIds.has(d.id)) errors.push(`Duplicate Turn 1 defect ID "${d.id}".`);
    t1DefIds.add(d.id);
    if (d.isTrueBlocker) t1TrueCount += 1;
    if (!/^Tab [123]: /.test(d.evidenceAnchor)) {
      errors.push(`Turn 1 defect "${d.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }
  }
  if (t1TrueCount < 1) errors.push('Turn 1 Step A must have at least 1 true blocker.');

  const { configFieldMap: t1CfgMap, stepIdSet: t1StepSet } = validateConfigAndSequenceStage(
    cartridge.turn1.stepB,
    12,
    errors,
  );

  const t1C = cartridge.turn1.stepC;
  const t1RecipCodes = new Set(t1C.recipientOptions.map((r) => r.code));
  if (!t1RecipCodes.has(t1C.correctRecipient)) {
    errors.push(`Turn 1 correctRecipient "${t1C.correctRecipient}" not found.`);
  }
  const t1BoundIds = new Set(t1C.boundaryRules.map((b) => b.id));
  if (!t1BoundIds.has(t1C.correctBoundaryRuleId)) {
    errors.push(`Turn 1 correctBoundaryRuleId "${t1C.correctBoundaryRuleId}" not found.`);
  }
  const t1FactIds = new Set<string>();
  let t1MandCount = 0;
  for (const f of t1C.factPoints) {
    assertShortId(f.id, 'Turn 1 fact', errors);
    if (t1FactIds.has(f.id)) errors.push(`Duplicate Turn 1 fact ID "${f.id}".`);
    t1FactIds.add(f.id);
    if (f.isMandatory) t1MandCount += 1;
  }
  if (t1MandCount < 1) errors.push('Turn 1 Step C must have at least 1 mandatory fact.');

  // Consequence Flags & Rules
  const flagIds = new Set<string>();
  for (const flag of cartridge.consequenceFlags) {
    assertShortId(flag.id, 'Consequence flag', errors);
    if (flagIds.has(flag.id)) errors.push(`Duplicate consequence flag ID "${flag.id}".`);
    flagIds.add(flag.id);
    assertDualLabel(flag, `Consequence flag "${flag.id}"`, errors);
  }
  const ruleIds = new Set<string>();
  for (const rule of cartridge.consequenceRules) {
    assertShortId(rule.id, 'Consequence rule', errors);
    if (ruleIds.has(rule.id)) errors.push(`Duplicate consequence rule ID "${rule.id}".`);
    ruleIds.add(rule.id);
    if (!flagIds.has(rule.emitsFlagId)) {
      errors.push(`Consequence rule "${rule.id}" emits unknown flag "${rule.emitsFlagId}".`);
    }
    if (!Array.isArray(rule.predicates) || rule.predicates.length === 0) {
      errors.push(`Consequence rule "${rule.id}" must declare at least 1 predicate.`);
    }
    for (const p of rule.predicates ?? []) {
      if (p.kind === 'disposition_equals' && !t1DispCodes.has(p.disposition)) {
        errors.push(`Consequence rule "${rule.id}" unknown disposition "${p.disposition}".`);
      } else if (p.kind === 'missed_defect' && !t1DefIds.has(p.defectId)) {
        errors.push(`Consequence rule "${rule.id}" unknown Turn 1 defect "${p.defectId}".`);
      } else if (p.kind === 'config_equals') {
        const f = t1CfgMap.get(p.fieldId);
        if (!f || f.controlType === 'number' || !f.options.some((o) => o.id === p.optionId)) {
          errors.push(`Consequence rule "${rule.id}" invalid config_equals reference.`);
        }
      } else if (
        p.kind === 'sequence_precedence_violated' &&
        (!t1StepSet.has(p.mustPrecedeStepId) || !t1StepSet.has(p.mustFollowStepId))
      ) {
        errors.push(`Consequence rule "${rule.id}" invalid sequence step reference.`);
      } else if (p.kind === 'recipient_equals' && !t1RecipCodes.has(p.recipient)) {
        errors.push(`Consequence rule "${rule.id}" unknown recipient "${p.recipient}".`);
      }
    }
  }

  // Turn 2 validation (15 + 20 + 15 = 50 pts)
  for (const inj of cartridge.turn2.conditionalInjections) {
    if (!flagIds.has(inj.injectWhenFlag)) {
      errors.push(
        `Conditional injection "${inj.id}" references unknown flag "${inj.injectWhenFlag}".`,
      );
    }
    if (inj.targetTab === 'tab2ComplianceFile' && !inj.document) {
      errors.push(`Conditional injection "${inj.id}" targets tab2ComplianceFile without document.`);
    }
    if (inj.targetTab === 'tab3Inbox' && !inj.message) {
      errors.push(`Conditional injection "${inj.id}" targets tab3Inbox without message.`);
    }
  }

  const t2A = cartridge.turn2.stepA;
  const t2DispCodes = new Set(t2A.dispositionOptions.map((o) => o.code));
  if (!t2DispCodes.has(t2A.correctDisposition)) {
    errors.push(`Turn 2 correctDisposition "${t2A.correctDisposition}" not found.`);
  }
  const t2DefIds = new Set<string>();
  let t2UncondTrueCount = 0;
  for (const d of t2A.defects) {
    assertShortId(d.id, 'Turn 2 defect', errors);
    if (t2DefIds.has(d.id)) errors.push(`Duplicate Turn 2 defect ID "${d.id}".`);
    t2DefIds.add(d.id);
    if (d.requiredWhenFlag && !flagIds.has(d.requiredWhenFlag)) {
      errors.push(
        `Turn 2 defect "${d.id}" references unknown requiredWhenFlag "${d.requiredWhenFlag}".`,
      );
    }
    if (d.isTrueBlocker && !d.requiredWhenFlag) t2UncondTrueCount += 1;
    if (!/^Tab [123]: /.test(d.evidenceAnchor)) {
      errors.push(`Turn 2 defect "${d.id}" evidenceAnchor must start with "Tab 1/2/3: ".`);
    }
  }
  if (t2UncondTrueCount < 1) {
    errors.push('Turn 2 Step A must have at least 1 unconditional true blocker.');
  }

  const t2CfgSum = cartridge.turn2.stepB.configFields.reduce((s, f) => s + f.points, 0);
  if (t2CfgSum !== 20) {
    errors.push(`Turn 2 Step B configFields must sum to 20, got ${t2CfgSum}.`);
  }
  const t2CfgMap = new Map(cartridge.turn2.stepB.configFields.map((f) => [f.id, f]));
  for (const field of cartridge.turn2.stepB.configFields) {
    assertShortId(field.id, 'Turn 2 config field', errors);
    if (!/^Tab [123]: /.test(field.evidenceAnchor)) {
      errors.push(
        `Turn 2 config field "${field.id}" evidenceAnchor must start with "Tab 1/2/3: ".`,
      );
    }
    if (field.controlType !== 'number') {
      const optIds = new Set(field.options.map((o) => o.id));
      if (!optIds.has(field.correctOptionId)) {
        errors.push(`Turn 2 field "${field.id}" correctOptionId missing from options.`);
      }
    }
  }

  const t2C = cartridge.turn2.stepC;
  const t2RecipCodes = new Set(t2C.recipientOptions.map((r) => r.code));
  if (!t2RecipCodes.has(t2C.correctRecipient)) {
    errors.push(`Turn 2 correctRecipient "${t2C.correctRecipient}" not found.`);
  }
  const t2BoundIds = new Set(t2C.boundaryRules.map((b) => b.id));
  if (!t2BoundIds.has(t2C.correctBoundaryRuleId)) {
    errors.push(`Turn 2 correctBoundaryRuleId "${t2C.correctBoundaryRuleId}" not found.`);
  }
  const t2FactIds = new Set<string>();
  let t2UncondMandCount = 0;
  for (const f of t2C.factPoints) {
    assertShortId(f.id, 'Turn 2 fact', errors);
    if (t2FactIds.has(f.id)) errors.push(`Duplicate Turn 2 fact ID "${f.id}".`);
    t2FactIds.add(f.id);
    if (f.requiredWhenFlag && !flagIds.has(f.requiredWhenFlag)) {
      errors.push(
        `Turn 2 fact "${f.id}" references unknown requiredWhenFlag "${f.requiredWhenFlag}".`,
      );
    }
    if (f.isMandatory && !f.requiredWhenFlag) t2UncondMandCount += 1;
  }
  if (t2UncondMandCount < 1) {
    errors.push('Turn 2 Step C must have at least 1 unconditional mandatory fact.');
  }

  // Unified Critical Harm Rules across Turn 1 & Turn 2
  const chIds = new Set<string>();
  for (const rule of cartridge.criticalHarmRules) {
    assertShortId(rule.id, 'Portfolio critical harm rule', errors);
    if (chIds.has(rule.id)) errors.push(`Duplicate critical harm ID "${rule.id}".`);
    chIds.add(rule.id);

    if (rule.turn === 1) {
      validateCriticalHarmRule(
        rule,
        {
          schemaVersion: SCHEMA_VERSION_V2,
          dispositionCodes: t1DispCodes,
          defectIds: t1DefIds,
          recipientCodes: t1RecipCodes,
          factIds: t1FactIds,
          stage2: 'config_only',
          configFieldMap: t1CfgMap,
          stepIdSet: t1StepSet,
          colOptionSets: new Map(),
          rowIdSet: new Set(),
          itemMap: new Map(),
        },
        errors,
      );
    } else if (rule.turn === 2) {
      validateCriticalHarmRule(
        rule,
        {
          schemaVersion: SCHEMA_VERSION_V2,
          dispositionCodes: t2DispCodes,
          defectIds: t2DefIds,
          recipientCodes: t2RecipCodes,
          factIds: t2FactIds,
          stage2: 'config_only',
          configFieldMap: t2CfgMap,
          stepIdSet: new Set(),
          colOptionSets: new Map(),
          rowIdSet: new Set(),
          itemMap: new Map(),
        },
        errors,
      );
    } else {
      errors.push(`Portfolio rule "${rule.id}" must specify turn: 1 | 2.`);
    }
  }

  // Full-JSON banned compliance & brand linter
  checkBannedTokens(JSON.stringify(cartridge), errors);

  return { ok: errors.length === 0, errors };
}
