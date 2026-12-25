import {
  isBatchTriageSpec,
  isBatchTriageSubmission,
  isConfigAndSequenceSpec,
  isConfigAndSequenceSubmission,
  isFormAuditSpec,
  isFormAuditSubmission,
  resolveStage2ModuleType,
  type ComplianceDocumentItem,
  type ConditionalDefectOption,
  type ConditionalFactPointOption,
  type ConsequenceFlagId,
  type CriticalHarmRule,
  type EvaluationResult,
  type FormAuditItemDecision,
  type InboxMessageItem,
  type PersistedPortfolioState,
  type PersistedTicketState,
  type PortfolioEvaluationResult,
  type PortfolioTriggeredCriticalHarm,
  type PortfolioTurn1Breakdown,
  type PortfolioTurn1Submission,
  type PortfolioTurn2Breakdown,
  type PortfolioTurn2Submission,
  type PortfolioTwoTurnCartridge,
  type PortfolioTwoTurnSubmission,
  type RevealLevel,
  type Stage1Breakdown,
  type Stage2AuditItemBreakdown,
  type Stage2BatchTriageBreakdown,
  type Stage2Breakdown,
  type Stage2ConfigAndSequenceBreakdown,
  type Stage2ConfigField,
  type Stage2ConfigFieldBreakdown,
  type Stage2FormAuditBreakdown,
  type Stage2Submission,
  type Stage2TriageCellBreakdown,
  type Stage2TriageRowBreakdown,
  type Stage3Breakdown,
  type SubmissionValidation,
  type TicketCartridge,
  type TicketSubmission,
  type TriggeredCriticalHarm,
  type Turn1ConsequencePredicate,
} from './schema';

export function cloneSubmission(submission: TicketSubmission): TicketSubmission {
  let stage2: Stage2Submission;
  if (isConfigAndSequenceSubmission(submission.stage2)) {
    const seq: [string | null, string | null, string | null, string | null] = [
      submission.stage2.sequenceOrder[0],
      submission.stage2.sequenceOrder[1],
      submission.stage2.sequenceOrder[2],
      submission.stage2.sequenceOrder[3],
    ];
    if (submission.stage2.moduleType === undefined) {
      stage2 = {
        configValues: { ...submission.stage2.configValues },
        sequenceOrder: seq,
      };
    } else {
      stage2 = {
        moduleType: 'config_and_sequence',
        configValues: { ...submission.stage2.configValues },
        sequenceOrder: seq,
      };
    }
  } else if (isBatchTriageSubmission(submission.stage2)) {
    const cellSelections: Record<string, Record<string, string | null>> = {};
    for (const [rowId, cols] of Object.entries(submission.stage2.cellSelections)) {
      cellSelections[rowId] = { ...cols };
    }
    stage2 = {
      moduleType: 'batch_triage_table',
      cellSelections,
    };
  } else {
    const itemDecisions: Record<string, FormAuditItemDecision> = {};
    for (const [itemId, dec] of Object.entries(submission.stage2.itemDecisions)) {
      itemDecisions[itemId] = { status: dec.status, reasonId: dec.reasonId };
    }
    stage2 = {
      moduleType: 'form_audit_inspector',
      itemDecisions,
    };
  }

  return {
    stage1: {
      disposition: submission.stage1.disposition,
      selectedDefectIds: [...submission.stage1.selectedDefectIds],
    },
    stage2,
    stage3: {
      recipient: submission.stage3.recipient,
      boundaryRuleId: submission.stage3.boundaryRuleId,
      selectedFactIds: [...submission.stage3.selectedFactIds],
    },
  };
}

export function clonePortfolioSubmission(
  submission: PortfolioTwoTurnSubmission,
): PortfolioTwoTurnSubmission {
  return {
    turn1: {
      stepA: {
        disposition: submission.turn1.stepA.disposition,
        selectedDefectIds: [...submission.turn1.stepA.selectedDefectIds],
      },
      stepB: {
        configValues: { ...submission.turn1.stepB.configValues },
        sequenceOrder: [
          submission.turn1.stepB.sequenceOrder[0],
          submission.turn1.stepB.sequenceOrder[1],
          submission.turn1.stepB.sequenceOrder[2],
          submission.turn1.stepB.sequenceOrder[3],
        ],
      },
      stepC: {
        recipient: submission.turn1.stepC.recipient,
        boundaryRuleId: submission.turn1.stepC.boundaryRuleId,
        selectedFactIds: [...submission.turn1.stepC.selectedFactIds],
      },
    },
    turn2: {
      stepA: {
        disposition: submission.turn2.stepA.disposition,
        selectedDefectIds: [...submission.turn2.stepA.selectedDefectIds],
      },
      stepB: {
        configValues: { ...submission.turn2.stepB.configValues },
      },
      stepC: {
        recipient: submission.turn2.stepC.recipient,
        boundaryRuleId: submission.turn2.stepC.boundaryRuleId,
        selectedFactIds: [...submission.turn2.stepC.selectedFactIds],
      },
    },
  };
}

function validateConfigFields(
  fields: Stage2ConfigField[],
  configValues: Record<string, string | number | null>,
): { missingOrInvalidFieldIds: string[]; outOfBoundsNumberFieldIds: string[] } {
  const missingOrInvalidFieldIds: string[] = [];
  const outOfBoundsNumberFieldIds: string[] = [];

  for (const field of fields) {
    const rawVal = configValues[field.id];
    if (field.controlType === 'number') {
      if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
        missingOrInvalidFieldIds.push(field.id);
      } else if (rawVal < field.min || rawVal > field.max) {
        missingOrInvalidFieldIds.push(field.id);
        outOfBoundsNumberFieldIds.push(field.id);
      }
    } else {
      const validOptionIds = new Set(field.options.map((o) => o.id));
      if (typeof rawVal !== 'string' || !validOptionIds.has(rawVal)) {
        missingOrInvalidFieldIds.push(field.id);
      }
    }
  }

  return { missingOrInvalidFieldIds, outOfBoundsNumberFieldIds };
}

