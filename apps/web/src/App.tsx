import { Component, lazy, Suspense, useState, type ErrorInfo, type ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CardZoomOverlay } from './components/CardZoomOverlay';
import { MainShell } from './components/MainShell';
import { OnboardingFlow } from './components/OnboardingFlow';
import { SplashScreen } from './components/SplashScreen';
import { useDuelStore } from './stores/duelStore';
import { useSettingsStore } from './stores/settingsStore';

const DuelBoard = lazy(() =>
  import('./components/DuelBoard').then((m) => ({ default: m.DuelBoard })),
);

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Neočekivana greška u prikazu.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#020614] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="md-panel-gold p-6 max-w-sm w-full space-y-3">
            <div className="text-lg font-hud font-black text-amber-300">
              DUEL RECOVERY
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Došlo je do neočekivane greške prilikom učitavanja ekrana:
            </p>
            <div className="text-[10px] font-mono text-rose-300 bg-slate-950/90 border border-rose-500/30 p-2 break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => {
                useDuelStore.getState().exitToMenu();
                this.setState({ hasError: false, message: '' });
              }}
              className="ygo-btn-gold w-full py-2.5 text-xs font-hud font-black text-slate-950 cursor-pointer"
            >
              NAZAD U ARENU
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const gameState = useDuelStore((s) => s.gameState);
  const completeOnboarding = useSettingsStore((s) => s.completeOnboarding);
  const [showTitle, setShowTitle] = useState(true);
  const [forceOnboarding, setForceOnboarding] = useState(false);

  const handleReplayOnboarding = () => {
    setShowTitle(false);
    setForceOnboarding(true);
  };

  return (
    <AppErrorBoundary>
      {gameState ? (
        <Suspense
          fallback={
            <div className="h-dvh w-full bg-[#020614] flex flex-col items-center justify-center gap-2 text-amber-300 font-hud text-xs tracking-widest">
              <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
              PRIPREMA DUEL ARENE...
            </div>
          }
        >
          <DuelBoard />
        </Suspense>
      ) : (
        <>
          <AnimatePresence>
            {showTitle && (
              <SplashScreen
                onPlay={() => {
                  completeOnboarding();
                  setShowTitle(false);
                }}
              />
            )}
          </AnimatePresence>

          {!showTitle && forceOnboarding ? (
            <OnboardingFlow onComplete={() => setForceOnboarding(false)} />
          ) : (
            <MainShell onReplayOnboarding={handleReplayOnboarding} />
          )}
        </>
      )}

      {/* Global Press-and-Hold Zoom Preview for any face-up card */}
      <CardZoomOverlay />
    </AppErrorBoundary>
  );
}

export default App;
