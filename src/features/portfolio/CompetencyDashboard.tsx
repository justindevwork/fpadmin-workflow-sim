import { BarChart3, CheckCircle2, CircleDashed, TrendingUp } from 'lucide-react';
import { TICKET_LIST } from '../../data';
import type { CompetencyPillarKey } from '../../domain/schema';
import type { RuntimeStore } from '../../storage/runtimeStore';
import { readPortfolioSummary } from './portfolioStore';
import { PORTFOLIO_CAPSTONE } from './sampleProgress';

interface PillarMeta {
  key: CompetencyPillarKey;
  label: string;
  description: string;
}

const COMPETENCY_PILLARS: PillarMeta[] = [
  {
    key: 'gatekeeping_and_hygiene',
    label: 'Gatekeeping & File Checks',
    description: 'Catching missing signatures, expired IDs, and naming gaps before lodgment.',
  },
  {
    key: 'privacy_and_records',
    label: 'Privacy & Records',
    description: 'Quarantining wrong-client personal data and keeping CRM records accurate.',
  },
  {
    key: 'product_and_research_prep',
    label: 'Research Prep',
    description: 'Compiling current PDS facts objectively and flagging frozen holdings.',
  },
  {
    key: 'application_and_insurance_qa',
    label: 'Applications & Insurance',
    description: 'Verifying SOA parity, super TPD rules, underwriting integrity, and cover holds.',
  },
  {
    key: 'specialist_lodgments',
    label: 'Specialist Lodgments',
    description: 'Handling super rollovers, off-market share transfers, and bond contribution caps.',
  },
  {
    key: 'advice_boundary_and_escalation',
    label: 'Advice Boundaries',
    description: 'Routing client advice requests and escalations to the right onshore role.',
  },
];

// Read-only pillar mapping for frozen schemaVersion: 1 tickets (ticket-01..03)
const V1_TICKET_PILLARS: Record<string, CompetencyPillarKey[]> = {
  'ticket-01': [
    'gatekeeping_and_hygiene',
    'privacy_and_records',
    'advice_boundary_and_escalation',
  ],
  'ticket-02': [
    'specialist_lodgments',
    'application_and_insurance_qa',
    'advice_boundary_and_escalation',
  ],
  'ticket-03': [
    'gatekeeping_and_hygiene',
    'application_and_insurance_qa',
    'advice_boundary_and_escalation',
  ],
};

interface CompetencyDashboardProps {
  runtimeStore: RuntimeStore;
  refreshTick: number;
}

export function CompetencyDashboard({ runtimeStore, refreshTick }: CompetencyDashboardProps) {
  void refreshTick;

  const caseScores: Array<{
    id: string;
    pillars: CompetencyPillarKey[];
    bestScore: number | null;
    bestPassed: boolean;
  }> = [
    ...TICKET_LIST.map((ticket) => {
      const summary = runtimeStore.readHubSummary(ticket);
      return {
        id: ticket.id,
        pillars: ticket.competencyPillars ?? V1_TICKET_PILLARS[ticket.id] ?? [],
        bestScore: summary.bestScore,
        bestPassed: summary.bestPassed,
      };
    }),
    (() => {
      const pf = readPortfolioSummary(PORTFOLIO_CAPSTONE);
      return {
        id: PORTFOLIO_CAPSTONE.id,
        pillars: PORTFOLIO_CAPSTONE.competencyPillars,
        bestScore: pf.bestScore,
        bestPassed: pf.bestPassed,
      };
    })(),
  ];

  const pillarStats = COMPETENCY_PILLARS.map((pillar) => {
    const mapped = caseScores.filter((c) => c.pillars.includes(pillar.key));
    const attempted = mapped.filter((c) => c.bestScore !== null);
    const passed = mapped.filter((c) => c.bestPassed);
    const avgScore =
      attempted.length > 0
        ? Math.round(
            attempted.reduce((sum, c) => sum + (c.bestScore ?? 0), 0) / attempted.length,
          )
        : null;

    const status: 'proficient' | 'in_progress' | 'not_started' =
      mapped.length > 0 && passed.length === mapped.length
        ? 'proficient'
        : attempted.length > 0
          ? 'in_progress'
          : 'not_started';

    return {
      pillar,
      totalCases: mapped.length,
      passedCases: passed.length,
      attemptedCases: attempted.length,
      avgScore,
      status,
    };
  });

  const proficientCount = pillarStats.filter((p) => p.status === 'proficient').length;

  return (
    <section
      aria-label="Skills Progress Overview"
      className="wb-pane border rounded-[var(--radius-lg)] p-5 space-y-4 shadow-[var(--shadow-subtle)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[var(--brand-primary)] shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold tracking-tight text-[var(--brand-primary)]">
            Skills Progress Overview
          </h2>
        </div>
        <span className="wb-tabular text-xs font-medium text-[var(--text-muted)]">
          {proficientCount} of {COMPETENCY_PILLARS.length} skill areas proficient
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {pillarStats.map(({ pillar, totalCases, passedCases, avgScore, status }) => {
          const pct = totalCases > 0 ? Math.round((passedCases / totalCases) * 100) : 0;

          return (
            <div
              key={pillar.key}
              className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                  {pillar.label}
                </h3>
                {status === 'proficient' ? (
                  <span className="wb-status-pass inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Proficient</span>
                  </span>
                ) : status === 'in_progress' ? (
                  <span className="wb-status-warn inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0">
                    <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>In Progress</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0">
                    <CircleDashed className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Not Started</span>
                  </span>
                )}
              </div>

              <p className="text-xs text-[var(--text-muted)] leading-snug">{pillar.description}</p>

              {/* Progress Bar */}
              <div className="space-y-1 pt-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${pct}%`,
                      backgroundColor:
                        status === 'proficient' ? 'var(--status-success)' : 'var(--brand-accent)',
                    }}
                  />
                </div>
                <div className="wb-tabular flex items-center justify-between text-[11px] text-[var(--text-secondary)] font-medium">
                  <span>
                    {passedCases}/{totalCases} cases passed
                  </span>
                  <span>{avgScore !== null ? `Avg best: ${avgScore}%` : 'No attempts yet'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
