import { useRef } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardCheck,
  Info,
} from 'lucide-react';
import {
  isBatchTriageSpec,
  isBatchTriageSubmission,
  isConfigAndSequenceSpec,
  isConfigAndSequenceSubmission,
  isFormAuditSpec,
  isFormAuditSubmission,
  type DispositionCode,
  type FormAuditItemDecision,
  type RecipientCode,
  type Stage2ConfigField,
  type SubmissionValidation,
  type TicketCartridge,
  type TicketSubmission,
} from '../domain/schema';
import { BatchTriageTable } from './stage2/BatchTriageTable';
import { FormAuditInspector } from './stage2/FormAuditInspector';

interface ExecutionDeskProps {
  cartridge: TicketCartridge;
  draft: TicketSubmission;
  validation: SubmissionValidation;
  attempts: number;
  hasLastResult: boolean;
  hasViewedAllTabs: boolean;
  saveStatusText: string;
  onChangeDraft: (updater: (prev: TicketSubmission) => TicketSubmission) => void;
  onSubmit: () => void;
  onViewLastResult: () => void;
}

function formatPendingSteps(validation: SubmissionValidation): string {
  if (validation.stage2.unreasonedFlaggedItemIds.length > 0) {
    const firstNudge = validation.missingReasons.find((r) => r.startsWith('You flagged an issue'));
    if (firstNudge) return firstNudge;
  }
  const missingSteps: string[] = [];
  if (!validation.stage1.isComplete) missingSteps.push('Step 1');
  if (!validation.stage2.isComplete) missingSteps.push('Step 2');
  if (!validation.stage3.isComplete) missingSteps.push('Step 3');
  return `Still to finish: ${missingSteps.join(' · ')}`;
}

function formatNumericHelperText(helperText?: string): string {
  if (!helperText) return 'Numbers only, no commas.';
  const trimmed = helperText.trim().replace(/\.$/, '');
  if (/numbers only/i.test(trimmed)) {
    return `${trimmed}.`;
  }
  return `${trimmed} (numbers only, no commas).`;
}

