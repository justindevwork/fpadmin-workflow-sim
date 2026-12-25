import { ChevronDown } from 'lucide-react';
import type {
  Stage2BatchTriageSpec,
  Stage2BatchTriageSubmission,
} from '../../domain/schema';

interface BatchTriageTableProps {
  spec: Stage2BatchTriageSpec;
  submission: Stage2BatchTriageSubmission;
  missingCells: Array<{ rowId: string; colId: string }>;
  onChangeCell: (rowId: string, colId: string, optionId: string | null) => void;
}

export function BatchTriageTable({
  spec,
  submission,
  missingCells,
  onChangeCell,
}: BatchTriageTableProps) {
  const [col0, col1] = spec.columns;
  const totalCells = spec.rows.length * 2;
  const completedCells = totalCells - missingCells.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
          {spec.taskInstruction}
        </p>
        <span className="wb-tabular text-xs text-[var(--text-muted)] whitespace-nowrap">
          {completedCells} of {totalCells} choices made
        </span>
      </div>

      {/* 2-Column Keyboard-First Table (Zero Horizontal Overflow at 1366x768) */}
      <div className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] overflow-hidden bg-[var(--bg-surface)]">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)]">
              <th
                scope="col"
                className="w-[36%] px-3 py-2.5 text-xs font-semibold text-[var(--text-muted)]"
              >
                {spec.itemColumnHeader}
              </th>
              <th
                scope="col"
                className="w-[32%] px-2.5 py-2.5 text-xs font-semibold text-[var(--text-muted)]"
              >
                {col0.learnerLabel}
              </th>
              <th
                scope="col"
                className="w-[32%] px-2.5 py-2.5 text-xs font-semibold text-[var(--text-muted)]"
              >
                {col1.learnerLabel}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {spec.rows.map((row) => {
              const rowSel = submission.cellSelections[row.id] ?? {};
              return (
                <tr key={row.id} className="align-top hover:bg-[var(--brand-card-hover)]">
                  <td className="px-3 py-3 pr-2 min-w-0">
                    <div className="space-y-1">
                      <span className="inline-block rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                        {row.sourceTag}
                      </span>
                      <div className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                        {row.learnerLabel}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] leading-snug break-words">
                        {row.itemSubtitle}
                      </p>
                    </div>
                  </td>

                  {[col0, col1].map((col) => {
                    const selectedVal = rowSel[col.id] ?? '';
                    const selectedOption = col.options.find((o) => o.id === selectedVal);
                    const selectId = `triage-${row.id}-${col.id}`;

                    return (
                      <td key={col.id} className="px-2.5 py-3 min-w-0">
                        <label htmlFor={selectId} className="sr-only">
                          {row.learnerLabel} — {col.learnerLabel}
                        </label>
                        <div className="wb-select-shell">
                          <select
                            id={selectId}
                            value={selectedVal}
                            title={selectedOption?.learnerLabel ?? col.placeholder}
                            onChange={(e) =>
                              onChangeCell(
                                row.id,
                                col.id,
                                e.target.value === '' ? null : e.target.value,
                              )
                            }
                            className="wb-select-native wb-select-native-compact"
                          >
                            <option value="">{col.placeholder}</option>
                            {col.options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.learnerLabel}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 pointer-events-none"
                            aria-hidden="true"
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