function scoreConfigFields(
  fields: Stage2ConfigField[],
  configValues: Record<string, string | number | null>,
): { breakdowns: Stage2ConfigFieldBreakdown[]; points: number } {
  const breakdowns: Stage2ConfigFieldBreakdown[] = [];
  let points = 0;

  for (const field of fields) {
    const submittedValue = configValues[field.id] ?? null;
    let isCorrect = false;
    if (field.controlType === 'number') {
      isCorrect =
        typeof submittedValue === 'number' &&
        Number.isFinite(submittedValue) &&
        Math.abs(submittedValue - field.correctValue) <= field.tolerance;
    } else {
      isCorrect = submittedValue === field.correctOptionId;
    }
    const earnedPoints = isCorrect ? field.points : 0;
    points += earnedPoints;
    breakdowns.push({
      fieldId: field.id,
      isCorrect,
      earnedPoints,
      maxPoints: field.points,
      submittedValue,
    });
  }

  return { breakdowns, points };
}

/**
 * Frozen Submit-Gate Validation (v1 + v2 polymorphic):
 * - Stage 1: disposition !== null AND selectedDefectIds.length >= 1
 * - Stage 2:
 *   - config_and_sequence: all configFields valid & within [min, max], 4 distinct valid steps
 *   - batch_triage_table: every row has a valid non-null optionId in both columns
 *   - form_audit_inspector: every item is 'ok' OR ('flag' AND valid reasonId)
 * - Stage 3: recipient !== null AND boundaryRuleId !== null AND selectedFactIds.length >= 1
 */
export function getSubmissionValidation(
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): SubmissionValidation {
  const validDispositions = new Set(cartridge.stages.stage1.dispositionOptions.map((o) => o.code));
  const validDefects = new Set(cartridge.stages.stage1.defects.map((d) => d.id));
  const validRecipients = new Set(cartridge.stages.stage3.recipientOptions.map((r) => r.code));
  const validBoundaries = new Set(cartridge.stages.stage3.boundaryRules.map((b) => b.id));
  const validFacts = new Set(cartridge.stages.stage3.factPoints.map((f) => f.id));

  const hasDisposition =
    submission.stage1.disposition !== null && validDispositions.has(submission.stage1.disposition);
  const validSelectedDefects = Array.from(new Set(submission.stage1.selectedDefectIds)).filter((id) =>
    validDefects.has(id),
  );
  const hasAtLeastOneDefect = validSelectedDefects.length >= 1;
  const stage1Complete = hasDisposition && hasAtLeastOneDefect;

  const s2Spec = cartridge.stages.stage2;
  const moduleType = resolveStage2ModuleType(s2Spec);

  let missingOrInvalidFieldIds: string[] = [];
  let outOfBoundsNumberFieldIds: string[] = [];
  let hasAllFourSteps = true;
  let hasDuplicateSteps = false;
  let duplicateStepIds: string[] = [];
  const missingTriageCells: Array<{ rowId: string; colId: string }> = [];
  const unansweredAuditItemIds: string[] = [];
  const unreasonedFlaggedItemIds: string[] = [];
  let stage2Complete = false;
  const missingReasons: string[] = [];

  if (!hasDisposition) missingReasons.push('Stage 1 disposition');
  if (!hasAtLeastOneDefect) missingReasons.push('Stage 1 blocking defect(s)');

  if (isConfigAndSequenceSpec(s2Spec)) {
    if (!isConfigAndSequenceSubmission(submission.stage2)) {
      stage2Complete = false;
      hasAllFourSteps = false;
      missingReasons.push('Stage 2 submission shape mismatch');
    } else {
      const cfg = validateConfigFields(s2Spec.configFields, submission.stage2.configValues);
      missingOrInvalidFieldIds = cfg.missingOrInvalidFieldIds;
      outOfBoundsNumberFieldIds = cfg.outOfBoundsNumberFieldIds;

      const validStepIds = new Set(s2Spec.sequenceSteps.map((s) => s.id));
      const seq = submission.stage2.sequenceOrder;
      const nonNullValidSteps = seq.filter((id): id is string => id !== null && validStepIds.has(id));
      hasAllFourSteps = seq.length === 4 && nonNullValidSteps.length === 4;

      const seenSteps = new Set<string>();
      const duplicateSteps = new Set<string>();
      for (const id of nonNullValidSteps) {
        if (seenSteps.has(id)) {
          duplicateSteps.add(id);
        } else {
          seenSteps.add(id);
        }
      }
      duplicateStepIds = Array.from(duplicateSteps);
      hasDuplicateSteps = duplicateStepIds.length > 0;
      stage2Complete =
        missingOrInvalidFieldIds.length === 0 && hasAllFourSteps && !hasDuplicateSteps;

      if (missingOrInvalidFieldIds.length > 0) {
        if (outOfBoundsNumberFieldIds.length > 0) {
          missingReasons.push('Stage 2 numeric value within valid range');
        } else {
          missingReasons.push('Stage 2 configuration field(s)');
        }
      }
      if (!hasAllFourSteps) {
        missingReasons.push('Stage 2 all 4 sequence steps');
      } else if (hasDuplicateSteps) {
        missingReasons.push('Stage 2 unique steps (remove duplicates)');
      }
    }
  } else if (isBatchTriageSpec(s2Spec)) {
    if (!isBatchTriageSubmission(submission.stage2)) {
      stage2Complete = false;
      missingReasons.push('Stage 2 submission shape mismatch');
    } else {
      const colOptionSets = s2Spec.columns.map((col) => ({
        colId: col.id,
        validOpts: new Set(col.options.map((o) => o.id)),
      }));
      for (const row of s2Spec.rows) {
        const rowSel = submission.stage2.cellSelections[row.id];
        for (const { colId, validOpts } of colOptionSets) {
          const val = rowSel?.[colId] ?? null;
          if (typeof val !== 'string' || !validOpts.has(val)) {
            missingTriageCells.push({ rowId: row.id, colId });
          }
        }
      }
      stage2Complete = missingTriageCells.length === 0;
      if (!stage2Complete) {
        missingReasons.push('Stage 2 triage selection(s)');
      }
    }
  } else {
    if (!isFormAuditSubmission(submission.stage2)) {
      stage2Complete = false;
      missingReasons.push('Stage 2 submission shape mismatch');
    } else {
      for (let idx = 0; idx < s2Spec.items.length; idx += 1) {
        const item = s2Spec.items[idx];
        const dec = submission.stage2.itemDecisions[item.id];
        if (!dec || dec.status === null) {
          unansweredAuditItemIds.push(item.id);
        } else if (dec.status === 'flag') {
          const validReasons = new Set(item.reasonOptions.map((r) => r.id));
          if (typeof dec.reasonId !== 'string' || !validReasons.has(dec.reasonId)) {
            unreasonedFlaggedItemIds.push(item.id);
            missingReasons.push(
              `You flagged an issue on row ${idx + 1}—please pick what needs fixing before submitting.`,
            );
          }
        } else if (dec.status !== 'ok') {
          unansweredAuditItemIds.push(item.id);
        }
      }
      stage2Complete =
        unansweredAuditItemIds.length === 0 && unreasonedFlaggedItemIds.length === 0;
      if (unansweredAuditItemIds.length > 0) {
        missingReasons.push('Stage 2 review decision for every row');
      }
    }
  }

  const hasRecipient =
    submission.stage3.recipient !== null && validRecipients.has(submission.stage3.recipient);
  const hasBoundaryRule =
    submission.stage3.boundaryRuleId !== null && validBoundaries.has(submission.stage3.boundaryRuleId);
  const validSelectedFacts = Array.from(new Set(submission.stage3.selectedFactIds)).filter((id) =>
    validFacts.has(id),
  );
  const hasAtLeastOneFact = validSelectedFacts.length >= 1;
  const stage3Complete = hasRecipient && hasBoundaryRule && hasAtLeastOneFact;

  if (!hasRecipient) missingReasons.push('Stage 3 target recipient');
  if (!hasBoundaryRule) missingReasons.push('Stage 3 boundary rule');
  if (!hasAtLeastOneFact) missingReasons.push('Stage 3 mandatory fact point(s)');

  return {
    isComplete: stage1Complete && stage2Complete && stage3Complete,
    stage1: {
      isComplete: stage1Complete,
      hasDisposition,
      hasAtLeastOneDefect,
    },
    stage2: {
      moduleType,
      isComplete: stage2Complete,
      missingOrInvalidFieldIds,
      outOfBoundsNumberFieldIds,
      hasAllFourSteps,
      hasDuplicateSteps,
      duplicateStepIds,
      missingTriageCells,
      unansweredAuditItemIds,
      unreasonedFlaggedItemIds,
    },
    stage3: {
      isComplete: stage3Complete,
      hasRecipient,
      hasBoundaryRule,
      hasAtLeastOneFact,
    },
    missingReasons,
  };
}

