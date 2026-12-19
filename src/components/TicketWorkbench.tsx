import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, BookOpen, Compass, RotateCcw, X } from 'lucide-react';
import {
  createInitialPersistedState,
  type PersistedTicketState,
  type TicketCartridge,
  type TicketSubmission,
} from '../domain/schema';
import {
  applyAttemptOutcome,
  evaluateTicket,
  getSubmissionValidation,
} from '../domain/evaluator';
import { getTicketStorageKey } from '../storage/localStore';
import type { RuntimeStore } from '../storage/runtimeStore';
import { EvidenceDesk, type EvidenceTabId } from './EvidenceDesk';
import { ExecutionDesk } from './ExecutionDesk';
import { ResultsPanel } from './ResultsPanel';
import { CaseBriefingModal } from './CaseBriefingModal';
import { AuTermsDrawer } from './AuTermsDrawer';

function isDraftBlank(draft: TicketSubmission): boolean {
  const hasConfigValue = Object.values(draft.stage2.configValues).some(
    (val) => val !== null && val !== undefined,
  );
  const hasSequenceValue = draft.stage2.sequenceOrder.some((val) => val !== null);

  return (
    draft.stage1.disposition === null &&
    draft.stage1.selectedDefectIds.length === 0 &&
    !hasConfigValue &&
    !hasSequenceValue &&
    draft.stage3.recipient === null &&
    draft.stage3.boundaryRuleId === null &&
    draft.stage3.selectedFactIds.length === 0
  );
}

interface TicketWorkbenchProps {
  cartridge: TicketCartridge;
  runtimeStore: RuntimeStore;
  onBackToHub?: () => void;
}

