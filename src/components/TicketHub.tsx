import { Suspense, lazy, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import { TICKET_CARTRIDGES, WORKBENCH_MANIFEST } from '../data';
import type { RuntimeStore } from '../storage/runtimeStore';
import { AuTermsDrawer } from './AuTermsDrawer';

// Strictly tree-shaken out of SCORM builds (VITE_BUILD_TARGET=scorm)
const LazyPortfolioHubExtras =
  import.meta.env.VITE_BUILD_TARGET !== 'scorm'
    ? lazy(() => import('../features/portfolio/PortfolioHubExtras'))
    : null;

interface TicketHubProps {
  runtimeStore: RuntimeStore;
  onSelectTicket: (ticketId: string) => void;
  onOpenCapstone?: () => void;
}

export function TicketHub({ runtimeStore, onSelectTicket, onOpenCapstone }: TicketHubProps) {
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const cards = useMemo(() => {
    void refreshTick;
    return WORKBENCH_MANIFEST.tickets.map((meta) => {
      const cartridge = TICKET_CARTRIDGES[meta.id];
      const summary = cartridge
        ? runtimeStore.readHubSummary(cartridge)
        : { attempts: 0, bestScore: null, bestPassed: false, hasDraft: false };

      return {
        meta,
        ticketRef: cartridge?.evidence.tab1WorkOrder.ticketRef ?? meta.id.toUpperCase(),
        summary,
      };
    });
  }, [runtimeStore, refreshTick]);

  const passedCount = cards.filter((c) => c.summary.bestPassed).length;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Application Header */}
      <header className="wb-header h-14 px-5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-base font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap">
            {WORKBENCH_MANIFEST.appTitle}
          </h1>
          {WORKBENCH_MANIFEST.appSubtitle && (
            <>
              <span aria-hidden="true" className="hidden md:inline text-[var(--text-on-dark-muted)]">
                —
              </span>
              <span className="hidden md:inline text-xs font-medium text-[var(--text-on-dark-muted)] whitespace-nowrap">
                {WORKBENCH_MANIFEST.appSubtitle}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="wb-tabular hidden sm:inline text-xs font-medium text-[var(--text-on-dark-muted)] whitespace-nowrap mr-1">
            {passedCount} of {cards.length} cases passed
          </span>
          <button
            type="button"
            onClick={() => setIsGlossaryOpen(true)}
            className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Glossary (AU Terms)</span>
          </button>
        </div>
      </header>

      {/* Main Portfolio Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-7 space-y-6">
        {/* Intro Context Banner */}
        <section className="wb-pane border rounded-[var(--radius-lg)] p-5 space-y-3 shadow-[var(--shadow-subtle)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <h2 className="text-lg font-bold tracking-tight text-[var(--brand-primary)]">
                {WORKBENCH_MANIFEST.appTitle}
                {WORKBENCH_MANIFEST.appSubtitle ? ` — ${WORKBENCH_MANIFEST.appSubtitle}` : ''}
              </h2>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                Interactive operations simulator for pre-advice file checks, super rollovers, and
                implementation compliance QA. Work through seven realistic offshore administration
                tickets—reviewing every document and email against the Office Rules before
                submitting your action sheet.
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-3.5 py-2.5 text-xs space-y-1 shrink-0">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--brand-primary)]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pass Standard</span>
              </div>
              <div className="wb-tabular text-[var(--text-primary)]">
                {WORKBENCH_MANIFEST.passThreshold}% pass mark · {WORKBENCH_MANIFEST.criticalHarmCap}%
                cap on critical errors
              </div>
            </div>
          </div>
        </section>

        {/* 3-Ticket Grid */}
        <section aria-label="Available practice cases" className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {cards.map(({ meta, ticketRef, summary }) => {
            const ctaLabel =
              summary.attempts > 0
                ? 'Review & Retry'
                : summary.hasDraft
                  ? 'Resume Case'
                  : 'Start Case';

            return (
              <article
                key={meta.id}
                className="wb-pane wb-card-interactive border rounded-[var(--radius-lg)] flex flex-col justify-between shadow-[var(--shadow-subtle)] overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  {/* Top Metadata Row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-primary)] whitespace-nowrap">
                      Level {meta.tier} · {meta.tierLabel}
                    </span>
                    <span className="wb-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {ticketRef}
                    </span>
                  </div>

                  {/* Title & Plain-English Brief */}
                  <div className="space-y-2">
                    <h3 className="text-base font-bold leading-snug text-[var(--text-primary)]">
                      {meta.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>

                {/* Progress Badge & Action Footer */}
                <div className="px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)] wb-tabular whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>~{meta.estimatedMinutes} min</span>
                    </span>

                    {summary.bestScore !== null ? (
                      <span
                        className={`wb-tabular inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-sm)] font-semibold whitespace-nowrap ${
                          summary.bestPassed ? 'wb-status-pass' : 'wb-status-warn'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {summary.bestPassed
                            ? `Passed · Best: ${summary.bestScore}%`
                            : `Best: ${summary.bestScore}%`}
                        </span>
                      </span>
                    ) : summary.hasDraft ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--brand-secondary)] font-semibold whitespace-nowrap">
                        <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Draft Saved</span>
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)] font-medium whitespace-nowrap">
                        Not Started
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTicket(meta.id)}
                    className="wb-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* Tier 2 Portfolio Modules (Strictly !isScorm & non-SCORM build) */}
        {import.meta.env.VITE_BUILD_TARGET !== 'scorm' &&
          runtimeStore.mode !== 'scorm' &&
          LazyPortfolioHubExtras &&
          onOpenCapstone && (
            <Suspense fallback={null}>
              <LazyPortfolioHubExtras
                runtimeStore={runtimeStore}
                refreshTick={refreshTick}
                onRefreshHub={() => setRefreshTick((t) => t + 1)}
                onOpenCapstone={onOpenCapstone}
              />
            </Suspense>
          )}
      </main>

      {/* Persistent Neutral Footer */}
      <footer className="wb-footer h-9 px-5 flex items-center justify-between gap-4 text-xs shrink-0">
        <span className="truncate">{WORKBENCH_MANIFEST.disclaimerFooter}</span>
        <span className="hidden sm:inline whitespace-nowrap shrink-0">
          {WORKBENCH_MANIFEST.practiceName} · FY2026–27
        </span>
      </footer>

      <AuTermsDrawer isOpen={isGlossaryOpen} onClose={() => setIsGlossaryOpen(false)} />
    </div>
  );
}