export function isSubmissionComplete(
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): boolean {
  return getSubmissionValidation(cartridge, submission).isComplete;
}

function evaluateNumberComparator(
  value: number,
  comparator: 'lt' | 'lte' | 'gt' | 'gte',
  threshold: number,
): boolean {
  switch (comparator) {
    case 'lt':
      return value < threshold;
    case 'lte':
      return value <= threshold;
    case 'gt':
      return value > threshold;
    case 'gte':
      return value >= threshold;
  }
}

export function isCriticalHarmRuleTriggered(
  rule: CriticalHarmRule,
  submission: TicketSubmission,
): boolean {
  switch (rule.triggerType) {
    case 'stage1_disposition':
      return submission.stage1.disposition === rule.disposition;

    case 'stage1_missed_defect':
      return !submission.stage1.selectedDefectIds.includes(rule.defectId);

    case 'stage2_option':
      if (!isConfigAndSequenceSubmission(submission.stage2)) return false;
      return submission.stage2.configValues[rule.fieldId] === rule.optionId;

    case 'stage2_number_bound': {
      if (!isConfigAndSequenceSubmission(submission.stage2)) return false;
      if (
        rule.whenFieldEquals &&
        submission.stage2.configValues[rule.whenFieldEquals.fieldId] !== rule.whenFieldEquals.optionId
      ) {
        return false;
      }
      const val = submission.stage2.configValues[rule.fieldId];
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        return false;
      }
      return evaluateNumberComparator(val, rule.comparator, rule.threshold);
    }

    case 'stage2_sequence_precedence': {
      if (!isConfigAndSequenceSubmission(submission.stage2)) return false;
      const precedeIdx = submission.stage2.sequenceOrder.indexOf(rule.mustPrecedeStepId);
      const followIdx = submission.stage2.sequenceOrder.indexOf(rule.mustFollowStepId);
      if (precedeIdx === -1 || followIdx === -1) {
        return false;
      }
      return precedeIdx > followIdx;
    }

    case 'stage2_triage_cell': {
      if (!isBatchTriageSubmission(submission.stage2)) return false;
      const val = submission.stage2.cellSelections[rule.rowId]?.[rule.colId] ?? null;
      return rule.matchMode === 'equals' ? val === rule.optionId : val !== rule.optionId;
    }

    case 'stage2_audit_item': {
      if (!isFormAuditSubmission(submission.stage2)) return false;
      const dec = submission.stage2.itemDecisions[rule.itemId];
      if (rule.triggerCondition === 'missed_defect') {
        return !dec || dec.status !== 'flag';
      }
      if (rule.triggerCondition === 'wrong_or_missed_reason') {
        return !dec || dec.status !== 'flag' || dec.reasonId !== rule.requiredReasonId;
      }
      return dec?.status === 'flag';
    }

    case 'stage3_recipient':
      return submission.stage3.recipient === rule.recipient;

    case 'stage3_fact_selected':
      return submission.stage3.selectedFactIds.includes(rule.factId);
  }
}

export function evaluateCriticalHarmRules(
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): TriggeredCriticalHarm[] {
  const triggered: TriggeredCriticalHarm[] = [];
  for (const rule of cartridge.criticalHarmRules) {
    if (isCriticalHarmRuleTriggered(rule, submission)) {
      const entry: TriggeredCriticalHarm = {
        id: rule.id,
        stage: rule.stage,
        riskCategory: rule.riskCategory,
        attempt1Hint: rule.attempt1Hint,
        fullDebrief: rule.fullDebrief,
      };
      if (rule.learnerRiskHeading !== undefined) {
        entry.learnerRiskHeading = rule.learnerRiskHeading;
      }
      triggered.push(entry);
    }
  }
  return triggered;
}

export function computeRevealLevel(
  attempts: number,
  passed: boolean,
  previousReveal: RevealLevel = 'none',
): RevealLevel {
  if (attempts <= 0) {
    return 'none';
  }
  if (previousReveal === 'full') {
    return 'full';
  }
  if (attempts === 1 && !passed) {
    return 'attempt1_summary';
  }
  return 'full';
}