export function ExecutionDesk({
  cartridge,
  draft,
  validation,
  attempts,
  hasLastResult,
  hasViewedAllTabs,
  saveStatusText,
  onChangeDraft,
  onSubmit,
  onViewLastResult,
}: ExecutionDeskProps) {
  const stage1Ref = useRef<HTMLDivElement>(null);
  const stage2Ref = useRef<HTMLDivElement>(null);
  const stage3Ref = useRef<HTMLDivElement>(null);

  const { stage1, stage2, stage3 } = cartridge.stages;

  const scrollToStage = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const setDisposition = (code: DispositionCode) => {
    onChangeDraft((prev) => ({
      ...prev,
      stage1: { ...prev.stage1, disposition: code },
    }));
  };

  const toggleDefect = (defectId: string) => {
    onChangeDraft((prev) => {
      const exists = prev.stage1.selectedDefectIds.includes(defectId);
      const next = exists
        ? prev.stage1.selectedDefectIds.filter((id) => id !== defectId)
        : [...prev.stage1.selectedDefectIds, defectId];
      return {
        ...prev,
        stage1: { ...prev.stage1, selectedDefectIds: next },
      };
    });
  };

  const setConfigValue = (fieldId: string, value: string | number | null) => {
    onChangeDraft((prev) => {
      if (!isConfigAndSequenceSubmission(prev.stage2)) return prev;
      return {
        ...prev,
        stage2: {
          ...prev.stage2,
          configValues: {
            ...prev.stage2.configValues,
            [fieldId]: value,
          },
        },
      };
    });
  };

  const setSequenceSlot = (slotIdx: number, stepId: string | null) => {
    onChangeDraft((prev) => {
      if (!isConfigAndSequenceSubmission(prev.stage2)) return prev;
      const nextOrder: [string | null, string | null, string | null, string | null] = [
        prev.stage2.sequenceOrder[0],
        prev.stage2.sequenceOrder[1],
        prev.stage2.sequenceOrder[2],
        prev.stage2.sequenceOrder[3],
      ];
      nextOrder[slotIdx] = stepId;
      return {
        ...prev,
        stage2: {
          ...prev.stage2,
          sequenceOrder: nextOrder,
        },
      };
    });
  };

  const moveSequenceSlot = (slotIdx: number, direction: -1 | 1) => {
    const targetIdx = slotIdx + direction;
    if (targetIdx < 0 || targetIdx > 3) return;
    onChangeDraft((prev) => {
      if (!isConfigAndSequenceSubmission(prev.stage2)) return prev;
      const nextOrder: [string | null, string | null, string | null, string | null] = [
        prev.stage2.sequenceOrder[0],
        prev.stage2.sequenceOrder[1],
        prev.stage2.sequenceOrder[2],
        prev.stage2.sequenceOrder[3],
      ];
      const temp = nextOrder[slotIdx];
      nextOrder[slotIdx] = nextOrder[targetIdx];
      nextOrder[targetIdx] = temp;
      return {
        ...prev,
        stage2: {
          ...prev.stage2,
          sequenceOrder: nextOrder,
        },
      };
    });
  };

  const setTriageCell = (rowId: string, colId: string, optionId: string | null) => {
    onChangeDraft((prev) => {
      if (!isBatchTriageSubmission(prev.stage2)) return prev;
      return {
        ...prev,
        stage2: {
          ...prev.stage2,
          cellSelections: {
            ...prev.stage2.cellSelections,
            [rowId]: {
              ...(prev.stage2.cellSelections[rowId] ?? {}),
              [colId]: optionId,
            },
          },
        },
      };
    });
  };

  const setAuditItem = (itemId: string, decision: FormAuditItemDecision) => {
    const normalized: FormAuditItemDecision =
      decision.status === 'ok' ? { status: 'ok', reasonId: null } : decision;
    onChangeDraft((prev) => {
      if (!isFormAuditSubmission(prev.stage2)) return prev;
      return {
        ...prev,
        stage2: {
          ...prev.stage2,
          itemDecisions: {
            ...prev.stage2.itemDecisions,
            [itemId]: normalized,
          },
        },
      };
    });
  };

  const setRecipient = (code: RecipientCode) => {
    onChangeDraft((prev) => ({
      ...prev,
      stage3: { ...prev.stage3, recipient: code },
    }));
  };

  const setBoundaryRule = (ruleId: string) => {
    onChangeDraft((prev) => ({
      ...prev,
      stage3: { ...prev.stage3, boundaryRuleId: ruleId },
    }));
  };

  const toggleFactPoint = (factId: string) => {
    onChangeDraft((prev) => {
      const exists = prev.stage3.selectedFactIds.includes(factId);
      const next = exists
        ? prev.stage3.selectedFactIds.filter((id) => id !== factId)
        : [...prev.stage3.selectedFactIds, factId];
      return {
        ...prev,
        stage3: { ...prev.stage3, selectedFactIds: next },
      };
    });
  };

  const renderConfigField = (field: Stage2ConfigField) => {
    const s2Draft = isConfigAndSequenceSubmission(draft.stage2) ? draft.stage2 : null;
    const currentValue = s2Draft?.configValues[field.id] ?? null;
    const isOutOfBounds = validation.stage2.outOfBoundsNumberFieldIds.includes(field.id);

    if (field.controlType === 'select') {
      const selectId = `stage2-field-${field.id}`;
      return (
        <div key={field.id} className="space-y-1.5">
          <label
            htmlFor={selectId}
            className="block text-[13px] font-semibold text-[var(--text-primary)]"
          >
            {field.label}
          </label>
          {field.helperText && (
            <p className="text-xs text-[var(--text-muted)]">{field.helperText}</p>
          )}
          <div className="wb-select-shell">
            <select
              id={selectId}
              value={typeof currentValue === 'string' ? currentValue : ''}
              onChange={(e) =>
                setConfigValue(field.id, e.target.value === '' ? null : e.target.value)
              }
              className="wb-select-native"
            >
              <option value="">{field.placeholder}</option>
              {field.options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[var(--text-muted)] absolute right-3 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      );
    }

    if (field.controlType === 'number') {
      const inputId = `stage2-field-${field.id}`;
      const displayVal = typeof currentValue === 'number' ? String(currentValue) : '';
      return (
        <div key={field.id} className="space-y-1.5">
          <label
            htmlFor={inputId}
            className="block text-[13px] font-semibold text-[var(--text-primary)]"
          >
            {field.label}
          </label>
          <p className="text-xs text-[var(--text-muted)]">
            {formatNumericHelperText(field.helperText)}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex items-center w-56">
              {field.prefix && (
                <span
                  aria-hidden="true"
                  className="absolute left-3 text-sm font-medium text-[var(--text-muted)] select-none"
                >
                  {field.prefix}
                </span>
              )}
              <input
                id={inputId}
                type="number"
                inputMode="numeric"
                min={field.min}
                max={field.max}
                step={field.step}
                value={displayVal}
                placeholder="Enter whole dollars"
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (raw === '') {
                    setConfigValue(field.id, null);
                    return;
                  }
                  const parsed = Number(raw);
                  setConfigValue(field.id, Number.isFinite(parsed) ? parsed : null);
                }}
                aria-invalid={isOutOfBounds}
                className={`wb-input-number wb-tabular w-full py-2 text-sm font-medium ${
                  field.prefix ? 'pl-7' : 'pl-3'
                } ${field.suffix ? 'pr-12' : 'pr-3'}`}
              />
              {field.suffix && (
                <span
                  aria-hidden="true"
                  className="absolute right-3 text-xs font-medium text-[var(--text-muted)] select-none"
                >
                  {field.suffix}
                </span>
              )}
            </div>
            <span className="wb-tabular text-xs text-[var(--text-muted)]">
              Allowed range: {field.prefix ?? ''}
              {field.min.toLocaleString('en-AU')} – {field.prefix ?? ''}
              {field.max.toLocaleString('en-AU')}
            </span>
          </div>
          {isOutOfBounds && (
            <p role="alert" className="text-xs font-medium text-[var(--status-fail-text)]">
              Value must be between {field.prefix ?? ''}
              {field.min.toLocaleString('en-AU')} and {field.prefix ?? ''}
              {field.max.toLocaleString('en-AU')}.
            </p>
          )}
        </div>
      );
    }

    // Radio config field
    return (
      <fieldset key={field.id} className="space-y-2">
        <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
          {field.label}
        </legend>
        {field.helperText && (
          <p className="text-xs text-[var(--text-muted)]">{field.helperText}</p>
        )}
        <div className="space-y-1.5">
          {field.options.map((opt) => {
            const isSelected = currentValue === opt.id;
            return (
              <label
                key={opt.id}
                className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                  isSelected ? 'wb-choice-row-selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name={`stage2-radio-${field.id}`}
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => setConfigValue(field.id, opt.id)}
                  className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                />
                <span className="text-[13px] leading-snug text-[var(--text-primary)]">
                  {opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  };

  const nextAttemptLabel = attempts === 0 ? 'Submit My Decisions' : `Submit Attempt ${attempts + 1}`;

  return (
    <section
      aria-label="Your Action Sheet"
      className="wb-pane flex flex-col lg:h-full lg:min-h-0"
    >
      {/* Pane Sub-Header (Aligned with Left Client File & Rules) */}
      <div className="wb-pane-subheader h-11 px-5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Your Action Sheet
          </h2>
          <span aria-hidden="true" className="text-[var(--border-strong)]">
            ·
          </span>
          <span className="text-xs text-[var(--text-muted)] whitespace-nowrap truncate">
            {saveStatusText}
          </span>
        </div>

        {hasLastResult && (
          <button
            type="button"
            onClick={onViewLastResult}
            className="wb-btn-secondary inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>View Previous Feedback</span>
          </button>
        )}
      </div>

      {/* Step Jump Strip */}
      <nav
        aria-label="Action sheet steps"
        className="h-11 px-5 flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] shrink-0 overflow-x-auto"
      >
        {[
          {
            label: 'Step 1: Can We Proceed?',
            done: validation.stage1.isComplete,
            ref: stage1Ref,
          },
          {
            label: isBatchTriageSpec(stage2)
              ? 'Step 2: Sort Items'
              : isFormAuditSpec(stage2)
                ? 'Step 2: Check Draft Forms'
                : 'Step 2: Plan Actions',
            done: validation.stage2.isComplete,
            ref: stage2Ref,
          },
          {
            label: 'Step 3: Who to Notify',
            done: validation.stage3.isComplete,
            ref: stage3Ref,
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => scrollToStage(item.ref)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] border text-xs font-medium min-w-fit whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              item.done
                ? 'wb-status-pass'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--brand-secondary)]'
            }`}
          >
            {item.done ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
            )}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Scrollable 3-Step Form */}
      <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-7">
        {/* ================= STEP 1 ================= */}
        <div ref={stage1Ref} className="space-y-4 scroll-mt-4">
          <div className="pb-2 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--brand-primary)]">
              Step 1: Can We Proceed?
            </h3>
          </div>

          {!hasViewedAllTabs && (
            <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-3.5 py-2 text-xs text-[var(--text-primary)]">
              <Info
                className="w-3.5 h-3.5 text-[var(--brand-secondary)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-snug">
                Tip: Check <strong>Client Docs</strong> and <strong>Emails &amp; Notes</strong> on
                the left before making your decision.
              </p>
            </div>
          )}

          {/* 1A Disposition Radio Group (Internal EN/PH/FH/RP codes hidden from visible cards) */}
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
              {stage1.prompt}
            </legend>
            <div className="grid grid-cols-1 gap-2">
              {stage1.dispositionOptions.map((opt) => {
                const isSelected = draft.stage1.disposition === opt.code;
                return (
                  <label
                    key={opt.code}
                    className={`wb-choice-row flex items-start gap-3 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                      isSelected ? 'wb-choice-row-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="stage1-disposition"
                      value={opt.code}
                      checked={isSelected}
                      onChange={() => setDisposition(opt.code)}
                      className="mt-1 accent-[var(--brand-primary)] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {opt.label}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                        {opt.helperText}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 1B Blocking Defects Checkboxes */}
          <fieldset className="space-y-2 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                {stage1.defectsPrompt}
              </legend>
              <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
                {draft.stage1.selectedDefectIds.length} ticked
              </span>
            </div>
            <div className="space-y-1.5">
              {stage1.defects.map((defect) => {
                const checked = draft.stage1.selectedDefectIds.includes(defect.id);
                return (
                  <label
                    key={defect.id}
                    className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                      checked ? 'wb-choice-row-selected' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDefect(defect.id)}
                      className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                    />
                    <span className="text-[13px] leading-snug text-[var(--text-primary)]">
                      {defect.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* ================= STEP 2 ================= */}
        <div
          ref={stage2Ref}
          className="space-y-4 pt-4 border-t-2 border-[var(--border-subtle)] scroll-mt-4"
        >
          <div className="pb-2 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--brand-primary)]">
              Step 2: {stage2.sectionTitle}
            </h3>
          </div>

          {/* Anti-Spoiler Notice */}
          <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
            <Info
              className="w-4 h-4 text-[var(--brand-secondary)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{stage2.antiSpoilerNotice}</p>
          </div>

          {/* Polymorphic Stage 2 Primitives */}
          {isBatchTriageSpec(stage2) && isBatchTriageSubmission(draft.stage2) && (
            <BatchTriageTable
              spec={stage2}
              submission={draft.stage2}
              missingCells={validation.stage2.missingTriageCells}
              onChangeCell={setTriageCell}
            />
          )}

          {isFormAuditSpec(stage2) && isFormAuditSubmission(draft.stage2) && (
            <FormAuditInspector
              spec={stage2}
              submission={draft.stage2}
              unreasonedFlaggedItemIds={validation.stage2.unreasonedFlaggedItemIds}
              onChangeItem={setAuditItem}
            />
          )}

          {/* Structured Config Controls */}
          {isConfigAndSequenceSpec(stage2) && isConfigAndSequenceSubmission(draft.stage2) && (
            <>
              <div className="space-y-5">
                {stage2.configFields.map((field) => renderConfigField(field))}
              </div>

              {/* 4-Step Sequence Selector (Dropdowns + Up/Down Buttons, Zero DnD) */}
              <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <div className="space-y-1">
                  <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {stage2.sequencePrompt}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    Choose one action for each step (1st to 4th), or use the arrow buttons to swap them.
                  </p>
                </div>

                <div className="space-y-2">
                  {([0, 1, 2, 3] as const).map((slotIdx) => {
                    const s2Draft = draft.stage2;
                    if (!isConfigAndSequenceSubmission(s2Draft)) return null;
                    const selectedStepId = s2Draft.sequenceOrder[slotIdx];
                    const isDuplicate =
                      selectedStepId !== null &&
                      validation.stage2.duplicateStepIds.includes(selectedStepId);

                    return (
                      <div
                        key={slotIdx}
                        className={`flex items-center gap-2 rounded-[var(--radius-md)] border p-2 ${
                          isDuplicate
                            ? 'border-[var(--status-fail-border)] bg-[var(--status-fail-bg)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]'
                        }`}
                      >
                        <label
                          htmlFor={`stage2-seq-slot-${slotIdx}`}
                          className="wb-mono text-xs font-bold text-[var(--brand-primary)] min-w-[58px] px-1.5 whitespace-nowrap shrink-0"
                        >
                          Step {slotIdx + 1}
                        </label>

                        <div className="wb-select-shell flex-1 min-w-0">
                          <select
                            id={`stage2-seq-slot-${slotIdx}`}
                            aria-label={`Step ${slotIdx + 1} action`}
                            title={
                              stage2.sequenceSteps.find((s) => s.id === selectedStepId)?.label ??
                              `Choose what happens in Step ${slotIdx + 1}`
                            }
                            value={selectedStepId ?? ''}
                            onChange={(e) =>
                              setSequenceSlot(slotIdx, e.target.value === '' ? null : e.target.value)
                            }
                            className="wb-select-native"
                          >
                            <option value="">Choose what happens in Step {slotIdx + 1}...</option>
                            {stage2.sequenceSteps.map((step) => {
                              const assignedSlot = s2Draft.sequenceOrder.findIndex(
                                (id, idx) => id === step.id && idx !== slotIdx,
                              );
                              const suffix =
                                assignedSlot !== -1 ? ` [currently Step ${assignedSlot + 1}]` : '';
                              return (
                                <option key={step.id} value={step.id}>
                                  {step.label}
                                  {suffix}
                                </option>
                              );
                            })}
                          </select>
                          <ChevronDown
                            className="w-4 h-4 text-[var(--text-muted)] absolute right-3 pointer-events-none"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveSequenceSlot(slotIdx, -1)}
                            disabled={slotIdx === 0}
                            aria-label={`Move Step ${slotIdx + 1} up`}
                            title={`Move Step ${slotIdx + 1} up`}
                            className="wb-btn-secondary inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSequenceSlot(slotIdx, 1)}
                            disabled={slotIdx === 3}
                            aria-label={`Move Step ${slotIdx + 1} down`}
                            title={`Move Step ${slotIdx + 1} down`}
                            className="wb-btn-secondary inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {validation.stage2.hasDuplicateSteps && (
                  <div
                    role="alert"
                    className="wb-status-fail flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-xs font-medium"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      You picked the same action twice. Give each of the 4 steps a different action
                      before submitting.
                    </span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ================= STEP 3 ================= */}
        <div
          ref={stage3Ref}
          className="space-y-4 pt-4 border-t-2 border-[var(--border-subtle)] scroll-mt-4"
        >
          <div className="pb-2 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--brand-primary)]">
              Step 3: Who to Notify &amp; What to Say
            </h3>
          </div>

          {/* 3A Target Recipient (Internal CSM/ADV/PP/CL codes hidden from visible cards) */}
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
              {stage3.prompt}
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {stage3.recipientOptions.map((opt) => {
                const isSelected = draft.stage3.recipient === opt.code;
                return (
                  <label
                    key={opt.code}
                    className={`wb-choice-row flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                      isSelected ? 'wb-choice-row-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="stage3-recipient"
                      value={opt.code}
                      checked={isSelected}
                      onChange={() => setRecipient(opt.code)}
                      className="accent-[var(--brand-primary)] shrink-0"
                    />
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 3B Governing Boundary Rule */}
          <fieldset className="space-y-2 pt-2">
            <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
              {stage3.boundaryRulePrompt}
            </legend>
            <div className="space-y-1.5">
              {stage3.boundaryRules.map((rule) => {
                const isSelected = draft.stage3.boundaryRuleId === rule.id;
                return (
                  <label
                    key={rule.id}
                    className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                      isSelected ? 'wb-choice-row-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="stage3-boundary-rule"
                      value={rule.id}
                      checked={isSelected}
                      onChange={() => setBoundaryRule(rule.id)}
                      className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                    />
                    <span className="text-[13px] leading-snug text-[var(--text-primary)]">
                      {rule.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 3C Mandatory Fact Points */}
          <fieldset className="space-y-2 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                {stage3.factPointsPrompt}
              </legend>
              <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
                {draft.stage3.selectedFactIds.length} ticked
              </span>
            </div>
            <div className="space-y-1.5">
              {stage3.factPoints.map((fp) => {
                const checked = draft.stage3.selectedFactIds.includes(fp.id);
                return (
                  <label
                    key={fp.id}
                    className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2.5 cursor-pointer ${
                      checked ? 'wb-choice-row-selected' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFactPoint(fp.id)}
                      className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                    />
                    <span className="text-[13px] leading-snug text-[var(--text-primary)]">
                      {fp.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>

      {/* Sticky Submit Gate Footer inside Right Pane (Concise, Zero Clipping at 1366x768) */}
      <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] shrink-0 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 text-xs">
          {validation.isComplete ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--status-pass-text)] whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>All 3 steps complete — ready to submit.</span>
            </span>
          ) : (
            <span className="font-medium text-[var(--text-secondary)] truncate block">
              {formatPendingSteps(validation)}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!validation.isComplete}
          onClick={onSubmit}
          className="wb-btn-primary rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold min-w-[176px] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {nextAttemptLabel}
        </button>
      </div>
    </section>
  );
}
