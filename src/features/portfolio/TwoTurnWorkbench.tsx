import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Copy,
  Eye,
  FileText,
  Info,
  Lock,
  Mail,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  applyPortfolioAttemptOutcome,
  evaluatePortfolioTwoTurn,
  evaluateTurn1Consequences,
  getActiveTurn2Defects,
  getActiveTurn2Facts,
  getPortfolioTurn1Validation,
  getPortfolioTurn2Validation,
  getTurn2ResolvedEvidence,
} from '../../domain/evaluator';
import {
  createInitialPortfolioState,
  type DispositionCode,
  type PersistedPortfolioState,
  type RecipientCode,
} from '../../domain/schema';
import { AuTermsDrawer } from '../../components/AuTermsDrawer';
import {
  clearPortfolioState,
  loadPortfolioState,
  savePortfolioState,
} from './portfolioStore';
import { ReviewerPeekDrawer } from './ReviewerPeekDrawer';
import { PORTFOLIO_CAPSTONE } from './sampleProgress';

type EvidenceTabId = 'tab1' | 'tab2' | 'tab3';

interface TwoTurnWorkbenchProps {
  onBackToHub: () => void;
}

export function TwoTurnWorkbench({ onBackToHub }: TwoTurnWorkbenchProps) {
  const cartridge = PORTFOLIO_CAPSTONE;

  const [initialLoad] = useState(() => loadPortfolioState(cartridge));
  const [state, setState] = useState<PersistedPortfolioState>(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning);
  const [activeTab, setActiveTab] = useState<EvidenceTabId>('tab1');
  const [rightView, setRightView] = useState<'form' | 'results'>(() =>
    initialLoad.state.lastSubmitted && initialLoad.state.attempts > 0 ? 'results' : 'form',
  );
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isReviewerOpen, setIsReviewerOpen] = useState(false);
  const [reviewerRevealOverride, setReviewerRevealOverride] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [copiedNote, setCopiedNote] = useState<'none' | 'd1' | 'd5'>('none');

  const persistNext = (next: PersistedPortfolioState) => {
    setState(next);
    const res = savePortfolioState(next);
    if (!res.ok && res.error) setStorageWarning(res.error);
  };

  const turn1Validation = useMemo(
    () => getPortfolioTurn1Validation(cartridge, state.draft.turn1),
    [cartridge, state.draft.turn1],
  );

  const turn2Validation = useMemo(
    () => getPortfolioTurn2Validation(cartridge, state.draft.turn2, state.activeFlags),
    [cartridge, state.draft.turn2, state.activeFlags],
  );

  const activeTurn2Defects = useMemo(
    () => getActiveTurn2Defects(cartridge, state.activeFlags),
    [cartridge, state.activeFlags],
  );

  const activeTurn2Facts = useMemo(
    () => getActiveTurn2Facts(cartridge, state.activeFlags),
    [cartridge, state.activeFlags],
  );

  const resolvedTurn2Evidence = useMemo(
    () => getTurn2ResolvedEvidence(cartridge, state.activeFlags),
    [cartridge, state.activeFlags],
  );

  const lastResult = useMemo(() => {
    if (!state.lastSubmitted || state.attempts === 0) return null;
    return evaluatePortfolioTwoTurn(cartridge, state.lastSubmitted);
  }, [cartridge, state.lastSubmitted, state.attempts]);

  const activeFlagSpecs = useMemo(
    () => cartridge.consequenceFlags.filter((f) => state.activeFlags.includes(f.id)),
    [cartridge.consequenceFlags, state.activeFlags],
  );

  const isDay5 = state.turn1Locked;
  const isFullReveal = state.revealLevel === 'full' || reviewerRevealOverride;

  // Combined evidence for left pane (Day 1 base + Day 5 mandatory & conditional injections)
  const visibleDocuments = isDay5
    ? [...cartridge.turn1.evidence.tab2ComplianceFile.documents, ...resolvedTurn2Evidence.documents]
    : cartridge.turn1.evidence.tab2ComplianceFile.documents;
  const visibleMessages = isDay5
    ? [...cartridge.turn1.evidence.tab3Inbox.messages, ...resolvedTurn2Evidence.messages]
    : cartridge.turn1.evidence.tab3Inbox.messages;

  /* --- Turn 1 Mutators (disabled once Day 1 locks) --- */
  const setT1Disposition = (code: DispositionCode) => {
    if (isDay5) return;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: { ...state.draft.turn1, stepA: { ...state.draft.turn1.stepA, disposition: code } },
      },
    });
  };

  const toggleT1Defect = (id: string) => {
    if (isDay5) return;
    const prev = state.draft.turn1.stepA.selectedDefectIds;
    const nextIds = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepA: { ...state.draft.turn1.stepA, selectedDefectIds: nextIds },
        },
      },
    });
  };

  const setT1Config = (fieldId: string, optionId: string) => {
    if (isDay5) return;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepB: {
            ...state.draft.turn1.stepB,
            configValues: { ...state.draft.turn1.stepB.configValues, [fieldId]: optionId },
          },
        },
      },
    });
  };

  const setT1SequenceSlot = (slotIdx: number, stepId: string | null) => {
    if (isDay5) return;
    const nextOrder: [string | null, string | null, string | null, string | null] = [
      ...state.draft.turn1.stepB.sequenceOrder,
    ];
    nextOrder[slotIdx] = stepId;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepB: { ...state.draft.turn1.stepB, sequenceOrder: nextOrder },
        },
      },
    });
  };

  const moveT1SequenceSlot = (slotIdx: number, dir: -1 | 1) => {
    if (isDay5) return;
    const target = slotIdx + dir;
    if (target < 0 || target > 3) return;
    const nextOrder: [string | null, string | null, string | null, string | null] = [
      ...state.draft.turn1.stepB.sequenceOrder,
    ];
    const tmp = nextOrder[slotIdx];
    nextOrder[slotIdx] = nextOrder[target];
    nextOrder[target] = tmp;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepB: { ...state.draft.turn1.stepB, sequenceOrder: nextOrder },
        },
      },
    });
  };

  const setT1Recipient = (code: RecipientCode) => {
    if (isDay5) return;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: { ...state.draft.turn1, stepC: { ...state.draft.turn1.stepC, recipient: code } },
      },
    });
  };

  const setT1Boundary = (ruleId: string) => {
    if (isDay5) return;
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepC: { ...state.draft.turn1.stepC, boundaryRuleId: ruleId },
        },
      },
    });
  };

  const toggleT1Fact = (id: string) => {
    if (isDay5) return;
    const prev = state.draft.turn1.stepC.selectedFactIds;
    const nextIds = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn1: {
          ...state.draft.turn1,
          stepC: { ...state.draft.turn1.stepC, selectedFactIds: nextIds },
        },
      },
    });
  };

  const handleLockDay1AndAdvance = () => {
    if (!turn1Validation.isComplete) return;
    const emittedFlags = evaluateTurn1Consequences(cartridge, state.draft.turn1);
    persistNext({
      ...state,
      turn1Locked: true,
      activeFlags: emittedFlags,
    });
    setActiveTab('tab1');
  };

  /* --- Turn 2 (Day 5) Mutators --- */
  const setT2Disposition = (code: DispositionCode) => {
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: { ...state.draft.turn2, stepA: { ...state.draft.turn2.stepA, disposition: code } },
      },
    });
  };

  const toggleT2Defect = (id: string) => {
    const prev = state.draft.turn2.stepA.selectedDefectIds;
    const nextIds = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: {
          ...state.draft.turn2,
          stepA: { ...state.draft.turn2.stepA, selectedDefectIds: nextIds },
        },
      },
    });
  };

  const setT2Config = (fieldId: string, optionId: string) => {
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: {
          ...state.draft.turn2,
          stepB: {
            configValues: { ...state.draft.turn2.stepB.configValues, [fieldId]: optionId },
          },
        },
      },
    });
  };

  const setT2Recipient = (code: RecipientCode) => {
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: { ...state.draft.turn2, stepC: { ...state.draft.turn2.stepC, recipient: code } },
      },
    });
  };

  const setT2Boundary = (ruleId: string) => {
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: {
          ...state.draft.turn2,
          stepC: { ...state.draft.turn2.stepC, boundaryRuleId: ruleId },
        },
      },
    });
  };

  const toggleT2Fact = (id: string) => {
    const prev = state.draft.turn2.stepC.selectedFactIds;
    const nextIds = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    persistNext({
      ...state,
      draft: {
        ...state.draft,
        turn2: {
          ...state.draft.turn2,
          stepC: { ...state.draft.turn2.stepC, selectedFactIds: nextIds },
        },
      },
    });
  };

  const handleSubmitDay5 = () => {
    if (!turn2Validation.isComplete) return;
    const { nextState } = applyPortfolioAttemptOutcome(state, cartridge, state.draft);
    persistNext(nextState);
    setRightView('results');
  };

  const handleRetryFullScenario = () => {
    const fresh = createInitialPortfolioState(cartridge);
    persistNext({
      ...fresh,
      attempts: state.attempts,
      bestScore: state.bestScore,
      bestPassed: state.bestPassed,
      revealLevel: state.revealLevel,
      lastSubmitted: state.lastSubmitted,
    });
    setRightView('form');
    setActiveTab('tab1');
  };

  const handleConfirmReset = () => {
    clearPortfolioState(cartridge.id);
    setState(createInitialPortfolioState(cartridge));
    setReviewerRevealOverride(false);
    setConfirmingReset(false);
    setRightView('form');
    setActiveTab('tab1');
    setStorageWarning(null);
  };

  const handleReloadFromDrawer = () => {
    const reloaded = loadPortfolioState(cartridge);
    setState(reloaded.state);
    setStorageWarning(reloaded.warning);
    setRightView(reloaded.state.lastSubmitted && reloaded.state.attempts > 0 ? 'results' : 'form');
  };

  const copyModelNote = async (which: 'd1' | 'd5', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNote(which);
      window.setTimeout(() => setCopiedNote('none'), 2000);
    } catch {
      setCopiedNote('none');
    }
  };

  const tab1WorkOrder = cartridge.turn1.evidence.tab1WorkOrder;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:overflow-hidden">
      {/* Top Application Header */}
      <header className="wb-header h-14 px-5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All Cases</span>
          </button>
          <h1 className="text-base font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap truncate">
            2-Turn Capstone: Day 1 → Day 5
          </h1>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--text-on-dark-muted)] min-w-0">
          <span className="font-semibold wb-text-highlight-on-dark whitespace-nowrap">
            {isDay5 ? 'Day 5 Active' : 'Day 1 Active'}
          </span>
          {state.bestScore !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="wb-tabular font-semibold text-[var(--text-on-dark)] whitespace-nowrap">
                Best: {state.bestScore}% ({state.bestPassed ? 'Passed' : 'Not Passed'})
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsGlossaryOpen(false);
              setIsReviewerOpen(true);
            }}
            className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 wb-text-highlight-on-dark shrink-0" aria-hidden="true" />
            <span>Reviewer Mode</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsReviewerOpen(false);
              setIsGlossaryOpen(true);
            }}
            className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Glossary (AU Terms)</span>
          </button>

          {confirmingReset ? (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--text-on-dark-muted)] whitespace-nowrap">
                Reset Day 1 &amp; Day 5?
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-[var(--radius-sm)] bg-[var(--status-harm-bg)] text-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Yes, Start Over
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="wb-btn-header rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Start Over</span>
            </button>
          )}
        </div>
      </header>

      {storageWarning && (
        <div
          role="status"
          className="wb-status-warn px-5 py-2 text-xs flex items-center justify-between gap-2 shrink-0"
        >
          <span>{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="underline font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Split-Pane Body (1366x768 Baseline: 48% Client File / 52% Action Sheet) */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[48%_52%] lg:overflow-hidden">
        {/* ================= LEFT PANE: CLIENT FILE & RULES ================= */}
        <section
          aria-label="Client File and Rules"
          className="wb-pane flex flex-col lg:h-full lg:min-h-0 border-b lg:border-b-0 lg:border-r"
        >
          <div className="wb-pane-subheader h-11 px-5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap">
                Client File &amp; Rules
              </h2>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <span className="text-xs font-semibold text-[var(--brand-primary)] truncate">
                {isDay5 ? cartridge.turn2.dayLabel : cartridge.turn1.dayLabel}
              </span>
            </div>
          </div>

          {/* 3 Guided Tabs */}
          <div
            role="tablist"
            aria-label="Client file sections"
            className="h-11 flex items-stretch border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 shrink-0 overflow-x-auto"
          >
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'tab1'}
              onClick={() => setActiveTab('tab1')}
              className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'tab1' ? 'wb-tab-active' : ''
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>1. Request &amp; Rules</span>
            </button>

            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'tab2'}
              onClick={() => setActiveTab('tab2')}
              className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'tab2' ? 'wb-tab-active' : ''
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="wb-tabular">2. Client Docs ({visibleDocuments.length})</span>
            </button>

            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'tab3'}
              onClick={() => setActiveTab('tab3')}
              className={`wb-tab flex items-center gap-1.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'tab3' ? 'wb-tab-active' : ''
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="wb-tabular">3. Emails &amp; Notes ({visibleMessages.length})</span>
            </button>
          </div>

          <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {activeTab === 'tab1' && (
              <div className="space-y-4">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-4 py-3 space-y-1">
                  <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                    {cartridge.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                    {isDay5 ? cartridge.turn2.curveballSummary : cartridge.turn1.turnBrief}
                  </p>
                </div>

                {isDay5 && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-4 py-3 space-y-1.5">
                    <h4 className="text-xs font-bold text-[var(--status-warn-text)]">
                      {cartridge.turn2.curveballHeadline}
                    </h4>
                    <ul className="list-disc list-inside text-xs text-[var(--status-warn-text)] space-y-1">
                      {resolvedTurn2Evidence.updatedWorkOrderNotes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Client Record in CRM
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-[13px] bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] p-3">
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">Client</dt>
                      <dd className="font-medium text-[var(--text-primary)]">
                        {tab1WorkOrder.crmSnapshot.clientNames.join(' & ')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[var(--text-muted)]">Adviser / Onshore CSM</dt>
                      <dd className="font-medium text-[var(--text-primary)]">
                        {tab1WorkOrder.crmSnapshot.adviserName} ·{' '}
                        {tab1WorkOrder.crmSnapshot.onshoreCsmName}
                      </dd>
                    </div>
                    {tab1WorkOrder.crmSnapshot.crmFields.map((f) => (
                      <div key={f.label}>
                        <dt className="text-xs text-[var(--text-muted)]">{f.label}</dt>
                        <dd className="font-medium text-[var(--text-primary)]">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                    Office Rules for This Task
                  </h3>
                  <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--radius-md)]">
                    {tab1WorkOrder.opsPolicyCard.rules.map((r) => (
                      <div key={r.ruleCode} className="px-3.5 py-2.5 space-y-1">
                        <div className="flex items-baseline gap-2">
                          <span className="wb-mono text-xs font-semibold text-[var(--brand-primary)]">
                            {r.ruleCode}
                          </span>
                          <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                            {r.heading}
                          </span>
                        </div>
                        <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {r.ruleText}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'tab2' && (
              <div className="space-y-4">
                {visibleDocuments.map((doc) => (
                  <article
                    key={doc.id}
                    className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <div className="text-xs font-medium text-[var(--brand-secondary)]">
                          {doc.docCategory}
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {doc.title}
                        </h3>
                      </div>
                      <span className="text-xs text-[var(--text-muted)] wb-tabular">
                        {doc.factualStatusLabel} · {doc.dated}
                      </span>
                    </div>
                    <dl className="divide-y divide-[var(--border-subtle)] px-4">
                      {doc.fields.map((field) => (
                        <div
                          key={field.label}
                          className="py-2 grid grid-cols-1 sm:grid-cols-[44%_56%] gap-1 text-[13px]"
                        >
                          <dt className="text-[var(--text-muted)]">{field.label}</dt>
                          <dd
                            className={`font-medium text-[var(--text-primary)] ${
                              field.isNumeric ? 'wb-tabular' : ''
                            }`}
                          >
                            {field.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>
            )}

            {activeTab === 'tab3' && (
              <div className="space-y-4">
                {visibleMessages.map((msg) => (
                  <article
                    key={msg.id}
                    className="border border-[var(--border-subtle)] rounded-[var(--radius-md)] bg-[var(--bg-surface)] overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-[var(--bg-surface-subtle)] border-b border-[var(--border-subtle)] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--brand-primary)]">
                          {msg.channel}
                        </span>
                        <span className="wb-tabular text-xs text-[var(--text-muted)]">
                          {msg.timestamp}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {msg.subject}
                      </h3>
                      <div className="text-xs text-[var(--text-muted)]">
                        From <strong>{msg.fromName}</strong> ({msg.fromRole}) → {msg.to}
                      </div>
                    </div>
                    <div className="px-4 py-3 space-y-2 text-[13px] leading-relaxed text-[var(--text-primary)]">
                      {msg.bodyParagraphs.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= RIGHT PANE: ACTION SHEET OR AUDIT TRAIL ================= */}
        {rightView === 'results' && lastResult ? (
          <section
            aria-label="Capstone Results and Audit Trail"
            className="wb-pane flex flex-col lg:h-full lg:min-h-0"
          >
            <div className="wb-pane-subheader h-11 px-5 shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Capstone Results
                </h2>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span className="wb-tabular text-xs text-[var(--text-muted)]">
                  Attempt {state.attempts}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRetryFullScenario}
                className="wb-btn-secondary inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Try Again from Day 1</span>
              </button>
            </div>

            <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Outcome Card */}
              <div
                className={`rounded-[var(--radius-md)] p-4 ${
                  lastResult.passed ? 'wb-status-pass' : 'wb-status-fail'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2">
                      {lastResult.passed ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-base font-bold">
                        {lastResult.passed ? 'Passed Capstone' : 'Not Passed Yet'}
                      </span>
                    </div>
                    <p className="text-xs opacity-90">
                      Pass mark: 80% · Unified Day 1 (50 pts) + Day 5 (50 pts)
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="wb-tabular text-3xl font-bold leading-none">
                      {lastResult.finalScore}%
                    </div>
                    {lastResult.criticalHarmCapApplied && (
                      <div className="wb-tabular text-xs font-semibold mt-1">
                        Score before cap: {lastResult.rawScore}% → Capped at 65%
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Critical Harm Banner */}
              {lastResult.criticalHarmTriggered && (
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
                  <div className="bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] px-4">
                    {lastResult.triggeredCriticalHarms.map((harm) => (
                      <div key={harm.id} className="py-3 space-y-1">
                        <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                          {harm.learnerRiskHeading ?? harm.riskCategory}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isFullReveal ? harm.fullDebrief : harm.attempt1Hint}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Day 1 & Day 5 Subtotals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3">
                  <div className="text-xs font-semibold text-[var(--brand-primary)]">
                    Day 1 Decisions
                  </div>
                  <div className="wb-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
                    {Math.round(lastResult.turn1.totalPoints * 10) / 10} / 50 pts
                  </div>
                  <div className="wb-tabular text-xs text-[var(--text-muted)]">
                    {lastResult.turn1.percent}%
                  </div>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3">
                  <div className="text-xs font-semibold text-[var(--brand-primary)]">
                    Day 5 Recovery
                  </div>
                  <div className="wb-tabular text-xl font-bold text-[var(--text-primary)] mt-0.5">
                    {Math.round(lastResult.turn2.totalPoints * 10) / 10} / 50 pts
                  </div>
                  <div className="wb-tabular text-xs text-[var(--text-muted)]">
                    {lastResult.turn2.percent}%
                  </div>
                </div>
              </div>

              {/* Plain-English Cause-and-Effect Consequence Summary */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4 space-y-2">
                <h3 className="text-xs font-bold text-[var(--brand-primary)]">
                  Day 1 → Day 5 Cause-and-Effect Summary
                </h3>
                {activeFlagSpecs.length === 0 ? (
                  <p className="text-xs text-[var(--status-pass-text)] font-medium">
                    Clean Path: Your Day 1 safeguards prevented any SuperStream rejection, cover
                    lapse alert, or direct-client confusion on Day 5.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activeFlagSpecs.map((flag) => (
                      <li key={flag.id} className="text-xs space-y-0.5">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {flag.learnerBannerTitle}
                        </div>
                        <p className="text-[var(--text-secondary)]">{flag.learnerImpactSummary}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Progressive Lock vs. Full Turn-by-Turn Audit Trail */}
              {!isFullReveal ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface-tint)] p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className="w-4 h-4 text-[var(--brand-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[var(--brand-primary)]">
                        First Attempt Feedback — Try Once More to Unlock Full Audit Trail
                      </h3>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                        Exact answers and model escalation notes stay hidden on Attempt 1 so you can
                        re-check the Client File and try again. Portfolio reviewers can also unlock
                        the full audit trail immediately from <strong>Reviewer Mode</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRetryFullScenario}
                      className="wb-btn-primary rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Try Attempt 2 from Day 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsReviewerOpen(true)}
                      className="wb-btn-secondary rounded-[var(--radius-md)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Open Reviewer Mode
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 pt-1">
                  <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                    Full Turn-by-Turn Audit Trail
                  </h3>

                  {/* Day 1 Model Comparison */}
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
                    <h4 className="text-xs font-bold text-[var(--brand-primary)]">
                      Day 1 Breakdown ({Math.round(lastResult.turn1.totalPoints * 10) / 10} / 50 pts)
                    </h4>
                    <div className="grid grid-cols-3 gap-2 text-xs wb-tabular">
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step A: {Math.round(lastResult.turn1.stepA.totalPoints * 10) / 10}/15
                      </div>
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step B: {Math.round(lastResult.turn1.stepB.totalPoints * 10) / 10}/20
                      </div>
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step C: {Math.round(lastResult.turn1.stepC.totalPoints * 10) / 10}/15
                      </div>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {cartridge.turn1.stepA.dispositionDebrief}
                    </p>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border-dark-mint)] bg-[var(--bg-surface-mint-soft)] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          Day 1 Model Handover Note
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyModelNote('d1', cartridge.turn1.stepC.modelEscalationNote)
                          }
                          className="wb-btn-secondary inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                        >
                          {copiedNote === 'd1' ? (
                            <>
                              <Check className="w-3 h-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                        {cartridge.turn1.stepC.modelEscalationNote}
                      </p>
                    </div>
                  </div>

                  {/* Day 5 Model Comparison */}
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
                    <h4 className="text-xs font-bold text-[var(--brand-primary)]">
                      Day 5 Recovery Breakdown ({Math.round(lastResult.turn2.totalPoints * 10) / 10}{' '}
                      / 50 pts)
                    </h4>
                    <div className="grid grid-cols-3 gap-2 text-xs wb-tabular">
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step A: {Math.round(lastResult.turn2.stepA.totalPoints * 10) / 10}/15
                      </div>
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step B: {Math.round(lastResult.turn2.stepB.totalPoints * 10) / 10}/20
                      </div>
                      <div className="rounded-[var(--radius-sm)] bg-[var(--bg-surface-subtle)] p-2">
                        Step C: {Math.round(lastResult.turn2.stepC.totalPoints * 10) / 10}/15
                      </div>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {cartridge.turn2.stepA.dispositionDebrief}
                    </p>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border-dark-mint)] bg-[var(--bg-surface-mint-soft)] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          Day 5 Model Escalation Note
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyModelNote('d5', cartridge.turn2.stepC.modelEscalationNote)
                          }
                          className="wb-btn-secondary inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                        >
                          {copiedNote === 'd5' ? (
                            <>
                              <Check className="w-3 h-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                        {cartridge.turn2.stepC.modelEscalationNote}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section
            aria-label={isDay5 ? 'Day 5 Action Sheet' : 'Day 1 Action Sheet'}
            className="wb-pane flex flex-col lg:h-full lg:min-h-0"
          >
            <div className="wb-pane-subheader h-11 px-5 flex items-center justify-between gap-2 shrink-0">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {isDay5 ? 'Day 5 Action Sheet (50 pts)' : 'Day 1 Action Sheet (50 pts)'}
              </h2>
              {lastResult && (
                <button
                  type="button"
                  onClick={() => setRightView('results')}
                  className="wb-btn-secondary rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold cursor-pointer"
                >
                  View Previous Results
                </button>
              )}
            </div>

            <div className="wb-scroll flex-1 overflow-y-auto px-5 py-4 space-y-6">
              {!isDay5 ? (
                /* ================= DAY 1 FORM ================= */
                <>
                  {/* Day 1 Step A */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step A: Day 1 File Check
                    </h3>
                    <fieldset className="space-y-2">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepA.prompt}
                      </legend>
                      {cartridge.turn1.stepA.dispositionOptions.map((opt) => (
                        <label
                          key={opt.code}
                          className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                            state.draft.turn1.stepA.disposition === opt.code
                              ? 'wb-choice-row-selected'
                              : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="pf-t1-disp"
                            checked={state.draft.turn1.stepA.disposition === opt.code}
                            onChange={() => setT1Disposition(opt.code)}
                            className="mt-1 accent-[var(--brand-primary)] shrink-0"
                          />
                          <div>
                            <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {opt.label}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">{opt.helperText}</div>
                          </div>
                        </label>
                      ))}
                    </fieldset>

                    <fieldset className="space-y-1.5 pt-2">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepA.defectsPrompt}
                      </legend>
                      {cartridge.turn1.stepA.defects.map((def) => {
                        const checked = state.draft.turn1.stepA.selectedDefectIds.includes(def.id);
                        return (
                          <label
                            key={def.id}
                            className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              checked ? 'wb-choice-row-selected' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleT1Defect(def.id)}
                              className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {def.label}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </div>

                  {/* Day 1 Step B */}
                  <div className="space-y-4 pt-3 border-t-2 border-[var(--border-subtle)]">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step B: {cartridge.turn1.stepB.sectionTitle}
                    </h3>
                    {cartridge.turn1.stepB.configFields.map((field) => {
                      if (field.controlType === 'number') return null;
                      const currentVal = state.draft.turn1.stepB.configValues[field.id];
                      return (
                        <fieldset key={field.id} className="space-y-1.5">
                          <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                            {field.label}
                          </legend>
                          {field.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                                currentVal === opt.id ? 'wb-choice-row-selected' : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`pf-t1-cfg-${field.id}`}
                                checked={currentVal === opt.id}
                                onChange={() => setT1Config(field.id, opt.id)}
                                className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                              />
                              <span className="text-[13px] text-[var(--text-primary)]">
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </fieldset>
                      );
                    })}

                    {/* 4-step dropdown + up/down sequence */}
                    <div className="space-y-2 pt-2">
                      <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepB.sequencePrompt}
                      </h4>
                      {([0, 1, 2, 3] as const).map((slotIdx) => {
                        const selectedId = state.draft.turn1.stepB.sequenceOrder[slotIdx];
                        return (
                          <div
                            key={slotIdx}
                            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2"
                          >
                            <label
                              htmlFor={`pf-seq-${slotIdx}`}
                              className="wb-mono text-xs font-bold text-[var(--brand-primary)] min-w-[54px] px-1"
                            >
                              Step {slotIdx + 1}
                            </label>
                            <div className="wb-select-shell flex-1 min-w-0">
                              <select
                                id={`pf-seq-${slotIdx}`}
                                value={selectedId ?? ''}
                                onChange={(e) =>
                                  setT1SequenceSlot(
                                    slotIdx,
                                    e.target.value === '' ? null : e.target.value,
                                  )
                                }
                                className="wb-select-native wb-select-native-compact"
                              >
                                <option value="">Choose Step {slotIdx + 1}...</option>
                                {cartridge.turn1.stepB.sequenceSteps.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown
                                className="w-3.5 h-3.5 text-[var(--text-muted)] absolute right-2.5 pointer-events-none"
                                aria-hidden="true"
                              />
                            </div>
                            <button
                              type="button"
                              disabled={slotIdx === 0}
                              onClick={() => moveT1SequenceSlot(slotIdx, -1)}
                              aria-label={`Move Step ${slotIdx + 1} up`}
                              className="wb-btn-secondary inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={slotIdx === 3}
                              onClick={() => moveT1SequenceSlot(slotIdx, 1)}
                              aria-label={`Move Step ${slotIdx + 1} down`}
                              className="wb-btn-secondary inline-flex items-center justify-center w-8 h-8 rounded-[var(--radius-sm)] cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Day 1 Step C */}
                  <div className="space-y-4 pt-3 border-t-2 border-[var(--border-subtle)]">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step C: Day 1 Handover
                    </h3>
                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepC.prompt}
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cartridge.turn1.stepC.recipientOptions.map((opt) => (
                          <label
                            key={opt.code}
                            className={`wb-choice-row flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              state.draft.turn1.stepC.recipient === opt.code
                                ? 'wb-choice-row-selected'
                                : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name="pf-t1-recip"
                              checked={state.draft.turn1.stepC.recipient === opt.code}
                              onChange={() => setT1Recipient(opt.code)}
                              className="accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {opt.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepC.boundaryRulePrompt}
                      </legend>
                      {cartridge.turn1.stepC.boundaryRules.map((b) => (
                        <label
                          key={b.id}
                          className={`wb-choice-row flex items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                            state.draft.turn1.stepC.boundaryRuleId === b.id
                              ? 'wb-choice-row-selected'
                              : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="pf-t1-bound"
                            checked={state.draft.turn1.stepC.boundaryRuleId === b.id}
                            onChange={() => setT1Boundary(b.id)}
                            className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                          />
                          <span className="text-[13px] text-[var(--text-primary)]">{b.label}</span>
                        </label>
                      ))}
                    </fieldset>

                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn1.stepC.factPointsPrompt}
                      </legend>
                      {cartridge.turn1.stepC.factPoints.map((fp) => {
                        const checked = state.draft.turn1.stepC.selectedFactIds.includes(fp.id);
                        return (
                          <label
                            key={fp.id}
                            className={`wb-choice-row flex items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              checked ? 'wb-choice-row-selected' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleT1Fact(fp.id)}
                              className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {fp.label}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </div>
                </>
              ) : (
                /* ================= DAY 5 FORM ================= */
                <>
                  {/* What Changed Since Day 1 Banner */}
                  <div
                    role="status"
                    className={`rounded-[var(--radius-md)] p-3.5 space-y-2 ${
                      activeFlagSpecs.length === 0
                        ? 'wb-status-pass'
                        : activeFlagSpecs.some((f) => f.severity === 'critical_cascade')
                          ? 'wb-status-fail'
                          : 'wb-status-warn'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold">
                      {activeFlagSpecs.length === 0 ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {activeFlagSpecs.length === 0
                          ? 'What Changed Since Day 1 — Clean Path Confirmed'
                          : activeFlagSpecs[0].learnerBannerTitle}
                      </span>
                    </div>
                    {activeFlagSpecs.length === 0 ? (
                      <p className="text-xs leading-relaxed">
                        Your Day 1 hold and USI fix kept Marcus&apos;s existing cover safe. Now
                        review the new Day 5 insurer counter-offer and client email in Tabs 2 and 3.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {activeFlagSpecs.map((flag) => (
                          <p key={flag.id} className="text-xs leading-relaxed">
                            <strong>{flag.learnerLabel}:</strong> {flag.learnerImpactSummary}
                          </p>
                        ))}
                        <p className="text-xs font-medium">
                          Check Tabs 2 &amp; 3 for new Day 5 notices alongside the mandatory insurer
                          counter-offer.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                    <Info className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0 mt-0.5" />
                    <span>Day 1 decisions are locked. Complete Day 5 Steps A–C below.</span>
                  </div>

                  {/* Day 5 Step A */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step A: Day 5 Triage
                    </h3>
                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn2.stepA.prompt}
                      </legend>
                      {cartridge.turn2.stepA.dispositionOptions.map((opt) => (
                        <label
                          key={opt.code}
                          className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                            state.draft.turn2.stepA.disposition === opt.code
                              ? 'wb-choice-row-selected'
                              : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="pf-t2-disp"
                            checked={state.draft.turn2.stepA.disposition === opt.code}
                            onChange={() => setT2Disposition(opt.code)}
                            className="mt-1 accent-[var(--brand-primary)] shrink-0"
                          />
                          <div>
                            <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {opt.label}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">{opt.helperText}</div>
                          </div>
                        </label>
                      ))}
                    </fieldset>

                    <fieldset className="space-y-1.5 pt-2">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn2.stepA.defectsPrompt}
                      </legend>
                      {activeTurn2Defects.map((def) => {
                        const checked = state.draft.turn2.stepA.selectedDefectIds.includes(def.id);
                        return (
                          <label
                            key={def.id}
                            className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              checked ? 'wb-choice-row-selected' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleT2Defect(def.id)}
                              className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {def.label}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </div>

                  {/* Day 5 Step B */}
                  <div className="space-y-4 pt-3 border-t-2 border-[var(--border-subtle)]">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step B: {cartridge.turn2.stepB.sectionTitle}
                    </h3>
                    {cartridge.turn2.stepB.configFields.map((field) => {
                      if (field.controlType === 'number') return null;
                      const currentVal = state.draft.turn2.stepB.configValues[field.id];
                      return (
                        <fieldset key={field.id} className="space-y-1.5">
                          <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                            {field.label}
                          </legend>
                          {field.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={`wb-choice-row flex items-start gap-2.5 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                                currentVal === opt.id ? 'wb-choice-row-selected' : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`pf-t2-cfg-${field.id}`}
                                checked={currentVal === opt.id}
                                onChange={() => setT2Config(field.id, opt.id)}
                                className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                              />
                              <span className="text-[13px] text-[var(--text-primary)]">
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </fieldset>
                      );
                    })}
                  </div>

                  {/* Day 5 Step C */}
                  <div className="space-y-4 pt-3 border-t-2 border-[var(--border-subtle)]">
                    <h3 className="text-sm font-bold text-[var(--brand-primary)] border-b border-[var(--border-subtle)] pb-1.5">
                      Step C: Day 5 Escalation &amp; Boundary
                    </h3>
                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn2.stepC.prompt}
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {cartridge.turn2.stepC.recipientOptions.map((opt) => (
                          <label
                            key={opt.code}
                            className={`wb-choice-row flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              state.draft.turn2.stepC.recipient === opt.code
                                ? 'wb-choice-row-selected'
                                : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name="pf-t2-recip"
                              checked={state.draft.turn2.stepC.recipient === opt.code}
                              onChange={() => setT2Recipient(opt.code)}
                              className="accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {opt.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn2.stepC.boundaryRulePrompt}
                      </legend>
                      {cartridge.turn2.stepC.boundaryRules.map((b) => (
                        <label
                          key={b.id}
                          className={`wb-choice-row flex items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                            state.draft.turn2.stepC.boundaryRuleId === b.id
                              ? 'wb-choice-row-selected'
                              : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="pf-t2-bound"
                            checked={state.draft.turn2.stepC.boundaryRuleId === b.id}
                            onChange={() => setT2Boundary(b.id)}
                            className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                          />
                          <span className="text-[13px] text-[var(--text-primary)]">{b.label}</span>
                        </label>
                      ))}
                    </fieldset>

                    <fieldset className="space-y-1.5">
                      <legend className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {cartridge.turn2.stepC.factPointsPrompt}
                      </legend>
                      {activeTurn2Facts.map((fp) => {
                        const checked = state.draft.turn2.stepC.selectedFactIds.includes(fp.id);
                        return (
                          <label
                            key={fp.id}
                            className={`wb-choice-row flex items-start gap-2 rounded-[var(--radius-md)] px-3 py-2 cursor-pointer ${
                              checked ? 'wb-choice-row-selected' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleT2Fact(fp.id)}
                              className="mt-0.5 accent-[var(--brand-primary)] shrink-0"
                            />
                            <span className="text-[13px] text-[var(--text-primary)]">
                              {fp.label}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </div>
                </>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] shrink-0 flex items-center justify-between gap-3">
              {!isDay5 ? (
                <>
                  <span className="text-xs text-[var(--text-secondary)] truncate">
                    {turn1Validation.isComplete
                      ? 'Day 1 choices lock once you move to Day 5.'
                      : `Still to finish: ${turn1Validation.missingReasons[0]}`}
                  </span>
                  <button
                    type="button"
                    disabled={!turn1Validation.isComplete}
                    onClick={handleLockDay1AndAdvance}
                    className="wb-btn-primary inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Submit Day 1 Decisions &amp; Move to Day 5</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <span className="text-xs text-[var(--text-secondary)] truncate">
                    {turn2Validation.isComplete
                      ? 'All Day 5 steps complete — ready for final score.'
                      : `Still to finish: ${turn2Validation.missingReasons[0]}`}
                  </span>
                  <button
                    type="button"
                    disabled={!turn2Validation.isComplete}
                    onClick={handleSubmitDay5}
                    className="wb-btn-primary rounded-[var(--radius-md)] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Submit Day 5 &amp; View Results
                  </button>
                </>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="wb-footer h-9 px-5 flex items-center justify-between gap-4 text-xs shrink-0">
        <span className="truncate">
          Synthetic FY2026–27 Educational Simulation — Not Financial Advice
        </span>
        <span className="hidden sm:inline whitespace-nowrap shrink-0">
          Harbourview Advice Operations · Standalone Portfolio Capstone
        </span>
      </footer>

      <AuTermsDrawer isOpen={isGlossaryOpen} onClose={() => setIsGlossaryOpen(false)} />
      <ReviewerPeekDrawer
        isOpen={isReviewerOpen}
        onClose={() => setIsReviewerOpen(false)}
        onProgressMutated={handleReloadFromDrawer}
        showAuditTrailToggle
        revealAuditTrailOverride={reviewerRevealOverride}
        onToggleRevealAuditTrail={setReviewerRevealOverride}
      />
    </div>
  );
}

export default TwoTurnWorkbench;
