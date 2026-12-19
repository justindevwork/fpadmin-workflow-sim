import type {
  CriticalHarmRule,
  EvaluationResult,
  PersistedTicketState,
  RevealLevel,
  Stage1Breakdown,
  Stage2Breakdown,
  Stage2ConfigFieldBreakdown,
  Stage3Breakdown,
  SubmissionValidation,
  TicketCartridge,
  TicketSubmission,
  TriggeredCriticalHarm,
} from './schema';

export function cloneSubmission(submission: TicketSubmission): TicketSubmission {
  return {
    stage1: {
      disposition: submission.stage1.disposition,
      selectedDefectIds: [...submission.stage1.selectedDefectIds],
    },
    stage2: {
      configValues: { ...submission.stage2.configValues },
      sequenceOrder: [
        submission.stage2.sequenceOrder[0],
        submission.stage2.sequenceOrder[1],
        submission.stage2.sequenceOrder[2],
        submission.stage2.sequenceOrder[3],
      ],
    },
    stage3: {
      recipient: submission.stage3.recipient,
      boundaryRuleId: submission.stage3.boundaryRuleId,
      selectedFactIds: [...submission.stage3.selectedFactIds],
    },
  };
}

/**
 * AUD-06 Frozen Submit-Gate Validation:
 * - Stage 1: disposition !== null AND selectedDefectIds.length >= 1
 * - Stage 2: every configField non-null & within numeric bounds (min..max),
 *            AND sequenceOrder contains 4 distinct non-null valid step IDs
 * - Stage 3: recipient !== null AND boundaryRuleId !== null AND selectedFactIds.length >= 1
 */
export function getSubmissionValidation(
  cartridge: TicketCartridge,
  submission: TicketSubmission,
): SubmissionValidation {
  const validDispositions = new Set(cartridge.stages.stage1.dispositionOptions.map((o) => o.code));
  const validDefects = new Set(cartridge.stages.stage1.defects.map((d) => d.id));
  const validStepIds = new Set(cartridge.stages.stage2.sequenceSteps.map((s) => s.id));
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

  const missingOrInvalidFieldIds: string[] = [];
  const outOfBoundsNumberFieldIds: string[] = [];

  for (const field of cartridge.stages.stage2.configFields) {
    const rawVal = submission.stage2.configValues[field.id];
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

  const seq = submission.stage2.sequenceOrder;
  const nonNullValidSteps = seq.filter((id): id is string => id !== null && validStepIds.has(id));
  const hasAllFourSteps = seq.length === 4 && nonNullValidSteps.length === 4;

  const seenSteps = new Set<string>();
  const duplicateSteps = new Set<string>();
  for (const id of nonNullValidSteps) {
    if (seenSteps.has(id)) {
      duplicateSteps.add(id);
    } else {
      seenSteps.add(id);
    }
  }
  const hasDuplicateSteps = duplicateSteps.size > 0;
  const stage2Complete =
    missingOrInvalidFieldIds.length === 0 && hasAllFourSteps && !hasDuplicateSteps;

  const hasRecipient =
    submission.stage3.recipient !== null && validRecipients.has(submission.stage3.recipient);
  const hasBoundaryRule =
    submission.stage3.boundaryRuleId !== null && validBoundaries.has(submission.stage3.boundaryRuleId);
  const validSelectedFacts = Array.from(new Set(submission.stage3.selectedFactIds)).filter((id) =>
    validFacts.has(id),
  );
  const hasAtLeastOneFact = validSelectedFacts.length >= 1;
  const stage3Complete = hasRecipient && hasBoundaryRule && hasAtLeastOneFact;

  const missingReasons: string[] = [];
  if (!hasDisposition) missingReasons.push('Stage 1 disposition');
  if (!hasAtLeastOneDefect) missingReasons.push('Stage 1 blocking defect(s)');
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
      isComplete: stage2Complete,
      missingOrInvalidFieldIds,
      outOfBoundsNumberFieldIds,
      hasAllFourSteps,
      hasDuplicateSteps,
      duplicateStepIds: Array.from(duplicateSteps),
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
      return submission.stage2.configValues[rule.fieldId] === rule.optionId;

    case 'stage2_number_bound': {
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
      const precedeIdx = submission.stage2.sequenceOrder.indexOf(rule.mustPrecedeStepId);
      const followIdx = submission.stage2.sequenceOrder.indexOf(rule.mustFollowStepId);
      if (precedeIdx === -1 || followIdx === -1) {
        return false;
      }
      return precedeIdx > followIdx;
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
      triggered.push({
        id: rule.id,
        stage: rule.stage,
        riskCategory: rule.riskCategory,
        attempt1Hint: rule.attempt1Hint,
        fullDebrief: rule.fullDebrief,
      });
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

  // Stage 2 (45 pts): Config fields (25 pts) + Sequence (20 pts, 5 pts per exact distinct slot)
  const s2Spec = cartridge.stages.stage2;
  const configFieldBreakdowns: Stage2ConfigFieldBreakdown[] = [];
  let configPoints = 0;

  for (const field of s2Spec.configFields) {
    const submittedValue = submission.stage2.configValues[field.id] ?? null;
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
    configPoints += earnedPoints;
    configFieldBreakdowns.push({
      fieldId: field.id,
      isCorrect,
      earnedPoints,
      maxPoints: field.points,
      submittedValue,
    });
  }

  const sequenceSlotCorrect: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  let sequencePoints = 0;
  const stepCounts = new Map<string, number>();
  for (const stepId of submission.stage2.sequenceOrder) {
    if (stepId) {
      stepCounts.set(stepId, (stepCounts.get(stepId) ?? 0) + 1);
    }
  }

  for (let i = 0; i < 4; i += 1) {
    const submittedStep = submission.stage2.sequenceOrder[i];
    const isDistinct = submittedStep !== null && stepCounts.get(submittedStep) === 1;
    const isExactMatch = isDistinct && submittedStep === s2Spec.correctSequenceOrder[i];
    sequenceSlotCorrect[i] = isExactMatch;
    if (isExactMatch) {
      sequencePoints += 5;
    }
  }

  const stage2Total = configPoints + sequencePoints;
  const stage2: Stage2Breakdown = {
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