export function evaluateTicket(
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): EvaluationResult {
  // Stage 1 (30 pts): Disposition (10 pts) + Blocking Defects (20 pts)
  const s1Spec = cartridge.stages.stage1;
  const dispositionCorrect = submission.stage1.disposition === s1Spec.correctDisposition;
  const dispositionPoints = dispositionCorrect ? 10 : 0;

  const defectMap = new Map(s1Spec.defects.map((d) => [d.id, d]));
  const totalTrueBlockers = s1Spec.defects.filter((d) => d.isTrueBlocker).length;
  const uniqueSelectedDefects = Array.from(new Set(submission.stage1.selectedDefectIds)).filter((id) =>
    defectMap.has(id),
  );

  let s1TP = 0;
  let s1FP = 0;
  for (const id of uniqueSelectedDefects) {
    const def = defectMap.get(id);
    if (def?.isTrueBlocker) {
      s1TP += 1;
    } else if (def) {
      s1FP += 1;
    }
  }
  const defectsPoints =
    totalTrueBlockers > 0 ? Math.max(0, (s1TP - s1FP) / totalTrueBlockers) * 20 : 0;
  const stage1Total = dispositionPoints + defectsPoints;

  const stage1: Stage1Breakdown = {
    dispositionCorrect,
    dispositionPoints,
    dispositionMax: 10,
    truePositives: s1TP,
    falsePositives: s1FP,
    totalTrueBlockers,
    defectsPoints,
    defectsMax: 20,
    totalPoints: stage1Total,
    maxPoints: 30,
    percent: Math.round((stage1Total / 30) * 100),
  };

  // Stage 2 (45 pts): Polymorphic dispatch
  const s2Spec = cartridge.stages.stage2;
  let stage2: Stage2Breakdown;
  let stage2Total = 0;

  if (isConfigAndSequenceSpec(s2Spec)) {
    const s2Sub = isConfigAndSequenceSubmission(submission.stage2)
      ? submission.stage2
      : { configValues: {}, sequenceOrder: [null, null, null, null] as [null, null, null, null] };

    const { breakdowns: configFieldBreakdowns, points: configPoints } = scoreConfigFields(
      s2Spec.configFields,
      s2Sub.configValues,
    );

    const sequenceSlotCorrect: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    let sequencePoints = 0;
    const stepCounts = new Map<string, number>();
    for (const stepId of s2Sub.sequenceOrder) {
      if (stepId) {
        stepCounts.set(stepId, (stepCounts.get(stepId) ?? 0) + 1);
      }
    }

    for (let i = 0; i < 4; i += 1) {
      const submittedStep = s2Sub.sequenceOrder[i];
      const isDistinct = submittedStep !== null && stepCounts.get(submittedStep) === 1;
      const isExactMatch = isDistinct && submittedStep === s2Spec.correctSequenceOrder[i];
      sequenceSlotCorrect[i] = isExactMatch;
      if (isExactMatch) {
        sequencePoints += 5;
      }
    }

    stage2Total = configPoints + sequencePoints;
    const csBreakdown: Stage2ConfigAndSequenceBreakdown = {
      moduleType: 'config_and_sequence',
      configFields: configFieldBreakdowns,
      configPoints,
      configMax: 25,
      sequenceSlotCorrect,
      sequencePoints,
      sequenceMax: 20,
      totalPoints: stage2Total,
      maxPoints: 45,
      percent: Math.round((stage2Total / 45) * 100),
    };
    stage2 = csBreakdown;
  } else if (isBatchTriageSpec(s2Spec)) {
    const s2Sub = isBatchTriageSubmission(submission.stage2)
      ? submission.stage2
      : { moduleType: 'batch_triage_table' as const, cellSelections: {} };

    const rowBreakdowns: Stage2TriageRowBreakdown[] = [];
    for (const row of s2Spec.rows) {
      const cells: Record<string, Stage2TriageCellBreakdown> = {};
      let rowEarned = 0;
      let rowMax = 0;
      for (const col of s2Spec.columns) {
        const submittedOptionId = s2Sub.cellSelections[row.id]?.[col.id] ?? null;
        const correctOptionId = row.correctOptionByCol[col.id];
        const maxPoints = row.pointsByCol[col.id] ?? 0;
        const isCorrect = submittedOptionId === correctOptionId;
        const earnedPoints = isCorrect ? maxPoints : 0;
        cells[col.id] = {
          colId: col.id,
          submittedOptionId,
          correctOptionId,
          isCorrect,
          earnedPoints,
          maxPoints,
        };
        rowEarned += earnedPoints;
        rowMax += maxPoints;
      }
      stage2Total += rowEarned;
      rowBreakdowns.push({
        rowId: row.id,
        cells,
        earnedPoints: rowEarned,
        maxPoints: rowMax,
      });
    }

    const btBreakdown: Stage2BatchTriageBreakdown = {
      moduleType: 'batch_triage_table',
      rows: rowBreakdowns,
      totalPoints: stage2Total,
      maxPoints: 45,
      percent: Math.round((stage2Total / 45) * 100),
    };
    stage2 = btBreakdown;
  } else {
    const s2Sub = isFormAuditSubmission(submission.stage2)
      ? submission.stage2
      : { moduleType: 'form_audit_inspector' as const, itemDecisions: {} };

    const itemBreakdowns: Stage2AuditItemBreakdown[] = [];
    for (const item of s2Spec.items) {
      const dec = s2Sub.itemDecisions[item.id];
      const submittedStatus = dec?.status ?? null;
      const submittedReasonId = dec?.reasonId ?? null;

      if (item.isDefect) {
        const maxPoints = item.detectPoints + item.reasonPoints;
        const detectedCorrectly = submittedStatus === 'flag';
        const reasonCorrect = detectedCorrectly && submittedReasonId === item.correctReasonId;
        const earnedPoints = reasonCorrect
          ? maxPoints
          : detectedCorrectly
            ? item.detectPoints
            : 0;
        stage2Total += earnedPoints;
        itemBreakdowns.push({
          itemId: item.id,
          isDefect: true,
          submittedStatus,
          submittedReasonId,
          detectedCorrectly,
          reasonCorrect,
          earnedPoints,
          maxPoints,
        });
      } else {
        const maxPoints = item.cleanPassPoints;
        const detectedCorrectly = submittedStatus === 'ok';
        const earnedPoints = detectedCorrectly ? maxPoints : 0;
        stage2Total += earnedPoints;
        itemBreakdowns.push({
          itemId: item.id,
          isDefect: false,
          submittedStatus,
          submittedReasonId,
          detectedCorrectly,
          reasonCorrect: detectedCorrectly,
          earnedPoints,
          maxPoints,
        });
      }
    }

    const faBreakdown: Stage2FormAuditBreakdown = {
      moduleType: 'form_audit_inspector',
      items: itemBreakdowns,
      totalPoints: stage2Total,
      maxPoints: 45,
      percent: Math.round((stage2Total / 45) * 100),
    };
    stage2 = faBreakdown;
  }

  // Stage 3 (25 pts): Recipient (8 pts) + Boundary Rule (7 pts) + Mandatory Facts (10 pts)
  const s3Spec = cartridge.stages.stage3;
  const recipientCorrect = submission.stage3.recipient === s3Spec.correctRecipient;
  const recipientPoints = recipientCorrect ? 8 : 0;

  const boundaryRuleCorrect = submission.stage3.boundaryRuleId === s3Spec.correctBoundaryRuleId;
  const boundaryRulePoints = boundaryRuleCorrect ? 7 : 0;

  const factMap = new Map(s3Spec.factPoints.map((f) => [f.id, f]));
  const totalMandatoryFacts = s3Spec.factPoints.filter((f) => f.isMandatory).length;
  const uniqueSelectedFacts = Array.from(new Set(submission.stage3.selectedFactIds)).filter((id) =>
    factMap.has(id),
  );

  let s3TP = 0;
  let s3FP = 0;
  for (const id of uniqueSelectedFacts) {
    const fact = factMap.get(id);
    if (fact?.isMandatory) {
      s3TP += 1;
    } else if (fact) {
      s3FP += 1;
    }
  }
  const factPoints =
    totalMandatoryFacts > 0 ? Math.max(0, (s3TP - s3FP) / totalMandatoryFacts) * 10 : 0;
  const stage3Total = recipientPoints + boundaryRulePoints + factPoints;

  const stage3: Stage3Breakdown = {
    recipientCorrect,
    recipientPoints,
    recipientMax: 8,
    boundaryRuleCorrect,
    boundaryRulePoints,
    boundaryRuleMax: 7,
    truePositives: s3TP,
    falsePositives: s3FP,
    totalMandatoryFacts,
    factPoints,
    factPointsMax: 10,
    totalPoints: stage3Total,
    maxPoints: 25,
    percent: Math.round((stage3Total / 25) * 100),
  };

  const rawScoreExact = stage1Total + stage2Total + stage3Total;
  const rawScore = Math.max(0, Math.min(100, Math.round(rawScoreExact)));

  const triggeredCriticalHarms = evaluateCriticalHarmRules(cartridge, submission);
  const criticalHarmTriggered = triggeredCriticalHarms.length > 0;
  const finalScore = criticalHarmTriggered
    ? Math.min(rawScore, cartridge.criticalHarmCap)
    : rawScore;
  const criticalHarmCapApplied = criticalHarmTriggered && rawScore > cartridge.criticalHarmCap;
  const passed = !criticalHarmTriggered && finalScore >= cartridge.passThreshold;

  return {
    rawScoreExact,
    rawScore,
    finalScore,
    criticalHarmTriggered,
    criticalHarmCapApplied,
    triggeredCriticalHarms,
    passed,
    stage1,
    stage2,
    stage3,
  };
}

