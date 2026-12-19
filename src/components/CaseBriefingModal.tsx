import { useEffect } from 'react';
import { Briefcase, FileSearch, CheckSquare, Award, X } from 'lucide-react';
import type { TicketCartridge } from '../domain/schema';

interface CaseBriefingModalProps {
  isOpen: boolean;
  cartridge: TicketCartridge;
  onClose: () => void;
}

export function CaseBriefingModal({ isOpen, cartridge, onClose }: CaseBriefingModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="wb-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-briefing-title"
        onClick={(e) => e.stopPropagation()}
        className="wb-modal-panel w-full max-w-2xl rounded-[var(--radius-lg)] overflow-hidden"
      >
        {/* Header */}
        <div className="wb-header px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[var(--text-on-dark-muted)]">
              Start Here · {cartridge.evidence.tab1WorkOrder.ticketRef}
            </div>
            <h2
              id="case-briefing-title"
              className="text-base font-bold tracking-tight text-[var(--text-on-dark)] mt-0.5"
            >
              {cartridge.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case guide"
            className="wb-btn-header inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body — Compact layout designed to fit cleanly without scrolling at 1366x768 */}
        <div className="px-6 py-5 space-y-4">
          {/* Your Role */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-4 py-3 flex items-start gap-3">
            <Briefcase
              className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <h3 className="text-xs font-bold text-[var(--brand-primary)]">Your Role</h3>
              <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                You are an Offshore Financial Planning Admin Assistant at Harbourview Advice
                Operations.
              </p>
            </div>
          </div>

          {/* Today's Case */}
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-[var(--brand-primary)]">Today&apos;s Case</h3>
            <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
              {cartridge.scenarioBrief}
            </p>
          </div>

          {/* How to Complete This Case (3 Simple Steps) */}
          <div className="space-y-2.5 pt-1 border-t border-[var(--border-subtle)]">
            <h3 className="text-xs font-bold text-[var(--brand-primary)]">
              How to Complete This Case (3 Simple Steps)
            </h3>

            <ol className="space-y-2 text-[13px] text-[var(--text-primary)]">
              <li className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5">
                <FileSearch
                  className="w-4 h-4 text-[var(--brand-secondary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-snug">
                  <strong>1.</strong> Read all 3 tabs in <strong>Client File &amp; Rules</strong> on
                  the left.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5">
                <CheckSquare
                  className="w-4 h-4 text-[var(--brand-secondary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-snug">
                  <strong>2.</strong> Complete Steps 1–3 in <strong>Your Action Sheet</strong> on
                  the right.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2.5">
                <Award
                  className="w-4 h-4 text-[var(--brand-secondary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-snug">
                  <strong>3.</strong> Submit for feedback (80% to pass; serious compliance mistakes
                  cap the score at 65%; you can retry).
                </span>
              </li>
            </ol>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] flex items-center justify-between gap-4">
          <span className="text-xs text-[var(--text-muted)]">
            You can reopen How This Works or check Glossary (AU Terms) anytime from the top bar.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="wb-btn-primary rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Reviewing the File
          </button>
        </div>
      </div>
    </div>
  );
}