export function TicketWorkbench({
  cartridge,
  runtimeStore,
  onBackToHub,
}: TicketWorkbenchProps) {
  const [initialLoad] = useState(() => runtimeStore.load(cartridge));
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning);
  const [crossTabAlert, setCrossTabAlert] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [saveStatusText, setSaveStatusText] = useState('Progress saved');
  const [ticketState, setTicketState] = useState<PersistedTicketState>(initialLoad.state);
  const latestStateRef = useRef<PersistedTicketState>(initialLoad.state);

  // Transient UI state only (never written to localStorage or cmi.suspend_data)
  const [isBriefingOpen, setIsBriefingOpen] = useState<boolean>(
    () => initialLoad.state.attempts === 0 && isDraftBlank(initialLoad.state.draft),
  );
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [orientationDismissed, setOrientationDismissed] = useState(false);
  const [visitedTabs, setVisitedTabs] = useState<Record<EvidenceTabId, boolean>>({
    tab1: true,
    tab2: false,
    tab3: false,
  });

  const [rightView, setRightView] = useState<'form' | 'results'>(() =>
    initialLoad.state.lastSubmitted && initialLoad.state.attempts > 0 ? 'results' : 'form',
  );

  // Keep latest state ref synchronized for SCORM unload flush
  useEffect(() => {
    latestStateRef.current = ticketState;
  }, [ticketState]);

  // Cross-tab localStorage sync detection (Standalone Hub local mode only)
  useEffect(() => {
    if (runtimeStore.mode !== 'local') return;
    const targetKey = getTicketStorageKey(cartridge.id);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === targetKey) {
        setCrossTabAlert(true);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [cartridge.id, runtimeStore.mode]);

  // SCORM 1.2 graceful flush and LMSFinish on pagehide / beforeunload
  useEffect(() => {
    if (runtimeStore.mode !== 'scorm') return;
    let closed = false;
    const handleUnload = () => {
      if (closed) return;
      closed = true;
      runtimeStore.saveDraft(latestStateRef.current);
      runtimeStore.finish();
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [runtimeStore]);

  const hasViewedAllTabs = visitedTabs.tab1 && visitedTabs.tab2 && visitedTabs.tab3;

  const validation = useMemo(
    () => getSubmissionValidation(cartridge, ticketState.draft),
    [cartridge, ticketState.draft],
  );

  const lastResult = useMemo(() => {
    if (!ticketState.lastSubmitted || ticketState.attempts === 0) return null;
    return evaluateTicket(cartridge, ticketState.lastSubmitted);
  }, [cartridge, ticketState.lastSubmitted, ticketState.attempts]);

  const handleVisitTab = (tab: EvidenceTabId) => {
    setVisitedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
  };

  const handleDraftChange = (updater: (prev: TicketSubmission) => TicketSubmission) => {
    setConfirmingReset(false);
    const next: PersistedTicketState = {
      ...latestStateRef.current,
      draft: updater(latestStateRef.current.draft),
    };
    latestStateRef.current = next;
    setTicketState(next);

    const res = runtimeStore.saveDraft(next);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
      setSaveStatusText('Auto-save unavailable');
    } else {
      setSaveStatusText('Progress saved');
    }
  };

  const handleSubmitAttempt = () => {
    if (!validation.isComplete) return;
    setConfirmingReset(false);
    const current = latestStateRef.current;
    const { nextState, result } = applyAttemptOutcome(current, cartridge, current.draft);
    latestStateRef.current = nextState;
    setTicketState(nextState);

    const res = runtimeStore.reportSubmission(nextState, result);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
      setSaveStatusText('Auto-save unavailable');
    } else {
      setSaveStatusText('Progress saved');
    }
    setRightView('results');
  };

  const handleConfirmReset = () => {
    const resetResult = runtimeStore.reset(cartridge, latestStateRef.current);
    const fresh = resetResult.state ?? createInitialPersistedState(cartridge);
    latestStateRef.current = fresh;
    setTicketState(fresh);
    setRightView('form');
    setConfirmingReset(false);
    setCrossTabAlert(false);
    setStorageWarning(resetResult.warning);
    setSaveStatusText('Progress saved');
    setVisitedTabs({ tab1: true, tab2: false, tab3: false });
  };

  const handleReloadFromTab = () => {
    const loaded = runtimeStore.load(cartridge);
    latestStateRef.current = loaded.state;
    setTicketState(loaded.state);
    setStorageWarning(loaded.warning);
    setCrossTabAlert(false);
    setRightView(loaded.state.lastSubmitted && loaded.state.attempts > 0 ? 'results' : 'form');
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:overflow-hidden">
      {/* Top Application Header */}
      <header className="wb-header h-14 px-5 flex items-center justify-between gap-3 shrink-0">
        {/* Zone 1: Optional Hub Back Button + Neutral Brand Title */}
        <div className="flex items-center gap-3 min-w-0">
          {onBackToHub && (
            <button
              type="button"
              onClick={onBackToHub}
              className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>All Cases</span>
            </button>
          )}
          <h1 className="text-base font-bold tracking-tight text-[var(--text-on-dark)] whitespace-nowrap shrink-0">
            AU FP Admin Operations Workbench
          </h1>
        </div>

        {/* Zone 2: Practice & Ticket Context (hidden during inline reset confirm to prevent crowding at 1366px) */}
        <div
          className={`${
            confirmingReset ? 'hidden' : 'hidden lg:flex'
          } items-center gap-2 text-xs text-[var(--text-on-dark-muted)] min-w-0`}
        >
          <span className="font-medium text-[var(--text-on-dark)] whitespace-nowrap truncate">
            Harbourview Advice Operations
          </span>
          <span aria-hidden="true">/</span>
          <span className="wb-mono whitespace-nowrap">
            {cartridge.evidence.tab1WorkOrder.ticketRef}
          </span>
          {ticketState.bestScore !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={`wb-tabular font-semibold whitespace-nowrap ${
                  ticketState.bestPassed ? 'wb-text-mint' : 'text-[var(--text-on-dark)]'
                }`}
              >
                Best: {ticketState.bestScore}% ({ticketState.bestPassed ? 'Passed' : 'Not Passed'})
              </span>
            </>
          )}
        </div>

        {/* Zone 3: Compact Learner Support & Reset Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsGlossaryOpen(false);
              setIsBriefingOpen(true);
            }}
            className="wb-btn-header inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>How This Works</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsBriefingOpen(false);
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
                Clear your answers and start fresh?
                {ticketState.attempts > 0 && runtimeStore.mode === 'local'
                  ? ' This resets your saved score for this case.'
                  : ''}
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

      {/* Compact Dismissible Orientation Strip (Action Sheet view only, transient React state) */}
      {rightView === 'form' && !orientationDismissed && (
        <div className="px-5 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-tint)] flex items-center justify-between gap-3 text-xs text-[var(--text-primary)] shrink-0">
          <p className="truncate leading-snug">
            <strong className="font-semibold text-[var(--brand-primary)]">Workflow:</strong> 1. Read
            all 3 tabs in <strong>Client File &amp; Rules</strong> → 2. Complete Steps 1–3 on the
            right → 3. Submit (80% to pass; retries allowed)
          </p>
          <button
            type="button"
            onClick={() => setOrientationDismissed(true)}
            aria-label="Dismiss workflow strip"
            title="Dismiss"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--brand-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Dismiss</span>
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Non-blocking Storage / Cross-Tab Alert Bar */}
      {(storageWarning || crossTabAlert) && (
        <div
          role="status"
          className="wb-status-warn px-5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-x-0 border-t-0 shrink-0"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {crossTabAlert
                ? 'You opened this case in another browser tab. Click Load Latest to sync your saved answers.'
                : storageWarning}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {crossTabAlert && (
              <button
                type="button"
                onClick={handleReloadFromTab}
                className="wb-btn-secondary rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Load Latest
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStorageWarning(null);
                setCrossTabAlert(false);
              }}
              className="underline text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Split-Pane Workbench Body (1366×768 Baseline: 48% Client File / 52% Action Sheet) */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[48%_52%] lg:overflow-hidden">
        <EvidenceDesk
          cartridge={cartridge}
          visitedTabs={visitedTabs}
          onVisitTab={handleVisitTab}
        />

        {rightView === 'results' && lastResult && ticketState.lastSubmitted ? (
          <ResultsPanel
            cartridge={cartridge}
            result={lastResult}
            submitted={ticketState.lastSubmitted}
            attempts={ticketState.attempts}
            bestScore={ticketState.bestScore}
            bestPassed={ticketState.bestPassed}
            revealLevel={ticketState.revealLevel}
            onReturnToForm={() => setRightView('form')}
          />
        ) : (
          <ExecutionDesk
            cartridge={cartridge}
            draft={ticketState.draft}
            validation={validation}
            attempts={ticketState.attempts}
            hasLastResult={lastResult !== null}
            hasViewedAllTabs={hasViewedAllTabs}
            saveStatusText={saveStatusText}
            onChangeDraft={handleDraftChange}
            onSubmit={handleSubmitAttempt}
            onViewLastResult={() => setRightView('results')}
          />
        )}
      </main>

      {/* Persistent Neutral Footer */}
      <footer className="wb-footer h-9 px-5 flex items-center justify-between gap-4 text-xs shrink-0">
        <span className="truncate">
          Synthetic FY2026–27 Educational Simulation — Not Financial Advice
        </span>
        <span className="hidden sm:inline whitespace-nowrap shrink-0">
          Harbourview Advice Operations · {cartridge.effectiveFy}
        </span>
      </footer>

      {/* Transient Onboarding Briefing Modal & AU Terms Glossary Drawer */}
      <CaseBriefingModal
        isOpen={isBriefingOpen}
        cartridge={cartridge}
        onClose={() => setIsBriefingOpen(false)}
      />
      <AuTermsDrawer isOpen={isGlossaryOpen} onClose={() => setIsGlossaryOpen(false)} />
    </div>
  );
}
