import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  isBatchTriageSpec,
  isConfigAndSequenceSpec,
  isConfigAndSequenceSubmission,
  isFormAuditSpec,
  type DispositionCode,
  type EvaluationResult,
  type RecipientCode,
  type RevealLevel,
  type Stage2ConfigField,
  type TicketCartridge,
  type TicketSubmission,
} from '../domain/schema';

interface ResultsPanelProps {
  cartridge: TicketCartridge;
  result: EvaluationResult;
  submitted: TicketSubmission;
  attempts: number;
  bestScore: number | null;
  bestPassed: boolean;
  revealLevel: RevealLevel;
  onReturnToForm: () => void;
}

function formatConfigAnswer(field: Stage2ConfigField, value: string | number | null): string {
  if (value === null || value === undefined) return 'Not answered';
  if (field.controlType === 'number') {
    const num = typeof value === 'number' ? value : Number(value);
    return `${field.prefix ?? ''}${num.toLocaleString('en-AU')}${field.suffix ?? ''}`;
  }
  const opt = field.options.find((o) => o.id === value);
  return opt ? opt.label : String(value);
}

function formatExpectedConfigAnswer(field: Stage2ConfigField): string {
  if (field.controlType === 'number') {
    return `${field.prefix ?? ''}${field.correctValue.toLocaleString('en-AU')}${field.suffix ?? ''}`;
  }
  const opt = field.options.find((o) => o.id === field.correctOptionId);
  return opt ? opt.label : field.correctOptionId;
}

