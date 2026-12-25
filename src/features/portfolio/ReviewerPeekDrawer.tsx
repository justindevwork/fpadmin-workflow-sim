import { useEffect } from 'react';
import { Eye, Sparkles, Trash2, Unlock, X } from 'lucide-react';
import { clearDemoProgress, loadSampleProgress } from './sampleProgress';

interface ReviewerPeekDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onProgressMutated: () => void;
  showAuditTrailToggle?: boolean;
  revealAuditTrailOverride?: boolean;
  onToggleRevealAuditTrail?: (enabled: boolean) => void;
}

export function ReviewerPeekDrawer({
  isOpen,
  onClose,
  onProgressMutated,
  showAuditTrailToggle = false,
  revealAuditTrailOverride = false,
  onToggleRevealAuditTrail,
}: ReviewerPeekDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLoadSample = () => {
    loadSampleProgress();
    onProgressMutated();
  };

  const handleClearDemo = () => {
    clearDemoProgress();
    if (onToggleRevealAuditTrail) onToggleRevealAuditTrail(false);
    onProgressMutated();
  };

  return (
    <div
      className="wb-backdrop fixed inset-0 z-50 flex justify-end"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="reviewer-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="wb-drawer-panel w-full max-w-md h-full flex flex-col"
      >
        <div className="wb-header px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Eye className="w-4 h-4 wb-text-highlight-on-dark shrink-0" aria-hidden="true" />
            <h2
              id="reviewer-drawer-title"
              className="text-sm font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap"
            >
              Reviewer Mode (Portfolio Demo)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reviewer mode"
            className="wb-btn-header inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Portfolio-only tools for reviewers exploring this standalone demo. Grading formulas and
            pass/cap rules remain 100% deterministic and unmodified.
          </p>

          {/* Sample Progress Seeder */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-[13px] font-semibold text-[var(--brand-primary)]">
                Sample Progress Snapshot
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Seed deterministic demo attempts across all 7 practice cases and the 2-turn
                capstone (including both clean passes and 65% compliance-capped runs) to inspect
                the Skills Progress Overview immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="wb-btn-primary inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Load Sample Progress</span>
              </button>
              <button
                type="button"
                onClick={handleClearDemo}
                className="wb-btn-secondary inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Clear Demo Progress</span>
              </button>
            </div>
          </div>

          {/* 1-Click Audit Trail Unlock (Capstone Context) */}
          {showAuditTrailToggle && onToggleRevealAuditTrail && (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] p-4 space-y-3">
              <div className="space-y-1">
                <h3 className="text-[13px] font-semibold text-[var(--brand-primary)]">
                  Capstone Turn-by-Turn Audit Trail
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  By default, first-attempt misses hide exact answers until Attempt 2. Toggle this
                  switch to inspect the full Day 1 vs. Model, Consequence Trace, and Day 5 Recovery
                  debrief immediately without changing your score.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={revealAuditTrailOverride}
                onClick={() => onToggleRevealAuditTrail(!revealAuditTrailOverride)}
                className={`inline-flex items-center gap-2 rounded-[var(--radius-md)] px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  revealAuditTrailOverride ? 'wb-status-pass' : 'wb-btn-secondary'
                }`}
              >
                <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {revealAuditTrailOverride
                    ? 'Full Audit Trail Unlocked'
                    : 'Reveal Full Audit Trail'}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="wb-btn-secondary rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
