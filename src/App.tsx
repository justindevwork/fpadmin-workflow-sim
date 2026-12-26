import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { getTicketCartridge, WORKBENCH_MANIFEST } from './data';
import { createRuntimeStore } from './storage/runtimeStore';
import { TicketHub } from './components/TicketHub';
import { TicketWorkbench } from './components/TicketWorkbench';

const SCO_TICKET_ID = (import.meta.env.VITE_SCO_TICKET ?? '').trim();
const IS_SCORM_DEMO_HUB = import.meta.env.VITE_SCO_DEMO_HUB === 'true';
const IS_SCORM_BUILD = import.meta.env.VITE_BUILD_TARGET === 'scorm';

// Strictly tree-shaken out of SCORM builds (VITE_BUILD_TARGET=scorm)
const LazyTwoTurnWorkbench =
  import.meta.env.VITE_BUILD_TARGET !== 'scorm'
    ? lazy(() => import('./features/portfolio/TwoTurnWorkbench'))
    : null;

export default function App() {
  const runtimeStore = useMemo(
    () =>
      createRuntimeStore(undefined, {
        demoHub: IS_SCORM_DEMO_HUB,
        requireScorm: IS_SCORM_BUILD,
      }),
    [],
  );
  const scoCartridge = useMemo(
    () => (SCO_TICKET_ID ? getTicketCartridge(SCO_TICKET_ID) : null),
    [],
  );

  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [showCapstone, setShowCapstone] = useState(false);

  // Ensure Trainer Walkthrough Demo Hub calls LMSFinish cleanly even if closed from the Hub screen
  useEffect(() => {
    if (!IS_SCORM_DEMO_HUB || runtimeStore.mode !== 'scorm') return;
    const handleUnload = () => {
      runtimeStore.finish();
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [runtimeStore]);

  // Fail-closed guard: SCORM build launched without window.API (zero silent localStorage fallback)
  if (runtimeStore.mode === 'scorm_unavailable') {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <header className="wb-header h-14 px-5 flex items-center justify-between shrink-0">
          <h1 className="text-base font-bold tracking-tight text-[var(--text-on-dark)]">
            {WORKBENCH_MANIFEST.appTitle}
            {WORKBENCH_MANIFEST.appSubtitle ? ` — ${WORKBENCH_MANIFEST.appSubtitle}` : ''}
          </h1>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div
            role="alert"
            className="wb-pane max-w-lg w-full border border-[var(--status-fail-border)] rounded-[var(--radius-lg)] overflow-hidden shadow-[var(--shadow-modal)]"
          >
            <div className="wb-status-harm-banner px-5 py-3 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-sm font-bold">
                LMS Connection Required — Cannot Launch Offline
              </span>
            </div>
            <div className="p-5 space-y-3 text-sm leading-relaxed text-[var(--text-primary)]">
              <p>
                This SCORM 1.2 training activity could not detect an active Moodle LMS session
                (<code className="wb-mono text-xs">window.API</code>).
              </p>
              <p className="text-[var(--text-secondary)]">
                To prevent your work and grades from being lost or saved to a shared browser, local
                browser storage is disabled. Please close this tab and re-launch the activity
                directly from your Moodle course page.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Single-SCO Moodle 4.5 target: boots straight into assigned ticket with zero Hub UI
  if (scoCartridge) {
    return <TicketWorkbench cartridge={scoCartridge} runtimeStore={runtimeStore} />;
  }

  // Standalone Tier 2 2-Turn Capstone (strictly !isScorm & non-SCORM build)
  if (
    showCapstone &&
    import.meta.env.VITE_BUILD_TARGET !== 'scorm' &&
    runtimeStore.mode !== 'scorm' &&
    LazyTwoTurnWorkbench
  ) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
            Loading capstone workspace...
          </div>
        }
      >
        <LazyTwoTurnWorkbench onBackToHub={() => setShowCapstone(false)} />
      </Suspense>
    );
  }

  // Standalone Hub / Trainer Demo Hub ticket view
  const activeCartridge = activeTicketId ? getTicketCartridge(activeTicketId) : null;
  if (activeCartridge) {
    return (
      <TicketWorkbench
        key={activeCartridge.id}
        cartridge={activeCartridge}
        runtimeStore={runtimeStore}
        onBackToHub={() => setActiveTicketId(null)}
      />
    );
  }

  return (
    <TicketHub
      runtimeStore={runtimeStore}
      onSelectTicket={setActiveTicketId}
      onOpenCapstone={
        import.meta.env.VITE_BUILD_TARGET !== 'scorm' && runtimeStore.mode !== 'scorm'
          ? () => setShowCapstone(true)
          : undefined
      }
    />
  );
}