export function ResultsPanel({
  cartridge,
  result,
  submitted,
  attempts,
  bestScore,
  bestPassed,
  revealLevel,
  onReturnToForm,
}: ResultsPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'fallback'>('idle');

  const { stage1, stage2, stage3 } = cartridge.stages;
  const isFullReveal = revealLevel === 'full';
  const bestScoreHigherThanCurrent = bestScore !== null && bestScore > result.finalScore;

  const resolveDispositionLabel = (code: DispositionCode | null): string => {
    if (!code) return 'None selected';
    return stage1.dispositionOptions.find((o) => o.code === code)?.label ?? code;
  };

  const resolveRecipientLabel = (code: RecipientCode | null): string => {
    if (!code) return 'None selected';
    return stage3.recipientOptions.find((o) => o.code === code)?.label ?? code;
  };

  const resolveBoundaryRuleLabel = (ruleId: string | null): string => {
    if (!ruleId) return 'None selected';
    return stage3.boundaryRules.find((b) => b.id === ruleId)?.label ?? ruleId;
  };

  const handleCopyModelNote = async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(stage3.modelEscalationNote);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('fallback');
      window.setTimeout(() => setCopyStatus('idle'), 3500);
    }
  };

  return (
    <section
      aria-label="Your Results and Feedback"
      className="wb-pane flex flex-col lg:h-full lg:min-h-0"
    >
      {/* Top Sub-Header */}
      <div className="wb-pane-subheader h-11 px-5 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Your Results
          </h2>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <span className="wb-tabular text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
            Attempt {attempts}
          </span>
        </div>

        <button
          type="button"
          onClick={onReturnToForm}
          className="wb-btn-secondary inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isFullReveal ? 'Revise & Try Again' : 'Revise & Start Attempt 2'}</span>
        </button>
      </div>

      {/* Scrollable Results Content */}
      <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Outcome Summary Card */}
        <div
          className={`rounded-[var(--radius-md)] p-4 ${
            result.passed ? 'wb-status-pass' : 'wb-status-fail'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2">
                {result.passed ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                <span className="text-base font-bold">
                  {result.passed ? 'Passed' : 'Not Passed Yet'}
                </span>
              </div>
              <p className="text-xs opacity-90">
                Pass mark: {cartridge.passThreshold}% · No serious compliance mistakes
              </p>
            </div>

            <div className="text-right">
              <div className="wb-tabular text-3xl font-bold leading-none">
                {result.finalScore}%
              </div>
              {result.criticalHarmCapApplied && (
                <div className="wb-tabular text-xs font-semibold mt-1 whitespace-nowrap">
                  Score before cap: {result.rawScore}% → Capped at {cartridge.criticalHarmCap}%
                </div>
              )}
            </div>
          </div>

          {/* Best-Score-Wins Strip */}
          {bestScore !== null && (
            <div className="mt-3 pt-2.5 border-t border-current/20 flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
              <span className="wb-tabular whitespace-nowrap">
                Best Recorded Score: <strong>{bestScore}%</strong> (
                {bestPassed ? 'Passed' : 'Not Passed'})
              </span>
              {bestScoreHigherThanCurrent && (
                <span className="wb-tabular whitespace-nowrap">
                  Your higher earlier score of {bestScore}% is saved.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Serious Compliance Risk Banner */}
        {result.criticalHarmTriggered && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[var(--status-fail-border)] overflow-hidden"
          >
            <div className="wb-status-harm-banner px-4 py-2.5 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold tracking-wide">
                Serious Compliance Risk Caught — Score Capped at {cartridge.criticalHarmCap}%
              </span>
            </div>
            {result.criticalHarmCapApplied && (
              <div className="bg-[var(--status-fail-bg)] border-b border-[var(--status-fail-border)] px-4 py-2.5 text-xs leading-relaxed text-[var(--status-fail-text)]">
                <strong>Why was my score capped?</strong> In real Australian financial planning
                offices, even one major compliance mistake stops a file from passing—even if
                everything else was right. Fix the flagged step below and try again.
              </div>
            )}
            <div className="bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] px-4">
              {result.triggeredCriticalHarms.map((harm) => (
                <div key={harm.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="wb-mono text-xs font-bold text-[var(--status-fail-text)] whitespace-nowrap">
                      Step {harm.stage}
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      {harm.learnerRiskHeading ?? harm.riskCategory}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {isFullReveal ? harm.fullDebrief : harm.attempt1Hint}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3-Step Score Cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            {
              title: 'Step 1',
              subtitle: 'Can We Proceed?',
              percent: result.stage1.percent,
              points: `${Math.round(result.stage1.totalPoints * 10) / 10} / ${result.stage1.maxPoints} pts`,
            },
            {
              title: 'Step 2',
              subtitle: isBatchTriageSpec(stage2)
                ? 'Sort & Handle Items'
                : isFormAuditSpec(stage2)
                  ? 'Draft Form Check'
                  : 'Plan Actions & Order',
              percent: result.stage2.percent,
              points: `${Math.round(result.stage2.totalPoints * 10) / 10} / ${result.stage2.maxPoints} pts`,
            },
            {
              title: 'Step 3',
              subtitle: 'Who to Notify',
              percent: result.stage3.percent,
              points: `${Math.round(result.stage3.totalPoints * 10) / 10} / ${result.stage3.maxPoints} pts`,
            },
          ].map((sec) => (
            <div
              key={sec.title}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2.5"
            >
              <div className="text-xs font-semibold text-[var(--brand-primary)]">{sec.title}</div>
              <div className="wb-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
                {sec.percent}%
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">{sec.subtitle}</div>
              {isFullReveal && (
                <div className="wb-tabular text-[11px] font-medium text-[var(--text-secondary)] mt-1">
                  {sec.points}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Progressive Reveal: Attempt 1 Anti-Spoiler Lock vs Full Plain-English Debrief */}
        {!isFullReveal ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface-tint)] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Lock
                className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                  First Attempt Feedback — Try Once More to Unlock Full Answers
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                  To help you build real file-checking habits, exact answers and the sample message
                  stay hidden on your first try. Use the hints above and the Client File on the left
                  to adjust your answers, then submit Attempt 2 to unlock full item-by-item
                  feedback.
                </p>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={onReturnToForm}
                className="wb-btn-primary rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Revise &amp; Start Attempt 2
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* Full Debrief — Step 1 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                Step 1 Review: Can We Proceed?
              </h3>

              {/* 1A Action Decision */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                    1A. Action Decision
                  </span>
                  <span
                    className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-xs font-semibold min-w-[92px] text-center whitespace-nowrap ${
                      result.stage1.dispositionCorrect ? 'wb-status-pass' : 'wb-status-fail'
                    }`}
                  >
                    {result.stage1.dispositionCorrect ? 'Correct · 10/10' : 'Incorrect · 0/10'}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                  <div>
                    Your choice:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {resolveDispositionLabel(submitted.stage1.disposition)}
                    </strong>
                  </div>
                  {!result.stage1.dispositionCorrect && (
                    <div>
                      Expected:{' '}
                      <strong className="text-[var(--brand-primary)]">
                        {resolveDispositionLabel(stage1.correctDisposition)}
                      </strong>
                    </div>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)] pt-1">
                  {stage1.dispositionDebrief}
                </p>
              </div>

              {/* 1B Issues Found in the File */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    1B. Issues Found in the File
                  </span>
                  <span className="wb-tabular whitespace-nowrap">
                    {result.stage1.truePositives} of {result.stage1.totalTrueBlockers} real issues
                    caught · {result.stage1.falsePositives} extra ticked ·{' '}
                    {Math.round(result.stage1.defectsPoints * 10) / 10}/20 pts
                  </span>
                </div>

                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                  {stage1.defects.map((defect) => {
                    const selected = submitted.stage1.selectedDefectIds.includes(defect.id);
                    const matched = selected === defect.isTrueBlocker;
                    return (
                      <div key={defect.id} className="p-3 space-y-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-[13px] font-medium text-[var(--text-primary)] flex-1">
                            {defect.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[116px] text-center whitespace-nowrap shrink-0 ${
                              matched ? 'wb-status-pass' : 'wb-status-fail'
                            }`}
                          >
                            {defect.isTrueBlocker
                              ? selected
                                ? 'Real Issue Caught ✓'
                                : 'Missed Issue'
                              : selected
                                ? 'Not an Issue'
                                : 'Correctly Left Out ✓'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {defect.debriefExplanation}
                        </p>
                        <div className="text-[11px] font-medium text-[var(--brand-secondary)]">
                          Where to check: {defect.evidenceAnchor}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Full Debrief — Step 2 (Batch Triage Table) */}
            {isBatchTriageSpec(stage2) && result.stage2.moduleType === 'batch_triage_table' && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                  Step 2 Review: {stage2.sectionTitle}
                </h3>

                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                  {stage2.rows.map((row) => {
                    const rowResult =
                      result.stage2.moduleType === 'batch_triage_table'
                        ? result.stage2.rows.find((r) => r.rowId === row.id)
                        : undefined;
                    const earned = rowResult?.earnedPoints ?? 0;
                    const max = rowResult?.maxPoints ?? 0;
                    const statusClass =
                      earned === max
                        ? 'wb-status-pass'
                        : earned > 0
                          ? 'wb-status-warn'
                          : 'wb-status-fail';

                    return (
                      <div key={row.id} className="p-3 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] flex-1">
                            {row.learnerLabel}
                          </span>
                          <span
                            className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[78px] text-center whitespace-nowrap shrink-0 ${statusClass}`}
                          >
                            {earned}/{max} pts
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {stage2.columns.map((col) => {
                            const cell = rowResult?.cells[col.id];
                            const submittedLabel =
                              col.options.find((o) => o.id === cell?.submittedOptionId)
                                ?.learnerLabel ?? 'Not selected';
                            const expectedLabel =
                              col.options.find((o) => o.id === cell?.correctOptionId)
                                ?.learnerLabel ?? '';
                            const cellOk = cell?.isCorrect ?? false;

                            return (
                              <div
                                key={col.id}
                                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2 space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold text-[var(--text-muted)]">
                                    {col.learnerLabel}
                                  </span>
                                  <span
                                    className={`wb-tabular font-semibold ${
                                      cellOk
                                        ? 'text-[var(--status-pass-text)]'
                                        : 'text-[var(--status-fail-text)]'
                                    }`}
                                  >
                                    {cell?.earnedPoints ?? 0}/{cell?.maxPoints ?? 0}
                                  </span>
                                </div>
                                <div className="text-[var(--text-primary)]">
                                  <strong>Your choice:</strong> {submittedLabel}
                                </div>
                                {!cellOk && (
                                  <div className="text-[var(--brand-primary)]">
                                    <strong>Expected:</strong> {expectedLabel}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {row.debriefExplanation}
                        </p>
                        <div className="text-[11px] font-medium text-[var(--brand-secondary)]">
                          Where to check: {row.evidenceAnchor}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full Debrief — Step 2 (Form Audit Inspector) */}
            {isFormAuditSpec(stage2) && result.stage2.moduleType === 'form_audit_inspector' && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                  Step 2 Review: {stage2.sectionTitle}
                </h3>

                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                  {stage2.items.map((item) => {
                    const itemResult =
                      result.stage2.moduleType === 'form_audit_inspector'
                        ? result.stage2.items.find((r) => r.itemId === item.id)
                        : undefined;
                    const earned = itemResult?.earnedPoints ?? 0;
                    const max = itemResult?.maxPoints ?? 0;
                    const statusClass =
                      earned === max
                        ? 'wb-status-pass'
                        : earned > 0
                          ? 'wb-status-warn'
                          : 'wb-status-fail';

                    const submittedStatusText =
                      itemResult?.submittedStatus === 'ok'
                        ? stage2.passOptionLabel
                        : itemResult?.submittedStatus === 'flag'
                          ? `${stage2.flagOptionLabel} — ${
                              item.reasonOptions.find((r) => r.id === itemResult.submittedReasonId)
                                ?.learnerLabel ?? 'No reason selected'
                            }`
                          : 'Not answered';

                    const expectedText = item.isDefect
                      ? `${stage2.flagOptionLabel} — ${
                          item.reasonOptions.find((r) => r.id === item.correctReasonId)
                            ?.learnerLabel ?? ''
                        }`
                      : stage2.passOptionLabel;

                    return (
                      <div key={item.id} className="p-3 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {item.learnerLabel}
                            </div>
                            <div className="text-xs text-[var(--text-muted)] wb-tabular">
                              Draft value: {item.submittedFormValue}
                            </div>
                          </div>
                          <span
                            className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[78px] text-center whitespace-nowrap shrink-0 ${statusClass}`}
                          >
                            {earned}/{max} pts
                          </span>
                        </div>

                        <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                          <div>
                            Your decision:{' '}
                            <strong className="text-[var(--text-primary)]">
                              {submittedStatusText}
                            </strong>
                          </div>
                          {earned < max && (
                            <div>
                              Expected:{' '}
                              <strong className="text-[var(--brand-primary)]">
                                {expectedText}
                              </strong>
                            </div>
                          )}
                        </div>

                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.debriefExplanation}
                        </p>
                        <div className="text-[11px] font-medium text-[var(--brand-secondary)]">
                          Where to check: {item.evidenceAnchor}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Full Debrief — Step 2 */}
            {isConfigAndSequenceSpec(stage2) &&
              result.stage2.moduleType === 'config_and_sequence' &&
              isConfigAndSequenceSubmission(submitted.stage2) && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                    Step 2 Review: Actions &amp; Order
                  </h3>

                  <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                    {stage2.configFields.map((field) => {
                      const s2Result = result.stage2;
                      const fieldBreakdown =
                        s2Result.moduleType === 'config_and_sequence'
                          ? s2Result.configFields.find((f) => f.fieldId === field.id)
                          : undefined;
                      const isCorrect = fieldBreakdown?.isCorrect ?? false;
                      return (
                        <div key={field.id} className="p-3 space-y-1.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[var(--text-primary)] flex-1">
                              {field.label}
                            </span>
                            <span
                              className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[78px] text-center whitespace-nowrap shrink-0 ${
                                isCorrect ? 'wb-status-pass' : 'wb-status-fail'
                              }`}
                            >
                              {fieldBreakdown?.earnedPoints ?? 0}/{field.points} pts
                            </span>
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                            <div>
                              Your answer:{' '}
                              <strong className="text-[var(--text-primary)]">
                                {formatConfigAnswer(field, fieldBreakdown?.submittedValue ?? null)}
                              </strong>
                            </div>
                            {!isCorrect && (
                              <div>
                                Expected:{' '}
                                <strong className="text-[var(--brand-primary)]">
                                  {formatExpectedConfigAnswer(field)}
                                </strong>
                              </div>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            {field.debriefExplanation}
                          </p>
                          <div className="text-[11px] font-medium text-[var(--brand-secondary)]">
                            Where to check: {field.evidenceAnchor}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order of Steps (1st to 4th) */}
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Order of Steps (1st to 4th)
                      </span>
                      <span className="wb-tabular text-xs font-semibold text-[var(--brand-primary)] whitespace-nowrap">
                        {result.stage2.sequencePoints} / 20 pts
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {([0, 1, 2, 3] as const).map((slotIdx) => {
                        const s2Result = result.stage2;
                        const s2Sub = submitted.stage2;
                        if (
                          s2Result.moduleType !== 'config_and_sequence' ||
                          !isConfigAndSequenceSubmission(s2Sub)
                        ) {
                          return null;
                        }
                        const correctId = stage2.correctSequenceOrder[slotIdx];
                        const submittedId = s2Sub.sequenceOrder[slotIdx];
                        const correctStep = stage2.sequenceSteps.find((s) => s.id === correctId);
                        const submittedStep = stage2.sequenceSteps.find((s) => s.id === submittedId);
                        const slotOk = s2Result.sequenceSlotCorrect[slotIdx];

                        return (
                          <div
                            key={slotIdx}
                            className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="wb-mono font-bold text-[var(--brand-primary)]">
                                Step {slotIdx + 1}
                              </span>
                              <span
                                className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold whitespace-nowrap ${
                                  slotOk ? 'wb-status-pass' : 'wb-status-fail'
                                }`}
                              >
                                {slotOk ? 'Correct Position (+5 pts)' : 'Wrong Position (0 pts)'}
                              </span>
                            </div>
                            <div className="text-[var(--text-primary)]">
                              <strong>Correct:</strong> {correctStep?.label}
                            </div>
                            {!slotOk && (
                              <div className="text-[var(--text-muted)]">
                                <strong>Your choice:</strong> {submittedStep?.label ?? 'Not chosen'}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {stage2.sequenceDebrief}
                    </p>
                  </div>
                </div>
              )}

            {/* Full Debrief — Step 3 */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                Step 3 Review: Who to Notify &amp; What to Say
              </h3>

              {/* 3A Who to Notify & 3B Team Role & Rule */}
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                <div className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      3A. Who to Notify
                    </span>
                    <span
                      className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[78px] text-center whitespace-nowrap ${
                        result.stage3.recipientCorrect ? 'wb-status-pass' : 'wb-status-fail'
                      }`}
                    >
                      {result.stage3.recipientPoints}/8 pts
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                    <div>
                      Your choice:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {resolveRecipientLabel(submitted.stage3.recipient)}
                      </strong>
                    </div>
                    {!result.stage3.recipientCorrect && (
                      <div>
                        Expected:{' '}
                        <strong className="text-[var(--brand-primary)]">
                          {resolveRecipientLabel(stage3.correctRecipient)}
                        </strong>
                      </div>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] pt-0.5">
                    {stage3.recipientDebrief}
                  </p>
                </div>

                <div className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      3B. Team Role &amp; Rule
                    </span>
                    <span
                      className={`wb-tabular px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[78px] text-center whitespace-nowrap ${
                        result.stage3.boundaryRuleCorrect ? 'wb-status-pass' : 'wb-status-fail'
                      }`}
                    >
                      {result.stage3.boundaryRulePoints}/7 pts
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                    <div>
                      Your answer:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {resolveBoundaryRuleLabel(submitted.stage3.boundaryRuleId)}
                      </strong>
                    </div>
                    {!result.stage3.boundaryRuleCorrect && (
                      <div>
                        Correct rule:{' '}
                        <strong className="text-[var(--brand-primary)]">
                          {resolveBoundaryRuleLabel(stage3.correctBoundaryRuleId)}
                        </strong>
                      </div>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] pt-0.5">
                    {stage3.boundaryRuleDebrief}
                  </p>
                </div>
              </div>

              {/* 3C Key Details to Include */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    3C. Key Details to Include
                  </span>
                  <span className="wb-tabular whitespace-nowrap">
                    {result.stage3.truePositives} of {result.stage3.totalMandatoryFacts} key details
                    included · {result.stage3.falsePositives} extra ticked ·{' '}
                    {Math.round(result.stage3.factPoints * 10) / 10}/10 pts
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                  {stage3.factPoints.map((fp) => {
                    const selected = submitted.stage3.selectedFactIds.includes(fp.id);
                    const matched = selected === fp.isMandatory;
                    return (
                      <div key={fp.id} className="p-3 space-y-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-[13px] font-medium text-[var(--text-primary)] flex-1">
                            {fp.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold min-w-[122px] text-center whitespace-nowrap shrink-0 ${
                              matched ? 'wb-status-pass' : 'wb-status-fail'
                            }`}
                          >
                            {fp.isMandatory
                              ? selected
                                ? 'Key Detail Included ✓'
                                : 'Missed Detail'
                              : selected
                                ? 'Should Leave Out'
                                : 'Correctly Left Out ✓'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {fp.debriefExplanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sample Message You Could Send */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-dark-mint)] bg-[var(--bg-surface-mint-soft)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    Sample Message You Could Send
                  </h4>
                  <button
                    type="button"
                    onClick={handleCopyModelNote}
                    className="wb-btn-secondary inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copyStatus === 'copied' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : copyStatus === 'fallback' ? (
                      <span>Select text to copy</span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Sample Message</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                  {stage3.modelEscalationNote}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