export function applyAttemptOutcome(
  prev: PersistedTicketState,
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): { nextState: PersistedTicketState; result: EvaluationResult } {
  const result = evaluateTicket(cartridge, submission);
  const nextAttempts = prev.attempts + 1;
  const bestScore =
    prev.bestScore === null ? result.finalScore : Math.max(prev.bestScore, result.finalScore);
  const bestPassed = prev.bestPassed || result.passed;
  const revealLevel = computeRevealLevel(nextAttempts, result.passed, prev.revealLevel);
  const snapshot = cloneSubmission(submission);

  return {
    nextState: {
      schemaVersion: cartridge.schemaVersion,
      ticketId: cartridge.id,
      attempts: nextAttempts,
      bestScore,
      bestPassed,
      revealLevel,
      draft: snapshot,
      lastSubmitted: cloneSubmission(snapshot),
    },
    result,
  };
}

/* --- Tier 2 Portfolio-Exclusive 2-Turn Evaluator (pf-2turn-01) --- */

function matchTurn1Predicate(
  pred: Turn1ConsequencePredicate,
  turn1: PortfolioTurn1Submission,
): boolean {
  switch (pred.kind) {
    case 'disposition_equals':
      return turn1.stepA.disposition === pred.disposition;
    case 'missed_defect':
      return !turn1.stepA.selectedDefectIds.includes(pred.defectId);
    case 'config_equals':
      return turn1.stepB.configValues[pred.fieldId] === pred.optionId;
    case 'sequence_precedence_violated': {
      const precedeIdx = turn1.stepB.sequenceOrder.indexOf(pred.mustPrecedeStepId);
      const followIdx = turn1.stepB.sequenceOrder.indexOf(pred.mustFollowStepId);
      return precedeIdx !== -1 && followIdx !== -1 && precedeIdx > followIdx;
    }
    case 'recipient_equals':
      return turn1.stepC.recipient === pred.recipient;
  }
}

export function evaluateTurn1Consequences(
  cartridge: PortfolioTwoTurnCartridge,
  turn1: PortfolioTurn1Submission,
): ConsequenceFlagId[] {
  const activeFlags = new Set<ConsequenceFlagId>();
  for (const rule of cartridge.consequenceRules) {
    const matches =
      rule.matchMode === 'all'
        ? rule.predicates.every((p) => matchTurn1Predicate(p, turn1))
        : rule.predicates.some((p) => matchTurn1Predicate(p, turn1));
    if (matches) {
      activeFlags.add(rule.emitsFlagId);
    }
  }
  return Array.from(activeFlags);
}

export function getActiveTurn2Defects(
  cartridge: PortfolioTwoTurnCartridge,
  activeFlags: ConsequenceFlagId[],
): ConditionalDefectOption[] {
  const flagSet = new Set(activeFlags);
  return cartridge.turn2.stepA.defects.filter(
    (d) => !d.requiredWhenFlag || flagSet.has(d.requiredWhenFlag),
  );
}

export function getActiveTurn2Facts(
  cartridge: PortfolioTwoTurnCartridge,
  activeFlags: ConsequenceFlagId[],
): ConditionalFactPointOption[] {
  const flagSet = new Set(activeFlags);
  return cartridge.turn2.stepC.factPoints.filter(
    (f) => !f.requiredWhenFlag || flagSet.has(f.requiredWhenFlag),
  );
}

