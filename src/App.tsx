import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { getTicketCartridge } from './data';
import { createRuntimeStore } from './storage/runtimeStore';
import { TicketHub } from './components/TicketHub';
import { TicketWorkbench } from './components/TicketWorkbench';

const SCO_TICKET_ID = (import.meta.env.VITE_SCO_TICKET ?? '').trim();
const IS_SCORM_DEMO_HUB = import.meta.env.VITE_SCO_DEMO_HUB === 'true';

// Strictly tree-shaken out of SCORM builds (VITE_BUILD_TARGET=scorm)
const LazyTwoTurnWorkbench =
  import.meta.env.VITE_BUILD_TARGET !== 'scorm'
    ? lazy(() => import('./features/portfolio/TwoTurnWorkbench'))
    : null;

export default function App() {
  const runtimeStore = useMemo(
    () => createRuntimeStore(undefined, { demoHub: IS_SCORM_DEMO_HUB }),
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
