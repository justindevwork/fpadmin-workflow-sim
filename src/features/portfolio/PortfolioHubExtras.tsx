import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Eye, Layers } from 'lucide-react';
import type { RuntimeStore } from '../../storage/runtimeStore';
import { CompetencyDashboard } from './CompetencyDashboard';
import { readPortfolioSummary } from './portfolioStore';
import { ReviewerPeekDrawer } from './ReviewerPeekDrawer';
import { PORTFOLIO_CAPSTONE } from './sampleProgress';

interface PortfolioHubExtrasProps {
  runtimeStore: RuntimeStore;
  refreshTick: number;
  onRefreshHub: () => void;
  onOpenCapstone: () => void;
}

export function PortfolioHubExtras({
  runtimeStore,
  refreshTick,
  onRefreshHub,
  onOpenCapstone,
}: PortfolioHubExtrasProps) {
  const [isReviewerOpen, setIsReviewerOpen] = useState(false);
  const pfSummary = readPortfolioSummary(PORTFOLIO_CAPSTONE);

  const ctaLabel =
    pfSummary.attempts > 0
      ? 'Review & Retry Capstone'
      : pfSummary.turn1Locked
        ? 'Resume Day 5'
        : pfSummary.hasDraft
          ? 'Resume Day 1'
          : 'Start 2-Turn Capstone';

  return (
    <div className="space-y-6">
      {/* Standalone Portfolio Action Strip (Reviewer Mode Trigger) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 shadow-[var(--shadow-subtle)]">
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-[var(--brand-primary)]">
            Interactive Portfolio Showcase
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Explore the 6-pillar Skills Progress Overview, try the 2-Turn Day 1 → Day 5 Capstone, or
            seed sample progress in one click.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsReviewerOpen(true)}
          className="wb-btn-secondary inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Reviewer Mode (Portfolio Demo)</span>
        </button>
      </div>

      {/* Featured 2-Turn Capstone Card */}
      <section
        aria-label="Featured 2-Turn Capstone Scenario"
        className="wb-pane wb-card-interactive border rounded-[var(--radius-lg)] overflow-hidden shadow-[var(--shadow-subtle)]"
      >
        <div className="wb-header px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <Layers className="w-4 h-4 wb-text-highlight-on-dark shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold tracking-wide wb-text-highlight-on-dark">
              ADVANCED CAPSTONE · 2 LINKED TURNS
            </span>
          </div>
          <span className="wb-tabular inline-flex items-center gap-1 text-xs text-[var(--text-on-dark-muted)]">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>~10–12 min</span>
          </span>
        </div>

        <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {PORTFOLIO_CAPSTONE.title}
            </h3>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {PORTFOLIO_CAPSTONE.scenarioBrief}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0">
            {pfSummary.bestScore !== null ? (
              <span
                className={`wb-tabular inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold whitespace-nowrap ${
                  pfSummary.bestPassed ? 'wb-status-pass' : 'wb-status-warn'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {pfSummary.bestPassed
                    ? `Passed · Best: ${pfSummary.bestScore}%`
                    : `Best: ${pfSummary.bestScore}%`}
                </span>
              </span>
            ) : pfSummary.turn1Locked ? (
              <span className="wb-status-warn px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold">
                Day 5 In Progress
              </span>
            ) : null}

            <button
              type="button"
              onClick={onOpenCapstone}
              className="wb-btn-primary inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 6-Pillar Skills Progress Overview */}
      <CompetencyDashboard runtimeStore={runtimeStore} refreshTick={refreshTick} />

      <ReviewerPeekDrawer
        isOpen={isReviewerOpen}
        onClose={() => setIsReviewerOpen(false)}
        onProgressMutated={onRefreshHub}
      />
    </div>
  );
}

export default PortfolioHubExtras;