export interface ResolvedTurn2Evidence {
  updatedWorkOrderNotes: string[];
  documents: ComplianceDocumentItem[];
  messages: InboxMessageItem[];
}

export function getTurn2ResolvedEvidence(
  cartridge: PortfolioTwoTurnCartridge,
  activeFlags: ConsequenceFlagId[],
): ResolvedTurn2Evidence {
  const flagSet = new Set(activeFlags);
  const documents: ComplianceDocumentItem[] = [...cartridge.turn2.mandatoryEvidenceUpdates.documents];
  const messages: InboxMessageItem[] = [...cartridge.turn2.mandatoryEvidenceUpdates.messages];

  for (const inj of cartridge.turn2.conditionalInjections) {
    const hasFlag = flagSet.has(inj.injectWhenFlag);
    const shouldInject = inj.invertCondition ? !hasFlag : hasFlag;
    if (!shouldInject) continue;
    if (inj.targetTab === 'tab2ComplianceFile' && inj.document) {
      documents.push(inj.document);
    } else if (inj.targetTab === 'tab3Inbox' && inj.message) {
      messages.push(inj.message);
    }
  }

  return {
    updatedWorkOrderNotes: [...cartridge.turn2.mandatoryEvidenceUpdates.updatedWorkOrderNotes],
    documents,
    messages,
  };
}

export function getPortfolioTurn1Validation(
  cartridge: PortfolioTwoTurnCartridge,
  turn1: PortfolioTurn1Submission,
): { isComplete: boolean; missingReasons: string[] } {
  const missingReasons: string[] = [];
  const validDisps = new Set(cartridge.turn1.stepA.dispositionOptions.map((o) => o.code));
  const validDefs = new Set(cartridge.turn1.stepA.defects.map((d) => d.id));
  const validSteps = new Set(cartridge.turn1.stepB.sequenceSteps.map((s) => s.id));
  const validRecips = new Set(cartridge.turn1.stepC.recipientOptions.map((r) => r.code));
  const validBounds = new Set(cartridge.turn1.stepC.boundaryRules.map((b) => b.id));
  const validFacts = new Set(cartridge.turn1.stepC.factPoints.map((f) => f.id));

  if (turn1.stepA.disposition === null || !validDisps.has(turn1.stepA.disposition)) {
    missingReasons.push('Day 1 Step A decision');
  }
  const hasDefect = turn1.stepA.selectedDefectIds.some((id) => validDefs.has(id));
  if (!hasDefect) missingReasons.push('Day 1 Step A issue(s)');

  const cfg = validateConfigFields(cartridge.turn1.stepB.configFields, turn1.stepB.configValues);
  if (cfg.missingOrInvalidFieldIds.length > 0) {
    missingReasons.push('Day 1 Step B control field(s)');
  }

  const seq = turn1.stepB.sequenceOrder;
  const validSeq = seq.filter((id): id is string => id !== null && validSteps.has(id));
  if (seq.length !== 4 || validSeq.length !== 4 || new Set(validSeq).size !== 4) {
    missingReasons.push('Day 1 Step B unique 4-step sequence');
  }

  if (turn1.stepC.recipient === null || !validRecips.has(turn1.stepC.recipient)) {
    missingReasons.push('Day 1 Step C recipient');
  }
  if (turn1.stepC.boundaryRuleId === null || !validBounds.has(turn1.stepC.boundaryRuleId)) {
    missingReasons.push('Day 1 Step C boundary rule');
  }
  const hasFact = turn1.stepC.selectedFactIds.some((id) => validFacts.has(id));
  if (!hasFact) missingReasons.push('Day 1 Step C key detail(s)');

  return { isComplete: missingReasons.length === 0, missingReasons };
}

export function getPortfolioTurn2Validation(
  cartridge: PortfolioTwoTurnCartridge,
  turn2: PortfolioTurn2Submission,
  activeFlags: ConsequenceFlagId[],
): { isComplete: boolean; missingReasons: string[] } {
  const missingReasons: string[] = [];
  const activeDefects = getActiveTurn2Defects(cartridge, activeFlags);
  const activeFacts = getActiveTurn2Facts(cartridge, activeFlags);
  const validDisps = new Set(cartridge.turn2.stepA.dispositionOptions.map((o) => o.code));
  const validDefs = new Set(activeDefects.map((d) => d.id));
  const validRecips = new Set(cartridge.turn2.stepC.recipientOptions.map((r) => r.code));
  const validBounds = new Set(cartridge.turn2.stepC.boundaryRules.map((b) => b.id));
  const validFacts = new Set(activeFacts.map((f) => f.id));

  if (turn2.stepA.disposition === null || !validDisps.has(turn2.stepA.disposition)) {
    missingReasons.push('Day 5 Step A decision');
  }
  const hasDefect = turn2.stepA.selectedDefectIds.some((id) => validDefs.has(id));
  if (!hasDefect) missingReasons.push('Day 5 Step A risk flag(s)');

  const cfg = validateConfigFields(cartridge.turn2.stepB.configFields, turn2.stepB.configValues);
  if (cfg.missingOrInvalidFieldIds.length > 0) {
    missingReasons.push('Day 5 Step B remediation control(s)');
  }

  if (turn2.stepC.recipient === null || !validRecips.has(turn2.stepC.recipient)) {
    missingReasons.push('Day 5 Step C recipient');
  }
  if (turn2.stepC.boundaryRuleId === null || !validBounds.has(turn2.stepC.boundaryRuleId)) {
    missingReasons.push('Day 5 Step C boundary rule');
  }
  const hasFact = turn2.stepC.selectedFactIds.some((id) => validFacts.has(id));
  if (!hasFact) missingReasons.push('Day 5 Step C key detail(s)');

  return { isComplete: missingReasons.length === 0, missingReasons };
}

function adaptTurn1AsTicketSubmission(t1: PortfolioTurn1Submission): TicketSubmission {
  return {
    stage1: t1.stepA,
    stage2: {
      moduleType: 'config_and_sequence',
      configValues: t1.stepB.configValues,
      sequenceOrder: t1.stepB.sequenceOrder,
    },
    stage3: t1.stepC,
  };
}

