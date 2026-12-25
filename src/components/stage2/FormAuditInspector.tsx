import { AlertTriangle, ChevronDown } from 'lucide-react';
import type {
  FormAuditItemDecision,
  Stage2FormAuditSpec,
  Stage2FormAuditSubmission,
} from '../../domain/schema';

interface FormAuditInspectorProps {
  spec: Stage2FormAuditSpec;
  submission: Stage2FormAuditSubmission;
  unreasonedFlaggedItemIds: string[];
  onChangeItem: (itemId: string, decision: FormAuditItemDecision) => void;
}

export function FormAuditInspector({
  spec,
  submission,
  unreasonedFlaggedItemIds,
  onChangeItem,
}: FormAuditInspectorProps) {
  const totalItems = spec.items.length;
  const completedItems = spec.items.filter((item) => {
    const dec = submission.itemDecisions[item.id];
    if (!dec) return false;
    if (dec.status === 'ok') return true;
    return dec.status === 'flag' && dec.reasonId !== null;
  }).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
          {spec.taskInstruction}
        </p>
        <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
          {completedItems} of {totalItems} reviewed
        </span>
      </div>

      <div className="space-y-3">
        {spec.items.map((item, idx) => {
          const decision = submission.itemDecisions[item.id] ?? {
            status: null,
            reasonId: null,
          };
          const isOk = decision.status === 'ok';
          const isFlagged = decision.status === 'flag';
          const needsReason = unreasonedFlaggedItemIds.includes(item.id);
          const selectedReason = item.reasonOptions.find((r) => r.id === decision.reasonId);
          const reasonSelectId = `audit-reason-${item.id}`;

          return (
            <fieldset
              key={item.id}
              className={`rounded-[var(--radius-md)] border p-3.5 space-y-3 bg-[var(--bg-surface)] transition-colors ${
                needsReason
                  ? 'border-[var(--status-warn-border)]'
                  : 'border-[var(--border-subtle)]'
              }`}
            >
              <legend className="sr-only">
                Row {idx + 1}: {item.learnerLabel}
              </legend>

              {/* Printed Draft Form Field Header */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-secondary)]">
                    {item.formSectionLabel}
                  </span>
                  <span className="wb-tabular text-[11px] font-medium text-[var(--text-muted)]">
                    Row {idx + 1} of {totalItems}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {item.learnerLabel}
                </div>
                <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)] wb-tabular">
                  {item.submittedFormValue}
                </div>
                {item.supportingSnippet && (
                  <p className="text-xs text-[var(--text-muted)] leading-snug">
                    {item.supportingSnippet}
                  </p>
                )}
              </div>

              {/* Stacked Radio Choices (Anti-Spoiler Parity Across All Items) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label
                  className={`wb-choice-row flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                    isOk ? 'wb-choice-row-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`audit-status-${item.id}`}
                    checked={isOk}
                    onChange={() => onChangeItem(item.id, { status: 'ok', reasonId: null })}
                    className="accent-[var(--brand-primary)] shrink-0"
                  />
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    {spec.passOptionLabel}
                  </span>
                </label>

                <label
                  className={`wb-choice-row flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                    isFlagged ? 'wb-choice-row-selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`audit-status-${item.id}`}
                    checked={isFlagged}
                    onChange={() =>
                      onChangeItem(item.id, {
                        status: 'flag',
                        reasonId: decision.reasonId,
                      })
                    }
                    className="accent-[var(--brand-primary)] shrink-0"
                  />
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    {spec.flagOptionLabel}
                  </span>
                </label>
              </div>

              {/* Conditional Inline Reason Dropdown inside .wb-select-shell */}
              {isFlagged && (
                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor={reasonSelectId}
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    What needs fixing on this item?
                  </label>
                  <div className="wb-select-shell">
                    <select
                      id={reasonSelectId}
                      value={decision.reasonId ?? ''}
                      title={selectedReason?.learnerLabel ?? spec.reasonSelectPlaceholder}
                      onChange={(e) =>
                        onChangeItem(item.id, {
                          status: 'flag',
                          reasonId: e.target.value === '' ? null : e.target.value,
                        })
                      }
                      className="wb-select-native wb-select-native-compact"
                    >
                      <option value="">{spec.reasonSelectPlaceholder}</option>
                      {item.reasonOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.learnerLabel}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-4 h-4 text-[var(--text-muted)] absolute right-2.5 pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>

                  {needsReason && (
                    <div
                      role="alert"
                      className="wb-status-warn flex items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        You flagged an issue on row {idx + 1}—please pick what needs fixing before
                        submitting.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