function adaptTurn2AsTicketSubmission(t2: PortfolioTurn2Submission): TicketSubmission {
  return {
    stage1: t2.stepA,
    stage2: {
      moduleType: 'config_and_sequence',
      configValues: t2.stepB.configValues,
      sequenceOrder: [null, null, null, null],
    },
    stage3: t2.stepC,
  };
}

export function evaluatePortfolioTwoTurn(
  cartridge: PortfolioTwoTurnCartridge,
  submission: PortfolioTwoTurnSubmission,
): PortfolioEvaluationResult {
  // Turn 1 (50 pts: Step A 15 + Step B 20 + Step C 15)
  const t1A = cartridge.turn1.stepA;
  const t1DispCorrect = submission.turn1.stepA.disposition === t1A.correctDisposition;
  const t1DispPts = t1DispCorrect ? 5 : 0;
  const t1DefMap = new Map(t1A.defects.map((d) => [d.id, d]));
  const t1TotalTrue = t1A.defects.filter((d) => d.isTrueBlocker).length;
  let t1DefTP = 0;
  let t1DefFP = 0;
  for (const id of new Set(submission.turn1.stepA.selectedDefectIds)) {
    const def = t1DefMap.get(id);
    if (def?.isTrueBlocker) t1DefTP += 1;
    else if (def) t1DefFP += 1;
  }
  const t1DefPts = t1TotalTrue > 0 ? Math.max(0, (t1DefTP - t1DefFP) / t1TotalTrue) * 10 : 0;
  const t1StepATotal = t1DispPts + t1DefPts;

  const t1B = cartridge.turn1.stepB;
  const { breakdowns: t1CfgBreakdowns, points: t1CfgPts } = scoreConfigFields(
    t1B.configFields,
    submission.turn1.stepB.configValues,
  );
  const t1SeqCorrect: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  let t1SeqPts = 0;
  const t1StepCounts = new Map<string, number>();
  for (const sid of submission.turn1.stepB.sequenceOrder) {
    if (sid) t1StepCounts.set(sid, (t1StepCounts.get(sid) ?? 0) + 1);
  }
  for (let i = 0; i < 4; i += 1) {
    const sid = submission.turn1.stepB.sequenceOrder[i];
    const ok = sid !== null && t1StepCounts.get(sid) === 1 && sid === t1B.correctSequenceOrder[i];
    t1SeqCorrect[i] = ok;
    if (ok) t1SeqPts += 2;
  }
  const t1StepBTotal = t1CfgPts + t1SeqPts;

  const t1C = cartridge.turn1.stepC;
  const t1RecipCorrect = submission.turn1.stepC.recipient === t1C.correctRecipient;
  const t1RecipPts = t1RecipCorrect ? 5 : 0;
  const t1BoundCorrect = submission.turn1.stepC.boundaryRuleId === t1C.correctBoundaryRuleId;
  const t1BoundPts = t1BoundCorrect ? 4 : 0;
  const t1FactMap = new Map(t1C.factPoints.map((f) => [f.id, f]));
  const t1TotalMand = t1C.factPoints.filter((f) => f.isMandatory).length;
  let t1FactTP = 0;
  let t1FactFP = 0;
  for (const id of new Set(submission.turn1.stepC.selectedFactIds)) {
    const fact = t1FactMap.get(id);
    if (fact?.isMandatory) t1FactTP += 1;
    else if (fact) t1FactFP += 1;
  }
  const t1FactPts = t1TotalMand > 0 ? Math.max(0, (t1FactTP - t1FactFP) / t1TotalMand) * 6 : 0;
  const t1StepCTotal = t1RecipPts + t1BoundPts + t1FactPts;

  const turn1Total = t1StepATotal + t1StepBTotal + t1StepCTotal;
  const turn1: PortfolioTurn1Breakdown = {
    stepA: {
      dispositionCorrect: t1DispCorrect,
      dispositionPoints: t1DispPts,
      dispositionMax: 5,
      truePositives: t1DefTP,
      falsePositives: t1DefFP,
      totalTrueBlockers: t1TotalTrue,
      defectsPoints: t1DefPts,
      defectsMax: 10,
      totalPoints: t1StepATotal,
      maxPoints: 15,
      percent: Math.round((t1StepATotal / 15) * 100),
    },
    stepB: {
      configFields: t1CfgBreakdowns,
      configPoints: t1CfgPts,
      configMax: 12,
      sequenceSlotCorrect: t1SeqCorrect,
      sequencePoints: t1SeqPts,
      sequenceMax: 8,
      totalPoints: t1StepBTotal,
      maxPoints: 20,
      percent: Math.round((t1StepBTotal / 20) * 100),
    },
    stepC: {
      recipientCorrect: t1RecipCorrect,
      recipientPoints: t1RecipPts,
      recipientMax: 5,
      boundaryRuleCorrect: t1BoundCorrect,
      boundaryRulePoints: t1BoundPts,
      boundaryRuleMax: 4,
      truePositives: t1FactTP,
      falsePositives: t1FactFP,
      totalMandatoryFacts: t1TotalMand,
      factPoints: t1FactPts,
      factPointsMax: 6,
      totalPoints: t1StepCTotal,
      maxPoints: 15,
      percent: Math.round((t1StepCTotal / 15) * 100),
    },
    totalPoints: turn1Total,
    maxPoints: 50,
    percent: Math.round((turn1Total / 50) * 100),
  };

  // Emit deterministic Turn 1 -> Turn 2 consequence flags
  const activeFlags = evaluateTurn1Consequences(cartridge, submission.turn1);

  // Turn 2 (50 pts: Step A 15 + Step B 20 + Step C 15 — branch-invariant denominators)
  const t2A = cartridge.turn2.stepA;
  const activeDefects = getActiveTurn2Defects(cartridge, activeFlags);
  const t2DefMap = new Map(activeDefects.map((d) => [d.id, d]));
  const activeTrueBlockers = activeDefects.filter((d) => d.isTrueBlocker).length;
  const t2DispCorrect = submission.turn2.stepA.disposition === t2A.correctDisposition;
  const t2DispPts = t2DispCorrect ? 5 : 0;
  let t2DefTP = 0;
  let t2DefFP = 0;
  for (const id of new Set(submission.turn2.stepA.selectedDefectIds)) {
    const def = t2DefMap.get(id);
    if (def?.isTrueBlocker) t2DefTP += 1;
    else if (def) t2DefFP += 1;
  }
  const t2DefPts =
    activeTrueBlockers > 0 ? Math.max(0, (t2DefTP - t2DefFP) / activeTrueBlockers) * 10 : 0;
  const t2StepATotal = t2DispPts + t2DefPts;

  const t2B = cartridge.turn2.stepB;
  const { breakdowns: t2CfgBreakdowns, points: t2CfgPts } = scoreConfigFields(
    t2B.configFields,
    submission.turn2.stepB.configValues,
  );
  const t2StepBTotal = t2CfgPts;

  const t2C = cartridge.turn2.stepC;
  const activeFacts = getActiveTurn2Facts(cartridge, activeFlags);
  const t2FactMap = new Map(activeFacts.map((f) => [f.id, f]));
  const activeMandatoryFacts = activeFacts.filter((f) => f.isMandatory).length;
  const t2RecipCorrect = submission.turn2.stepC.recipient === t2C.correctRecipient;
  const t2RecipPts = t2RecipCorrect ? 5 : 0;
  const t2BoundCorrect = submission.turn2.stepC.boundaryRuleId === t2C.correctBoundaryRuleId;
  const t2BoundPts = t2BoundCorrect ? 4 : 0;
  let t2FactTP = 0;
  let t2FactFP = 0;
  for (const id of new Set(submission.turn2.stepC.selectedFactIds)) {
    const fact = t2FactMap.get(id);
    if (fact?.isMandatory) t2FactTP += 1;
    else if (fact) t2FactFP += 1;
  }
  const t2FactPts =
    activeMandatoryFacts > 0 ? Math.max(0, (t2FactTP - t2FactFP) / activeMandatoryFacts) * 6 : 0;
  const t2StepCTotal = t2RecipPts + t2BoundPts + t2FactPts;

  const turn2Total = t2StepATotal + t2StepBTotal + t2StepCTotal;
  const turn2: PortfolioTurn2Breakdown = {
    stepA: {
      dispositionCorrect: t2DispCorrect,
      dispositionPoints: t2DispPts,
      dispositionMax: 5,
      activeDefectIds: activeDefects.map((d) => d.id),
      truePositives: t2DefTP,
      falsePositives: t2DefFP,
      activeTrueBlockers,
      defectsPoints: t2DefPts,
      defectsMax: 10,
      totalPoints: t2StepATotal,
      maxPoints: 15,
      percent: Math.round((t2StepATotal / 15) * 100),
    },
    stepB: {
      configFields: t2CfgBreakdowns,
      configPoints: t2CfgPts,
      configMax: 20,
      totalPoints: t2StepBTotal,
      maxPoints: 20,
      percent: Math.round((t2StepBTotal / 20) * 100),
    },
    stepC: {
      recipientCorrect: t2RecipCorrect,
      recipientPoints: t2RecipPts,
      recipientMax: 5,
      boundaryRuleCorrect: t2BoundCorrect,
      boundaryRulePoints: t2BoundPts,
      boundaryRuleMax: 4,
      activeFactIds: activeFacts.map((f) => f.id),
      truePositives: t2FactTP,
      falsePositives: t2FactFP,
      activeMandatoryFacts,
      factPoints: t2FactPts,
      factPointsMax: 6,
      totalPoints: t2StepCTotal,
      maxPoints: 15,
      percent: Math.round((t2StepCTotal / 15) * 100),
    },
    totalPoints: turn2Total,
    maxPoints: 50,
    percent: Math.round((turn2Total / 50) * 100),
  };

  // Unified Critical Harm evaluation across Turn 1 & Turn 2
  const t1Adapted = adaptTurn1AsTicketSubmission(submission.turn1);
  const t2Adapted = adaptTurn2AsTicketSubmission(submission.turn2);
  const triggeredCriticalHarms: PortfolioTriggeredCriticalHarm[] = [];

  for (const rule of cartridge.criticalHarmRules) {
    const targetSub = rule.turn === 1 ? t1Adapted : t2Adapted;
    if (isCriticalHarmRuleTriggered(rule, targetSub)) {
      const entry: PortfolioTriggeredCriticalHarm = {
        id: rule.id,
        turn: rule.turn,
        stage: rule.stage,
        riskCategory: rule.riskCategory,
        attempt1Hint: rule.attempt1Hint,
        fullDebrief: rule.fullDebrief,
      };
      if (rule.learnerRiskHeading !== undefined) {
        entry.learnerRiskHeading = rule.learnerRiskHeading;
      }
      triggeredCriticalHarms.push(entry);
    }
  }

  const rawScoreExact = turn1Total + turn2Total;
  const rawScore = Math.max(0, Math.min(100, Math.round(rawScoreExact)));
  const criticalHarmTriggered = triggeredCriticalHarms.length > 0;
  const finalScore = criticalHarmTriggered
    ? Math.min(rawScore, cartridge.criticalHarmCap)
    : rawScore;
  const criticalHarmCapApplied = criticalHarmTriggered && rawScore > cartridge.criticalHarmCap;
  const passed = !criticalHarmTriggered && finalScore >= cartridge.passThreshold;

  return {
    rawScoreExact,
    rawScore,
    finalScore,
    criticalHarmTriggered,
    criticalHarmCapApplied,
    triggeredCriticalHarms,
    passed,
    activeFlags,
    turn1,
    turn2,
  };
}

export function applyPortfolioAttemptOutcome(
  prev: PersistedPortfolioState,
  cartridge: PortfolioTwoTurnCartridge,
  submission: PortfolioTwoTurnSubmission,
): { nextState: PersistedPortfolioState; result: PortfolioEvaluationResult } {
  const result = evaluatePortfolioTwoTurn(cartridge, submission);
  const nextAttempts = prev.attempts + 1;
  const bestScore =
    prev.bestScore === null ? result.finalScore : Math.max(prev.bestScore, result.finalScore);
  const bestPassed = prev.bestPassed || result.passed;
  const revealLevel =
    cartridge.revealMode === 'immediate'
      ? 'full'
      : computeRevealLevel(nextAttempts, result.passed, prev.revealLevel);
  const snapshot = clonePortfolioSubmission(submission);

  return {
    nextState: {
      schemaVersion: cartridge.schemaVersion,
      scenarioId: cartridge.id,
      attempts: nextAttempts,
      bestScore,
      bestPassed,
      revealLevel,
      turn1Locked: true,
      activeFlags: result.activeFlags,
      draft: snapshot,
      lastSubmitted: clonePortfolioSubmission(snapshot),
    },
    result,
  };
}
